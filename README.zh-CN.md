# OV 透视 (`dsh-ov-lens`)

[English](./README.md) | [简体中文](./README.zh-CN.md)

**OV 透视（OV Lens）** 是一款面向 [DeepSeek Harness (DSH)](https://github.com/deepseek-ai) Web GUI 与桌面端（`^0.3.0-rc.2`）的 **纯只读 [OpenViking](https://github.com/volcengine/OpenViking) 可视化看板、VFS 三层浏览器与工程运维遥测插件**。

插件以独立旁路方式运行，**零修改**官方 `@openviking/dsh-memory-plugin`，**0 LLM Token 额外消耗**，凭据严格留在 Host 侧，对正常对话主路径几乎零开销（`< 0.5 ms`）。

---

## 核心功能（4 个纯只读视图）

安装后在 DSH 左侧边栏点击 **「OV 透视」** 打开全屏工作台：

1. **运维总览（Ops Overview）**
   - 今日 / 近 7 天 / 近 30 天 OV 总调用次数（自动拆分 **Auto-Recall**、**`ov` CLI (`bash`)** 与 **`mcp__openviking__*`**）
   - 按操作类型统计的耗时分位（**P50 / P95 / Max**）
   - OV 上下文注入估算 Token 量与触发占比
   - 每小时/每日调用量 + P95 延时趋势组合图、活跃会话排行
   - OpenViking Server 组件实时快照（`/api/v1/observer/*`：**Queue**、**VikingDB**、**Retrieval**、**Filesystem & Models**）

2. **资源聚类（Resource Clusters）**
   - **零 LLM 消耗的确定性 L1 / L2 资源聚类**：按 OpenViking 标准 `viking://` 目录层级自动聚合（`entities`、`preferences`、`events/cases`、`skills`、`resources`、`sessions`）
   - 支持按通道过滤（全部通道 / 仅 Auto-Recall / 仅 `ov` CLI & MCP）
   - 结合 `/api/v1/stats/memories` 对比静态记忆存量、冷温热（Cold/Warm/Hot）与 7d/30d 陈旧度
   - 点击任意 L2 业务域按需下钻 Top URI，并可一键跳转到目录浏览器

3. **目录浏览（VFS Explorer · 纯只读）**
   - 懒加载 `viking://` 虚拟目录树 + 快捷根书签（`memories`、`resources`、`agent/skills`、`user/resources`、`sessions`）
   - 支持**语义检索**（`/api/v1/search/find`）与**路径通配**（`/api/v1/search/glob`，自动对无 `/` 模式做递归展开）
   - **L0 Abstract / L1 Overview / L2 Full** 三层渐进式内容预览，支持 Markdown 渲染与原始文本切换
   - 展示文件元信息、Tags、近 7 天 Agent 读取热度与同聚类关联资源跳转
   - 全程**无任何**编辑、新建、上传或删除操作

4. **会话诊断（Session Diagnostics）**
   - DSH 会话关联本机 `~/.openviking/hook-state/dsh/*.json` 的 **Capture → Commit** 进度（含列头 `?` Tooltip 解释）
   - 单会话 OV 调用时间线抽屉，支持一键 **打开会话 ↗** 跳回原对话
   - OV Server 异步任务队列（`/api/v1/tasks`）与本机 `~/.openviking/pending/` 失败重试队列诊断

---

## 安装方式

### 前置条件
- DeepSeek Harness `^0.3.0-rc.2`（Web GUI 或 Desktop）
- Node.js `>= 22.19.0`
- 本机已配置 `~/.openviking/ovcli.conf`（安装过 `@openviking/dsh-memory-plugin` 即可自动复用，无需重复填 Key）

### 方式一：通过 npm 直接安装（推荐）
在 DSH 中进入 **插件 → 添加插件**，直接输入包名 **`dsh-ov-lens`** 即可安装并热激活。

### 方式二：本地克隆安装
```bash
git clone https://github.com/gallonp/dsh-ov-lens.git
```
在 DSH 中进入 **插件 → 添加插件 → 选择本地目录** 指向克隆后的 `dsh-ov-lens` 目录。

---

## 本地校验与测试

```bash
npm run check   # 全量语法校验
npm test        # 运行 Node 内置单测
```

## 开源协议

[Apache-2.0](./LICENSE) © 2026 [gallonp](https://github.com/gallonp)
