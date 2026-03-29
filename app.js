const STORAGE_KEYS = {
  rawNotes: "fact-note/raw-notes",
  facts: "fact-note/facts",
  settings: "fact-note/settings"
};

const defaultSettings = {
  endpoint: "http://localhost:11434/api/chat",
  model: "qwen2.5:7b"
};

const els = {
  form: document.getElementById("note-form"),
  input: document.getElementById("note-input"),
  status: document.getElementById("status"),
  submitBtn: document.getElementById("submit-btn"),
  timeline: document.getElementById("timeline"),
  emptyState: document.getElementById("empty-state"),
  searchInput: document.getElementById("search-input"),
  exportBtn: document.getElementById("export-btn"),
  modelBadge: document.getElementById("model-badge"),
  openSettingsBtn: document.getElementById("open-settings-btn"),
  closeSettingsBtn: document.getElementById("close-settings-btn"),
  cancelSettingsBtn: document.getElementById("cancel-settings-btn"),
  saveSettingsBtn: document.getElementById("save-settings-btn"),
  settingsModal: document.getElementById("settings-modal"),
  endpointInput: document.getElementById("llm-endpoint"),
  modelInput: document.getElementById("llm-model")
};

let facts = loadJSON(STORAGE_KEYS.facts, []);
let rawNotes = loadJSON(STORAGE_KEYS.rawNotes, []);
let settings = loadJSON(STORAGE_KEYS.settings, defaultSettings);

els.endpointInput.value = settings.endpoint;
els.modelInput.value = settings.model;
renderModelBadge();

bindEvents();
renderTimeline();

function bindEvents() {
  els.form.addEventListener("submit", onSubmitNote);
  els.searchInput.addEventListener("input", renderTimeline);
  els.exportBtn.addEventListener("click", exportMarkdown);
  els.openSettingsBtn.addEventListener("click", openSettingsModal);
  els.closeSettingsBtn.addEventListener("click", () => closeSettingsModal(false));
  els.cancelSettingsBtn.addEventListener("click", () => closeSettingsModal(false));
  els.saveSettingsBtn.addEventListener("click", saveSettingsFromModal);
  els.settingsModal.addEventListener("click", onModalBackdropClick);
  window.addEventListener("keydown", onWindowKeydown);
}

async function onSubmitNote(event) {
  event.preventDefault();
  const content = els.input.value.trim();
  if (!content) return;

  setBusy(true, "处理中...");
  const now = new Date().toISOString();
  const rawNote = { id: createId(), content, createdAt: now };
  rawNotes.unshift(rawNote);
  saveJSON(STORAGE_KEYS.rawNotes, rawNotes);

  try {
    const extractedFacts = await extractFactsWithLLM(rawNote);
    facts = extractedFacts.concat(facts);
    saveJSON(STORAGE_KEYS.facts, facts);
    els.input.value = "";
    setBusy(false, `已追加 ${extractedFacts.length} 条事实`);
    renderTimeline();
  } catch (error) {
    const fallbackFacts = fallbackExtractFacts(rawNote);
    facts = fallbackFacts.concat(facts);
    saveJSON(STORAGE_KEYS.facts, facts);
    setBusy(false, "模型不可用，已使用本地规则提取");
    renderTimeline();
  }
}

function saveSettings() {
  settings = {
    endpoint: els.endpointInput.value.trim() || defaultSettings.endpoint,
    model: els.modelInput.value.trim() || defaultSettings.model
  };
  saveJSON(STORAGE_KEYS.settings, settings);
  renderModelBadge();
}

function openSettingsModal() {
  els.endpointInput.value = settings.endpoint;
  els.modelInput.value = settings.model;
  els.settingsModal.classList.remove("hidden");
  els.endpointInput.focus();
}

function closeSettingsModal(shouldSave) {
  if (shouldSave) saveSettings();
  els.settingsModal.classList.add("hidden");
}

function onModalBackdropClick(event) {
  if (event.target !== els.settingsModal) return;
  closeSettingsModal(false);
}

function onWindowKeydown(event) {
  if (event.key !== "Escape") return;
  if (els.settingsModal.classList.contains("hidden")) return;
  closeSettingsModal(false);
}

function saveSettingsFromModal() {
  closeSettingsModal(true);
  setStatus("模型配置已保存");
}

function renderModelBadge() {
  els.modelBadge.textContent = `模型：${settings.model}`;
}

async function extractFactsWithLLM(rawNote) {
  const prompt = [
    "你是事实提取助手。",
    "任务：从输入文本提取客观事实，删除情绪、观点、推测、价值判断。",
    "输出：严格 JSON 数组，不要 markdown。",
    '每项结构：{"fact":"事实内容","time_hint":"可选时间线索"}。',
    "如果没有可提取事实，返回 []。",
    `输入文本：${rawNote.content}`
  ].join("\n");

  const payload = {
    model: settings.model,
    stream: false,
    messages: [
      { role: "system", content: "你只输出 JSON 数组。" },
      { role: "user", content: prompt }
    ]
  };

  const res = await fetch(settings.endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  if (!res.ok) throw new Error("llm-request-failed");
  const data = await res.json();
  const modelText = data?.message?.content || data?.choices?.[0]?.message?.content || "";
  const parsed = parseJSONFromText(modelText);
  if (!Array.isArray(parsed)) throw new Error("invalid-llm-output");

  return parsed
    .map((item) => sanitizeFact(item?.fact))
    .filter(Boolean)
    .map((factText) => ({
      id: createId(),
      fact: factText,
      sourceNoteId: rawNote.id,
      createdAt: rawNote.createdAt
    }));
}

function fallbackExtractFacts(rawNote) {
  return splitSentences(rawNote.content)
    .map((sentence) => sanitizeFact(sentence))
    .filter((text) => text && !containsSubjective(text))
    .map((factText) => ({
      id: createId(),
      fact: factText,
      sourceNoteId: rawNote.id,
      createdAt: rawNote.createdAt
    }));
}

function renderTimeline() {
  const keyword = els.searchInput.value.trim().toLowerCase();
  const displayFacts = facts
    .slice()
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    .filter((item) => {
      if (!keyword) return true;
      return (item.fact || "").toLowerCase().includes(keyword);
    });

  els.timeline.innerHTML = "";
  els.emptyState.style.display = displayFacts.length ? "none" : "block";

  for (const item of displayFacts) {
    const li = document.createElement("li");
    li.className = "timeline-item";

    const top = document.createElement("div");
    top.className = "timeline-top";

    const meta = document.createElement("div");
    meta.className = "timeline-meta";
    const time = formatDateTime(item.createdAt);
    meta.textContent = time;

    const removeBtn = document.createElement("button");
    removeBtn.type = "button";
    removeBtn.className = "timeline-delete-btn";
    removeBtn.textContent = "删除";
    removeBtn.addEventListener("click", () => deleteFact(item.id));

    top.appendChild(meta);
    top.appendChild(removeBtn);

    const content = document.createElement("div");
    content.textContent = item.fact || "";

    li.appendChild(top);
    li.appendChild(content);
    els.timeline.appendChild(li);
  }
}

function deleteFact(factId) {
  const shouldDelete = window.confirm("确认删除这条事实吗？");
  if (!shouldDelete) return;
  const nextFacts = facts.filter((item) => item.id !== factId);
  if (nextFacts.length === facts.length) return;
  facts = nextFacts;
  saveJSON(STORAGE_KEYS.facts, facts);
  renderTimeline();
  setStatus("已删除 1 条事实");
}

function exportMarkdown() {
  const sorted = facts
    .slice()
    .sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
  const byDay = groupByDay(sorted);
  const lines = ["# 事实时间线", ""];

  Object.keys(byDay).forEach((day) => {
    lines.push(`## ${day}`);
    byDay[day].forEach((item) => {
      lines.push(`- ${formatTime(item.createdAt)} ${item.fact}`);
    });
    lines.push("");
  });

  if (lines.length <= 2) lines.push("- 暂无事实条目");

  const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `fact-note-${formatDay(new Date().toISOString())}.md`;
  a.click();
  URL.revokeObjectURL(url);
}

function groupByDay(list) {
  return list.reduce((acc, item) => {
    const day = formatDay(item.createdAt);
    if (!acc[day]) acc[day] = [];
    acc[day].push(item);
    return acc;
  }, {});
}

function parseJSONFromText(text) {
  try {
    return JSON.parse(text);
  } catch {
    const match = text.match(/\[[\s\S]*\]/);
    if (!match) throw new Error("json-not-found");
    return JSON.parse(match[0]);
  }
}

function splitSentences(text) {
  return text
    .split(/[\n。！？!?\r]/g)
    .map((line) => line.trim())
    .filter(Boolean);
}

function containsSubjective(text) {
  const subjectiveWords = [
    "觉得",
    "感到",
    "开心",
    "难过",
    "生气",
    "焦虑",
    "喜欢",
    "讨厌",
    "后悔",
    "太棒",
    "糟糕",
    "震惊"
  ];
  return subjectiveWords.some((word) => text.includes(word));
}

function sanitizeFact(text) {
  return (text || "").replace(/\s+/g, " ").trim();
}

function setBusy(isBusy, statusText) {
  els.submitBtn.disabled = isBusy;
  setStatus(statusText || "");
}

function setStatus(text) {
  els.status.textContent = text;
}

function formatDateTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "未知时间";
  return date.toLocaleString("zh-CN", { hour12: false });
}

function formatDay(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "未知日期";
  return date.toLocaleDateString("zh-CN");
}

function formatTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "00:00";
  return date.toLocaleTimeString("zh-CN", { hour12: false });
}

function createId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function loadJSON(key, defaultValue) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultValue;
    return JSON.parse(raw);
  } catch {
    return defaultValue;
  }
}

function saveJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}
