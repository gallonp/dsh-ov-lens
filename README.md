# OV Lens (`dsh-ov-lens`)

[English](./README.md) | [简体中文](./README.zh-CN.md)

**OV Lens** (中文：**OV 透视**) is a **strictly read-only** [OpenViking](https://github.com/volcengine/OpenViking) dashboard, VFS L0/L1/L2 explorer, and passive engineering telemetry plugin for [DeepSeek Harness (DSH)](https://github.com/deepseek-ai) Web GUI & Desktop (`^0.3.0-rc.2`).

It runs alongside `@openviking/dsh-memory-plugin` without modifying it, adds **0 LLM tokens**, never exposes credentials to the browser, and has **near-zero impact (< 0.5 ms)** on normal agent conversations.

---

## Features (4 Read-Only Views)

Click **OV Lens** (`OV 透视`) in the DSH left sidebar to open the full-screen workbench:

1. **Ops Overview**
   - Today / 7d / 30d call counts across **Auto-Recall**, **`ov` CLI (`bash`)**, and **`mcp__openviking__*`**
   - Latency percentiles (**P50 / P95 / Max**) by operation type (`search`, `read`, `list`, `write`)
   - Estimated OpenViking context tokens injected & session share
   - Hourly / daily call volume + P95 latency combo chart & top active sessions
   - Live structured `/api/v1/observer/*` server component snapshots (**Queue**, **VikingDB**, **Retrieval**, **Filesystem & Models**)

2. **Resource Clusters**
   - **Zero-LLM deterministic L1/L2 clustering** based on standard `viking://` VFS taxonomy (`entities`, `preferences`, `events/cases`, `skills`, `resources`, `sessions`)
   - Channel filter (**All** / **Auto-Recall only** / **`ov` CLI & MCP only**)
   - Static memory inventory, Cold/Warm/Hot distribution, and 7d/30d staleness from `/api/v1/stats/memories`
   - Click any L2 cluster to inspect Top URIs on demand and jump directly to VFS Explorer

3. **VFS Explorer (Strictly Read-Only)**
   - Lazy-loaded `viking://` directory tree with pinned root shortcuts (`memories`, `resources`, `agent/skills`, `user/resources`, `sessions`)
   - **Semantic search** (`/api/v1/search/find`) and **recursive path glob** (`/api/v1/search/glob`)
   - **L0 Abstract / L1 Overview / L2 Full** progressive content viewer with Markdown rendering & raw text toggle
   - File metadata, tags, 7-day agent read heat badges, and related same-cluster quick links
   - No create, edit, upload, or delete controls anywhere

4. **Session Diagnostics**
   - DSH sessions correlated with local `~/.openviking/hook-state/dsh/*.json` (**Capture → Commit** progress bar with inline tooltip, `profileHash`, `historyPointerSent`)
   - Per-session OV call timeline with one-click **Open session ↗** jump
   - Server async task queue (`/api/v1/tasks`) and local `~/.openviking/pending/` retry queue diagnostics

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

- **Zero LLM tokens**: Registers no model tools or system prompt sections; all clustering runs deterministically in Node.js.
- **Non-blocking**: Real-time hooks do O(1) in-memory updates only; historical backfill runs asynchronously; OpenViking Server is queried on demand with short TTL caching only when the OV Lens panel is open.
- **Carrier-neutral**: Uses `ctx.connection.fetch.register(...)` so it works identically in both **DSH Desktop (Electron IPC)** and **DSH Web Browser**.
- **Credential isolation**: Reads `~/.openviking/ovcli.conf` (and `OPENVIKING_*` env vars) exclusively inside the Host process. API keys never reach the browser.

---

## Installation

### Prerequisites
- DeepSeek Harness `^0.3.0-rc.2` (Web GUI or Desktop)
- Node.js `>= 22.19.0`
- Configured OpenViking connection in `~/.openviking/ovcli.conf` (automatically reused if `@openviking/dsh-memory-plugin` is already set up)

### Option 1: Install from npm (Recommended)
In DeepSeek Harness Web GUI / Desktop:
- Open **Plugins** → **Add plugin** → enter **`dsh-ov-lens`** (from `https://registry.npmjs.org`).

### Option 2: Install from Local Clone
```bash
git clone https://github.com/gallonp/dsh-ov-lens.git
```
In DeepSeek Harness: **Plugins** → **Add plugin** → select the cloned `dsh-ov-lens` directory.

---

## Development & Testing

```bash
npm run check   # Syntax check across Host, Client, and lib modules
npm test        # Run Node.js built-in test suite
```

## License

[Apache-2.0](./LICENSE) © 2026 [gallonp](https://github.com/gallonp)
