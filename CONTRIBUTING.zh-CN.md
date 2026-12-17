# 参与共建 OV 透视（`dsh-ov-lens`）

[English](./CONTRIBUTING.md) | [简体中文](./CONTRIBUTING.zh-CN.md)

欢迎所有开发者一起共建 **OV 透视（OV Lens）**！无论是 Bug 反馈、交互打磨、新观测指标、多语言完善还是文档改进，都非常欢迎提交 Issue 或 Pull Request。

---

## 我们重视什么

借鉴 [OpenViking 官方贡献指南](https://github.com/volcengine/OpenViking/blob/main/docs/repository/CONTRIBUTING_CN.md)，我们重视**聚焦、清晰、经过充分验证的改动**：

- **一个 PR 只解决一个内聚问题**：不要把无关的格式清理或大范围重构混在功能/修复 PR 里。
- **保持简洁克制**：优先复用已有模块与清晰控制流，避免猜测式 Fallback、多余配置开关和过早抽象。
- **对自己的改动负责**：欢迎使用 AI 辅助开发，但提交者需要对每一行代码的正确性、边界条件和实际验证结果负责。

### 评审优先级建议

维护者精力有限，聚焦的小 PR 会更快得到合入：
- **改动 ≤ 100 行**（手写源码 + 测试 + 文档）：优先评审。
- **改动 ≤ 200 行**：比大 PR 更快获得反馈。
- 涉及大功能时，建议拆成多个**各自可独立理解、测试全绿**的小 PR 渐进合入。

---

## 动手前建议先开 Issue 对齐的场景

以下改动建议在写代码前先提一个 [Feature Request](https://github.com/gallonp/dsh-ov-lens/issues/new?template=feature_request.yml) 对齐边界：

- 新增 Host 代理接口（`/api/ov-lens/*`）或调整本地缓存结构（`~/.dsh/cache/ov-lens-v1.json`）
- 引入新的外部 npm 依赖或构建工具链（本项目刻意保持零运行时依赖、零构建步骤）
- 调整 `engines.dsh` 版本范围或 DSH 槽位契约
- 新增 Tab 或大幅调整页面信息架构

---

## 不可妥协的架构与安全红线

所有 PR 必须严格遵守以下 5 条边界：

1. **严格只读**：
   - 注册在 `ctx.connection.fetch` 的 Host 路由仅允许 `GET` 方法（`methods: ['GET']`）。
   - 不在插件中添加任何对 OpenViking 数据的编辑、新建、上传或删除操作。
2. **凭据严格留在 Host 侧**：
   - `~/.openviking/ovcli.conf` 与 `OPENVIKING_API_KEY` 仅在 Host 进程（`lib/ov-client.mjs`）内读取。
   - 严禁向浏览器返回 API Key、鉴权 Header 或将其打印到日志。
3. **严格校验 `viking://` 路径边界**：
   - 所有外部传入 URI 必须经 `normalizeVikingUri()`（`lib/uri-cluster.mjs`）校验。
   - 拒绝 `file://`、宿主机本地路径，禁止将不可信输入拼接进任何 Shell 命令。
4. **零 LLM Token 与零主路径阻塞**：
   - 不注册 Agent 工具，不注入 System Prompt。
   - 实时 Hook（`tools/execute`、`session/event`）保持 O(1) 非阻塞且绝不向 DSH 主循环抛错。
5. **原生 DSH UI 与双语规范**：
   - 样式只使用宿主官方 `--dsw-alias-*` 主题变量，确保浅色 / 深色模式均清晰可读。
   - 不导入宿主私有 Client 包（如 `@deepseek-ai/dsh-client-ui-primitives`）。
   - 新增可见文案需同步维护 `client.js` 与 `locale/*.json` 的中英文翻译。

---

## 本地开发与验证

```bash
git clone https://github.com/gallonp/dsh-ov-lens.git
cd dsh-ov-lens

# 语法校验（Host / Client / lib / test）
npm run check

# 运行 Node 内置单元测试
npm test

# 预览 npm 打包文件清单
npm pack --dry-run
```

在 DeepSeek Harness 中本地联调：
1. 打开 **插件 → 添加插件**，选择本地 `dsh-ov-lens` 目录完成链接安装。
2. 分别验证 **浅色 / 深色主题** 以及 **中文 / English 语言** 下的渲染效果。

---

## Commit 与 PR 规范

Commit 标题与 PR 标题请使用 [Conventional Commits](https://www.conventionalcommits.org/)：

```text
feat(vfs): support directory-level L0 abstract preview
fix(telemetry): cap pending call map on aborted turns
docs(readme): update screenshots and installation guide
test(cluster): cover nested shared resource URIs
```

提交 PR 前请自查：
- 检查完整 `git diff`，确认未混入个人/内部路径、凭据或临时调试代码。
- 如实附上实际运行过的验证命令及结果（若某项未做真实环境验证请直接说明）。
