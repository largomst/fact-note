# Tasks
- [x] Task 1: 搭建本地纯 Web 应用基础框架，提供单页输入与时间线展示骨架
  - [x] SubTask 1.1: 创建前端页面布局（输入区、时间线区、导出按钮）
  - [x] SubTask 1.2: 建立本地运行与基础配置
  - [x] SubTask 1.3: 完成原始笔记本地存储与读取

- [x] Task 2: 实现事实提取管道，接入大语言模型并完成主观信息过滤
  - [x] SubTask 2.1: 设计提取输入输出结构
  - [x] SubTask 2.2: 实现提取服务与提示词约束
  - [x] SubTask 2.3: 将提取结果持久化为时间线条目

- [x] Task 3: 实现时间线视图与检索交互，确保按时间顺序稳定呈现
  - [x] SubTask 3.1: 实现按时间排序与渲染
  - [x] SubTask 3.2: 增加关键词检索或快速定位
  - [x] SubTask 3.3: 处理空状态与异常状态展示

- [x] Task 4: 实现 Markdown 一键导出能力并补齐格式化规则
  - [x] SubTask 4.1: 定义导出 Markdown 模板
  - [x] SubTask 4.2: 生成并下载导出文件
  - [x] SubTask 4.3: 验证导出内容与时间线一致

- [x] Task 5: 完成端到端验证与回归检查
  - [x] SubTask 5.1: 覆盖输入到时间线的主流程验证
  - [x] SubTask 5.2: 覆盖导出流程验证
  - [x] SubTask 5.3: 修复验证中发现的问题并复测

# Task Dependencies
- Task 2 depends on Task 1
- Task 3 depends on Task 2
- Task 4 depends on Task 3
- Task 5 depends on Task 2, Task 3, Task 4
