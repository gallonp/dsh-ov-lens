<p align="center">
  <img src="https://raw.githubusercontent.com/gallonp/dsh-ov-lens/main/icon.svg" width="84" alt="OV 透视 Logo">
</p>

<h1 align="center">OV 透视（<code>dsh-ov-lens</code>）</h1>

<p align="center">
  <strong>面向 DeepSeek Harness (DSH) 的纯只读 OpenViking 可视化看板、VFS 三层浏览器与工程运维遥测插件。</strong>
</p>

<p align="center">
  <a href="./README.md">English</a> | 简体中文
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/dsh-ov-lens"><img src="https://img.shields.io/npm/v/dsh-ov-lens" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/dsh-ov-lens"><img src="https://img.shields.io/npm/dm/dsh-ov-lens" alt="npm downloads"></a>
  <a href="https://github.com/gallonp/dsh-ov-lens/stargazers"><img src="https://img.shields.io/github/stars/gallonp/dsh-ov-lens?style=flat" alt="GitHub stars"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/gallonp/dsh-ov-lens" alt="Apache-2.0 License"></a>
</p>

**OV 透视（OV Lens）** 以独立旁路插件方式与 `@openviking/dsh-memory-plugin` 协同运行，**零侵入修改**官方插件、**0 LLM Token 额外消耗**、**严格纯只读**、凭据仅留 Host 侧，对日常对话主路径开销 `< 0.5 ms`。

![OV 透视 — 运维总览](https://raw.githubusercontent.com/gallonp/dsh-ov-lens/main/docs/images/tab1-ops-overview.png)

---

## 功能效果图一览（4 个纯只读视图）

安装后点击 DeepSeek Harness 左侧边栏 **「OV 透视」** 即可进入全屏工作台：

### 1. 运维总览（Ops Overview）
查看今日 / 近 7 天 / 近 30 天 **Auto-Recall**、**`ov` CLI (`bash`)** 与 **`mcp__openviking__*`** 三通道总调用量、P50/P95/Max 耗时分位、OV 上下文注入占比、活跃会话排行，以及 `/api/v1/observer/*` 服务端组件实时状态（**Queue**、**VikingDB**、**Retrieval**、**Filesystem & Models**）。

### 2. 资源聚类（Resource Clusters · 0 LLM 确定性聚合）
按 `viking://` 标准目录层级做 High-Level 确定性聚类，无需调用大模型；配合 `/api/v1/stats/memories` 对照静态记忆存量、冷温热（Cold/Warm/Hot）与 7d/30d 陈旧度，点击任意 L2 业务域按需下钻 Top URI。

![OV 透视 — 资源聚类](https://raw.githubusercontent.com/gallonp/dsh-ov-lens/main/docs/images/tab2-resource-clusters.png)

### 3. 目录浏览（VFS Explorer · 严格只读）
懒加载 `viking://` 虚拟目录树，支持语义检索（`/api/v1/search/find`）与递归路径通配（`/api/v1/search/glob`）、**L0 Abstract / L1 Overview / L2 Full** 三层内容渐进式预览、Markdown 渲染/源码切换、Tags 与近 7 天 Agent 读取热度标注，无任何编辑/删除入口。

![OV 透视 — 目录浏览](https://raw.githubusercontent.com/gallonp/dsh-ov-lens/main/docs/images/tab3-vfs-explorer.png)

### 4. 会话诊断（Session Diagnostics）
打通 DSH 会话与本机 `~/.openviking/hook-state/dsh/*.json` 的 **Capture → Commit** 进度（含列头 `?` Tooltip 说明），支持查看单会话 OV 调用时间线并一键 **打开会话 ↗**，同时监控 `/api/v1/tasks` 异步队列与 `~/.openviking/pending/` 重试队列健康度。

![OV 透视 — 会话诊断](https://raw.githubusercontent.com/gallonp/dsh-ov-lens/main/docs/images/tab4-session-diagnostics.png)

---

## 安装方式

### 前置条件
- DeepSeek Harness `^0.3.0-rc.2 || ^0.4.0-rc.2`（桌面端 Desktop 或 Web GUI，已在 `0.4.0-rc.2` 验证）
- Node.js `>= 22.19.0`
- 本机已配置 `~/.openviking/ovcli.conf`（安装过 `@openviking/dsh-memory-plugin` 即可自动复用，无需重复配置）

### 方式一：通过 npm / 插件市场一键安装（推荐）
在 DeepSeek Harness 中：
1. 打开 **插件 → 添加插件**（或在 **dshmarket 插件市场** 中搜索 `dsh-ov-lens`）。
2. 输入包名 **`dsh-ov-lens`**，点击安装并启用。
3. 在左侧边栏点击 **「OV 透视」** 即可使用。

### 方式二：本地克隆安装
```bash
git clone https://github.com/gallonp/dsh-ov-lens.git
```
在 DeepSeek Harness 中进入 **插件 → 添加插件 → 选择本地目录** 指向克隆后的 `dsh-ov-lens` 目录。

---

## 欢迎共建（Contributing）

非常欢迎社区开发者一起共建 **OV 透视（`dsh-ov-lens`）**！无论是提交 Bug、优化交互、扩展只读观测指标还是补充多语言，动手前请先阅读 [简体中文贡献指南](./CONTRIBUTING.zh-CN.md)（[English](./CONTRIBUTING.md)）。

我们借鉴了 OpenViking 的社区协作规范，核心共建建议如下：
- **小而聚焦的 PR 优先**：单次改动控制在 **100–200 行以内** 最利于快速 Review 与合入；大功能建议拆分为可独立验证的渐进式小 PR。
- **涉及边界改动先提 Issue**：新增 Host 路由、修改缓存结构或大改 UI 布局前，欢迎先在 [Issues](https://github.com/gallonp/dsh-ov-lens/issues) 发起讨论对齐。
- **严守 5 条红线**：严格只读（`GET`-only）、凭据不出 Host、严格校验 `viking://` 路径、零 LLM Token 且不阻塞对话主路径、原生 `--dsw-alias-*` 浅/深色主题与 `zh`/`en` 双语同步。
- **推荐的入门共建方向**：
  - VFS 浏览器支持点击目录节点直接预览目录级 L0/L1（`.abstract.md` / `.overview.md`）
  - 从「资源聚类」跳转「目录浏览」时自动展开左侧对应父目录树
  - 当 OpenViking Server 开启 `server.observability.usage_audit` 时自动接入服务端跨端统计接口
  - 补充更多界面语言（如 `ja`、`ko` 等）

---

## 本地校验与测试

```bash
npm run check   # 全量语法校验
npm test        # 运行 Node 内置单元测试
```

## 开源协议

[Apache-2.0](./LICENSE) © 2026 [gallonp](https://github.com/gallonp)
