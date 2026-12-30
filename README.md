<p align="center">
  <img src="https://raw.githubusercontent.com/gallonp/dsh-ov-lens/main/icon.svg" width="84" alt="OV Lens logo">
</p>

<h1 align="center">OV Lens (<code>dsh-ov-lens</code>)</h1>

<p align="center">
  <strong>Read-only OpenViking dashboard, VFS L0/L1/L2 explorer, and passive engineering telemetry for DeepSeek Harness (DSH).</strong>
</p>

<p align="center">
  English | <a href="./README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/dsh-ov-lens"><img src="https://img.shields.io/npm/v/dsh-ov-lens" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/dsh-ov-lens"><img src="https://img.shields.io/npm/dm/dsh-ov-lens" alt="npm downloads"></a>
  <a href="https://github.com/gallonp/dsh-ov-lens/stargazers"><img src="https://img.shields.io/github/stars/gallonp/dsh-ov-lens?style=flat" alt="GitHub stars"></a>
  <a href="./LICENSE"><img src="https://img.shields.io/github/license/gallonp/dsh-ov-lens" alt="Apache-2.0 License"></a>
</p>

**OV Lens** (中文：**OV 透视**) works alongside `@openviking/dsh-memory-plugin` without modifying it: **0 LLM tokens**, **strictly read-only**, **Host-isolated credentials**, and **< 0.5 ms** passive overhead on normal agent chats.

![OV Lens Ops Overview](https://raw.githubusercontent.com/gallonp/dsh-ov-lens/main/docs/images/tab1-ops-overview.png)

---

## Visual Tour (4 Read-Only Views)

Click **OV Lens** (`OV 透视`) in the DeepSeek Harness left sidebar to open the full-screen workbench:

### 1. Ops Overview
Track daily / 7d / 30d OpenViking call counts across **Auto-Recall**, **`ov` CLI (`bash`)**, and **`mcp__openviking__*`**, inspect P50/P95/Max latencies, injected context token share, top active sessions, and structured `/api/v1/observer/*` server snapshots (**Queue**, **VikingDB**, **Retrieval**, **Filesystem & Models**).

### 2. Resource Clusters (0-LLM Deterministic Aggregation)
See what high-level knowledge domains your agent actually reads—grouped deterministically by `viking://` VFS taxonomy—paired with `/api/v1/stats/memories` static inventory, Cold/Warm/Hot distribution, and 7d/30d staleness. Click any L2 cluster to drill down into Top URIs on demand.

![OV Lens Resource Clusters](https://raw.githubusercontent.com/gallonp/dsh-ov-lens/main/docs/images/tab2-resource-clusters.png)

### 3. VFS Explorer (Strictly Read-Only)
Browse your `viking://` virtual filesystem with a lazy-loaded directory tree, semantic (`/api/v1/search/find`) & recursive glob (`/api/v1/search/glob`) search, **L0 Abstract / L1 Overview / L2 Full** progressive content preview, tags, and 7-day agent read heat—with zero edit/delete controls.

![OV Lens VFS Explorer](https://raw.githubusercontent.com/gallonp/dsh-ov-lens/main/docs/images/tab3-vfs-explorer.png)

### 4. Session Diagnostics
Correlate DSH sessions with local `~/.openviking/hook-state/dsh/*.json` (**Capture → Commit** progress bar with inline `?` tooltip), inspect per-session OV call timelines with one-click **Open session ↗**, monitor `/api/v1/tasks`, and verify local `~/.openviking/pending/` queue health.

![OV Lens Session Diagnostics](https://raw.githubusercontent.com/gallonp/dsh-ov-lens/main/docs/images/tab4-session-diagnostics.png)

---

## Architecture & Safety Guarantees

```mermaid
flowchart LR
  subgraph Client["DSH Web GUI / Desktop (client.js)"]
    UI["OV Lens (4 Read-Only Tabs)<br/>React + --dsw-alias-* Theme + zh/en i18n"]
  end

  subgraph Host["DSH Host Process (index.js)"]
    Hook["Passive Hook Collector<br/>tools/execute + session/event (<0.5ms)"]
    Backfill["Async Incremental Backfill<br/>ctx.sessionQuery + Watermark Cache"]
    Cluster["Deterministic URI Clusterer<br/>0 LLM Tokens"]
    Proxy["Authenticated GET-Only Proxy<br/>ctx.connection.fetch (15–30s TTL)"]
  end

  subgraph Local["Local ~/.openviking/"]
    Conf["ovcli.conf / hook-state / pending"]
  end

  subgraph OV["OpenViking Server"]
    API["/api/v1/{fs,content,search,stats,observer,tasks,system}"]
  end

  UI -- "GET api/ov-lens/*" --> Proxy
  Hook --> Proxy
  Backfill --> Proxy
  Cluster --> Proxy
  Conf -. "Host-only read" .-> Proxy
  Proxy -- "Bearer api_key (Host only)" --> API
```

- **Zero LLM tokens**: Registers no agent tools or system prompt sections; all clustering runs deterministically in Node.js.
- **Non-blocking**: Real-time hooks do O(1) in-memory updates only; historical backfill runs asynchronously; OpenViking Server is queried on demand with short TTL caching only when the OV Lens panel is open.
- **Carrier-neutral**: Uses `ctx.connection.fetch.register(...)` so it works identically in both **DSH Desktop (Electron IPC)** and **DSH Web Browser**.
- **Credential isolation**: Reads `~/.openviking/ovcli.conf` (and `OPENVIKING_*` env vars) exclusively inside the Host process. API keys never reach the browser.

---

## Installation

### Prerequisites
- DeepSeek Harness `^0.3.0-rc.2 || ^0.4.0-rc.2` (Desktop or Web GUI; verified on `0.4.0-rc.2`)
- Node.js `>= 22.19.0`
- Configured OpenViking connection in `~/.openviking/ovcli.conf` (automatically reused if `@openviking/dsh-memory-plugin` is already installed)

### Option 1: Install from npm / Plugin Market (Recommended)
In DeepSeek Harness:
1. Open **Plugins → Add plugin** (or search `dsh-ov-lens` in **dshmarket**).
2. Enter **`dsh-ov-lens`** and click **Install & Enable**.
3. Click **OV Lens** (`OV 透视`) in the left sidebar.

### Option 2: Install from Local Clone
```bash
git clone https://github.com/gallonp/dsh-ov-lens.git
```
In DeepSeek Harness: **Plugins → Add plugin** → select the cloned `dsh-ov-lens` directory.

---

## Contributing

Contributions are warmly welcome! Whether it is a bug report, UX polish, new read-only metric, localization improvement, or documentation update, please read [CONTRIBUTING.md](./CONTRIBUTING.md) ([简体中文贡献指南](./CONTRIBUTING.zh-CN.md)) first.

A few guiding principles (inspired by OpenViking's contribution style):
- **Small, focused PRs**: PRs under **100–200 lines** are easiest to review and merge quickly.
- **Discuss first for big changes**: Open an [Issue](https://github.com/gallonp/dsh-ov-lens/issues) before adding new Host routes, storage schemas, or major UI restructuring.
- **Keep the core invariants intact**: strictly read-only (`GET`-only), Host-only credentials, `viking://`-only URI validation, 0 LLM tokens, native `--dsw-alias-*` light/dark styling, and `zh`/`en` localization.
- **Great first contributions**:
  - Directory-level L0/L1 preview when clicking folders in VFS Explorer
  - Auto-expanding parent folders in the VFS tree when jumping from Resource Clusters
  - Optional Server Console / Usage Audit integration when `server.observability.usage_audit` is enabled on OpenViking Server
  - Additional locale translations (`ja`, `ko`, etc.)

---

## Development & Testing

```bash
npm run check   # Syntax check across Host, Client, lib, and test modules
npm test        # Run Node.js built-in test suite
```

## License

[Apache-2.0](./LICENSE) © 2026 [gallonp](https://github.com/gallonp)
