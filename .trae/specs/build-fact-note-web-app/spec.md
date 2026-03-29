# 事实笔记 Web 应用 Spec

## Why
当前记录方式存在输入摩擦高、信息分散和后续检索整理成本高的问题。需要一个本地纯 Web 工具，把低摩擦输入与 AI 结构化能力结合，形成可检索、可导出的事实时间线。

## What Changes
- 提供单入口笔记输入（支持快速追加）  
- 使用大语言模型从原始笔记中提取事实信息  
- 过滤情绪化、主观评价与不客观表述，仅保留事实条目  
- 将提取后的事实按时间线展示与检索  
- 提供一键导出为格式化 Markdown 文件  
- 应用以本地运行的纯 Web 形态交付

## Impact
- Affected specs: 笔记输入、事实提取、时间线展示、Markdown 导出、本地运行  
- Affected code: 前端页面与状态管理、后端/服务层提取管道、导出模块、配置与启动流程

## ADDED Requirements
### Requirement: 快速输入与追加
系统 SHALL 提供低摩擦的笔记输入方式，允许用户以流水账形式持续追加内容，不强制标签、分类或层级。

#### Scenario: 用户追加一条笔记
- **WHEN** 用户在输入区提交一段新笔记
- **THEN** 系统成功保存原始文本并进入事实提取流程

### Requirement: 事实提取与主观过滤
系统 SHALL 对用户输入调用大语言模型进行结构化抽取，仅保留可验证的事实表达，剔除情绪、观点与不客观信息。

#### Scenario: 输入包含主观情绪
- **WHEN** 用户输入同时包含事件描述和情绪化表达
- **THEN** 输出结果只保留事件事实，不包含情绪评价语句

### Requirement: 时间线呈现
系统 SHALL 将提取出的事实按时间顺序展示为时间线，便于浏览与后续检索。

#### Scenario: 查看历史事实
- **WHEN** 用户进入时间线视图
- **THEN** 系统按时间排序展示事实条目并可定位到对应时间点

### Requirement: Markdown 一键导出
系统 SHALL 提供导出按钮，将当前事实时间线导出为结构化且可读的 Markdown 文件。

#### Scenario: 用户点击导出
- **WHEN** 用户在界面点击导出按钮
- **THEN** 系统生成并下载包含时间线内容的 Markdown 文件

### Requirement: 本地纯 Web 运行
系统 SHALL 支持在本地环境启动并使用，不依赖云端托管才能完成核心记录与导出流程。

#### Scenario: 本地启动应用
- **WHEN** 用户在本地执行启动流程并访问页面
- **THEN** 可完成输入、提取、查看时间线与导出

## MODIFIED Requirements
### Requirement: 无
当前变更为新增能力，不修改既有需求。

## REMOVED Requirements
### Requirement: 无
**Reason**: 当前变更不涉及需求移除。  
**Migration**: 无迁移要求。
