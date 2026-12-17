# Contributing to OV Lens (`dsh-ov-lens`)

[English](./CONTRIBUTING.md) | [简体中文](./CONTRIBUTING.zh-CN.md)

Thank you for your interest in contributing to **OV Lens**! Bug reports, UX improvements, new read-only observability panels, localization updates, and documentation PRs are all welcome.

---

## What We Value

Inspired by [OpenViking's contribution guidelines](https://github.com/volcengine/OpenViking/blob/main/docs/repository/CONTRIBUTING.md), we value **focused, clear, and thoroughly verified changes**:

- **One PR, one cohesive goal**: Avoid mixing unrelated refactors or formatting churn with a feature or bug fix.
- **Keep it simple**: Prefer clear control flow and existing module owners over speculative flags, fallbacks, or premature abstractions.
- **Full ownership**: Whether written manually or with AI assistance, contributors are responsible for understanding, explaining, and verifying every line in their diff.

### Review Priority

Small, self-contained PRs get reviewed much faster:
- **≤ 100 lines changed**: highest review priority.
- **≤ 200 lines changed**: reviewed ahead of larger PRs.
- Split large work **only** when each PR is independently understandable, passes checks, and leaves the plugin in a working state.

---

## Open an Issue Before Implementing

Please open a [Feature Request](https://github.com/gallonp/dsh-ov-lens/issues/new?template=feature_request.yml) first before coding changes that affect:

- New Host API routes (`/api/ov-lens/*`) or telemetry cache schemas (`~/.dsh/cache/ov-lens-v1.json`)
- New external npm dependencies or build toolchains (this plugin intentionally ships zero runtime dependencies and zero build step)
- Changes to `engines.dsh` compatibility or DSH slot contracts
- Large UI layout restructures or new tabs

---

## Non-Negotiable Architecture & Security Red Lines

Every PR must preserve these invariants:

1. **Strictly Read-Only**:
   - Host routes registered on `ctx.connection.fetch` must accept `GET` only (`methods: ['GET']`).
   - Do not add write, edit, upload, or delete controls against OpenViking resources.
2. **Credential Isolation**:
   - `~/.openviking/ovcli.conf` and `OPENVIKING_API_KEY` must only be read inside the Host process (`lib/ov-client.mjs`).
   - Never return API keys, auth headers, or raw config secrets to the browser or print them to logs.
3. **Strict `viking://` Boundary**:
   - Always normalize and validate user-supplied URIs through `normalizeVikingUri()` (`lib/uri-cluster.mjs`).
   - Never accept `file://`, host filesystem paths, or splice untrusted input into shell commands.
4. **Zero LLM Token & Non-Blocking Chat Path**:
   - Never register agent tools or inject system prompt sections.
   - Real-time hooks (`tools/execute`, `session/event`) must remain O(1) non-blocking and never throw into the DSH host loop.
5. **DSH Native UI & Bilingual Compliance**:
   - Style exclusively with official DSH theme tokens (`--dsw-alias-*`) so both light and dark modes stay crisp.
   - Do not import private Host Client packages such as `@deepseek-ai/dsh-client-ui-primitives`.
   - Keep `zh` and `en` UI strings in sync in `client.js` and `locale/*.json`.

---

## Local Development & Verification

```bash
git clone https://github.com/gallonp/dsh-ov-lens.git
cd dsh-ov-lens

# Syntax checks across Host, Client, lib, and tests
npm run check

# Run built-in Node.js test suite
npm test

# Verify npm package contents
npm pack --dry-run
```

To test live in DeepSeek Harness:
1. Open **Plugins → Add plugin** and select your local `dsh-ov-lens` checkout directory.
2. Verify both **Light** and **Dark** themes and both **English** and **Chinese** locales.

---

## Commit & PR Conventions

Use [Conventional Commits](https://www.conventionalcommits.org/):

```text
feat(vfs): highlight directory-level L0 abstract previews
fix(telemetry): handle interrupted tool calls without leaking pending map
docs(readme): add dark-mode screenshot
test(cluster): cover custom user resource paths
```

Before submitting your PR:
- Inspect the full `git diff` and ensure no personal/internal paths, credentials, or debug artifacts remain.
- Report the exact commands you ran (`npm run check`, `npm test`) and note anything you could not test live.
