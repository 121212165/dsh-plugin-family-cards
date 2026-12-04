# dsh-plugin-family-cards

<div align="center">

**给家族工具提供 web UI 工具卡片渲染** —— 官方内置 Web Client 不消费 `presentCall`/`presentResult`（adding-a-tool cookbook 原话），本插件按工具名在 `tool.call.toolview` slot 注册渲染器补上这一层

[![GitHub stars](https://img.shields.io/github/stars/121212165/dsh-plugin-family-cards?style=social)](https://github.com/121212165/dsh-plugin-family-cards/stargazers) [![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)

**60 秒上手**：`dsh plugin --profile web add github:121212165/dsh-plugin-family-cards` → 重启 dsh → 在 web 里让模型调用任一家族工具，看到统一格式的卡片

</div>

> 🧩 **dsh 插件家族**：总目录 **[dsh-plugin-family](https://github.com/121212165/dsh-plugin-family)** ｜ 明星插件：**[ide-hub](https://github.com/121212165/dsh-plugin-ide-hub)** 跨 IDE 统一管理 · **[task-forge](https://github.com/121212165/dsh-plugin-task-forge)** 跨窗口无损交接 · **[quota](https://github.com/121212165/dsh-plugin-quota)** 实时用量仪表

## 它做什么

dsh 的工具卡片有官方 presentation hooks（`presentCall`/`presentResult`），但**内置 Web Client 不消费它们**——Client 插件要在 `tool.call.toolview` slot 按工具名注册渲染器。本插件就是这个渲染器：

- 覆盖家族目录声明的工具调用：`quota_meter` / `pin_add` / `fact_search` / `fact_find` / `ledger_query` / `cache_status` / `quota_check` / `transcript_search` / `deep_scan` / `eco_scan` / `forge_write` / `prompt_review` / `prompt_rewrite` / `local_deep_search` / `forge_new` / `forge_check`；
- 每张卡：标题 + 状态（running / ok / error）+ 参数预览 + 可滚动结果文本；
- 样式只用 `--dsw-alias-*` tokens，不 require 任何 client 包。

## 结构

- `client.js`：ModuleLoader，`ctx.slots.inject("tool.call.toolview", ...)` 按工具名 keyed 注册；
- host 侧 `apply()` 为空（纯 Client 插件），manifest 声明 `dsh.client {platform: web, immediately: true}`。

## 借鉴来源与差异（不盲目抄）

| 来源 | 借鉴 | 我们的差异 |
|---|---|---|
| dsh-client-ui-cordis（官方 client 内置渲染器，lib/client.js 1441-1490 行） | `tool.call.toolview` keyed slot 注册模式与组件收到的 block 片段契约 | 官方渲染器只覆盖自家工具；我们把同机制变成家族工具的统一卡片层 |

## 验证状态

`npm run check` 包含语法检查、卡片状态/错误回归，以及在设置 `DSH_FAMILY_CATALOG` 时对照 canonical catalog 检查工具覆盖。SDK 0.2.2 已占用 session_search，归档搜索卡片改为 transcript_search，需与更新后的 transcript-search 配套使用。真实 web 工具调用后的卡片渲染仍待验，单元测试不替代浏览器证据。

## License

MIT
