/**
 * dsh-ov-observatory — Browser Client half for DSH Web GUI (0.3.0-rc.2)
 *
 * Uses only host-provided React, --dsw-alias-* theme tokens, ctx.locale, and ctx.slots.
 * Strictly read-only: no edit, delete, create, or write actions.
 */
window.__ModuleLoader__.load({
  id: 'dsh-ov-observatory',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useState, useEffect, useMemo, useCallback, useRef } = React;

    const PANEL_ID = 'ov-observatory';
    const PANEL_ORDER = 15;
    const LOCALE_NS = 'ov-observatory';
    const STYLE_ID = 'dsh-ov-observatory-style';

    /* ── i18n dictionaries ────────────────────────────────────────────────── */
    const DICTS = {
      zh: {
        'nav.label': 'OV 观测台',
        'header.title': 'OV 观测台',
        'header.readonly': '只读模式',
        'tab.ops': '运维总览',
        'tab.resources': '资源聚类',
        'tab.vfs': '目录浏览',
        'tab.sessions': '会话诊断',
        'range.today': '今日',
        'range.7d': '近7天',
        'range.30d': '近30天',
        'server.online': 'Server 在线',
        'server.offline': 'Server 离线',
        'server.vectors': '向量',
        'btn.refresh': '刷新数据',
        'loading': '加载中…',
        'backfilling': '后台增量索引历史会话中…',
        'empty.data': '当前时间窗口内暂无 OV 调用记录',
        'kpi.totalCalls': 'OV 总调用次数',
        'kpi.successRate': '成功率',
        'kpi.latency': '调用延时 (P50 / P95)',
        'kpi.context': 'OV 上下文注入',
        'kpi.contextSub': '占触发轮次 Input 均值',
        'kpi.sessions': '活跃会话数',
        'kpi.root': '主会话',
        'kpi.subagent': 'Subagent',
        'kpi.serverHealth': 'OV Server 健康',
        'kpi.healthy': '全部健康',
        'kpi.degraded': '部分异常',
        'ops.trendTitle': '调用量与 P95 延时趋势',
        'ops.trendSub': '按通道堆叠计数 + 实测工具 P95 延时',
        'ops.latencyTitle': '各操作类型耗时分位 (P50 / P95 / Max)',
        'ops.latencySub': '基于 tools/execute 实时测量与历史日志回填',
        'ops.topSessions': '活跃会话 OV 调用排行',
        'ops.topSessionsSub': '点击任意会话可下钻查看调用时间线',
        'ops.observerTitle': 'OpenViking Server 组件观测',
        'ops.observerSub': '/api/v1/observer/* 实时只读快照',
        'res.banner': 'High-Level 确定性聚类视图（0 LLM 消耗）· 按 viking:// 路径层级自动聚合，点击业务域按需下钻',
        'res.chAll': '全部通道',
        'res.chRecall': '仅 Auto-Recall',
        'res.chCli': '仅 ov CLI / MCP',
        'res.l1Title': '顶层资源类别分布',
        'res.l1Sub': '按读取命中次数统计 · Tokens 为估算上下文消耗',
        'res.invTitle': '知识库静态存量 vs 动态热度',
        'res.l2Title': '语义域聚类热度榜',
        'res.l2Sub': '按读取次数降序 · 点击聚类展开 Top URI',
        'res.drawerTitle': '按需下钻抽屉',
        'res.drawerHint': '点击左侧任意 L2 业务聚类查看高频 URI',
        'res.viewInVfs': '在目录中查看 →',
        'res.totalReads': '总读取',
        'res.retry': '重试',
        'vfs.searchPlaceholder': '搜索 viking:// 路径、记忆摘要或知识文档…',
        'vfs.modeFind': '语义检索',
        'vfs.modeGlob': '路径通配',
        'vfs.roNotice': '纯只读浏览 · 无写操作',
        'vfs.filterPlaceholder': '筛选当前已展开节点…',
        'vfs.copyUri': '复制 URI',
        'vfs.copied': 'URI 已复制',
        'vfs.raw': '原始文本',
        'vfs.rendered': '渲染视图',
        'vfs.selectPrompt': '从左侧目录树选择一个文件，或使用上方搜索栏定位资源',
        'vfs.related': '同聚类高频关联资源（近7天 · 只读跳转）',
        'ses.tableTitle': 'DSH 会话 ↔ OV 同步状态总表',
        'ses.searchPlaceholder': '按会话标题 / ID 筛选…',
        'ses.all': '全部',
        'ses.rootOnly': '主会话',
        'ses.subOnly': 'Subagent',
        'ses.errOnly': '有异常',
        'ses.timelineTitle': '会话 OV 调用时间线',
        'ses.openSession': '打开会话 ↗',
        'ses.tasksTitle': 'OV Server 异步任务队列',
        'ses.diagTitle': '本机 Hook 状态与 Pending 诊断',
        'unit.calls': '次',
        'unit.sessions': '会话',
        'unit.buckets': '类',
        'unit.memories': '条记忆',
        'kpi.measured': '实测样本',
        'kpi.windowSessions': '窗口总会话',
        'kpi.localPending': '本机 pending',
        'col.session': '会话',
        'col.avgLatency': '均值耗时',
        'col.contextShare': '上下文占比',
        'col.context': '上下文',
        'col.status': '状态',
        'col.category': '类别',
        'col.share': '占比',
        'col.count': '次数',
        'col.topUri': '高频 URI',
        'col.hits': '命中',
        'col.avgScore': '均分',
        'col.taskType': '任务类型',
        'col.targetResource': '目标资源',
        'col.duration': '耗时',
        'status.ok': '正常',
        'status.errSuffix': '异常',
        'obs.queue': 'Queue 异步队列',
        'obs.errorsTotal': 'Errors (累计)',
        'obs.vikingdb': 'VikingDB 向量库',
        'obs.retrieval': 'Retrieval 检索统计',
        'obs.fsModels': 'Filesystem & Models',
        'op.search': 'ov find / search / grep',
        'op.read': 'ov read / abstract / overview',
        'op.list': 'ov ls / tree / stat',
        'op.write': 'ov write / add-resource',
        'op.other': '其他 OV 命令 / MCP',
        'l1.entities': '个人记忆 · Entities (实体)',
        'l1.skills': 'Agent Skills (领域技能)',
        'l1.preferences': '个人记忆 · Preferences (偏好)',
        'l1.shared_resources': '团队共享资源 (resources)',
        'l1.user_resources': '个人资料库 (user/resources)',
        'l1.sessions': '会话归档 (sessions)',
        'l1.profile': '个人画像 (profile)',
        'l1.events_cases': '个人记忆 · Events & Cases',
        'l1.other': '其他资源',
        'res.catDist': '存量分类分布',
        'res.hotness': '访问热度 (Hotness)',
        'res.stale7d': '7d未访问',
        'res.stale30d': '30d未访问',
        'res.drawerSub': '仅在点击聚类时按需展开具体 URI（只读）',
        'res.estContext': '估算上下文',
        'res.recallShare': 'Auto-Recall 占比',
        'vfs.searchBtn': '搜索',
        'vfs.clearSearch': '清除结果',
        'vfs.noMatches': '未命中匹配资源',
        'vfs.emptyContent': '（此层级暂无内容）',
        'vfs.loadFailed': '加载失败',
        'vfs.tierAbstract': 'Abstract 摘要',
        'vfs.tierOverview': 'Overview 概览',
        'vfs.tierFull': 'Full 完整原文',
        'vfs.size': '大小',
        'vfs.updated': '更新',
        'vfs.endpoint': '接口',
        'vfs.reads7d': '近7天本 Agent 读取',
        'ses.captureCommitTip': 'Capture → Commit 进度：每轮对话自动异步 Capture（捕获）到 OV 会话暂存区；累计达到阈值（默认 100k）或会话空闲超时后触发 Commit（提交归档并提取长期记忆），完成后计数器归零。',
        'ses.historyInjected': '已注入',
        'ses.historyNotInjected': '未注入',
        'ses.selectTimeline': '选择左侧会话查看 OV 调用时间线',
        'ses.noTasks': '暂无近期异步任务',
        'diag.conf': 'ovcli.conf 配置',
        'diag.loaded': '已加载',
        'diag.missing': '缺失',
        'diag.channel': '当前读取通道',
        'diag.channelCli': 'Recall + ov CLI (MCP关)',
        'diag.channelMcp': 'Recall + MCP + CLI',
        'diag.hookFiles': '本机 Hook State 文件数',
        'diag.pendingQueue': 'Pending 失败重试队列',
        'diag.pendingUnit': '条积压',
        'diag.debugLog': 'Debug 精确 Recall 日志',
        'diag.enabled': '已开启',
        'diag.optionalOff': '未开启 (可选)',
      },
      en: {
        'nav.label': 'OV Observatory',
        'header.title': 'OV Observatory',
        'header.readonly': 'Read-only',
        'tab.ops': 'Ops overview',
        'tab.resources': 'Resource clusters',
        'tab.vfs': 'VFS explorer',
        'tab.sessions': 'Session diagnostics',
        'range.today': 'Today',
        'range.7d': '7 days',
        'range.30d': '30 days',
        'server.online': 'Server online',
        'server.offline': 'Server offline',
        'server.vectors': 'vectors',
        'btn.refresh': 'Refresh',
        'loading': 'Loading…',
        'backfilling': 'Indexing recent sessions in background…',
        'empty.data': 'No OpenViking activity recorded in this window',
        'kpi.totalCalls': 'Total OV calls',
        'kpi.successRate': 'Success rate',
        'kpi.latency': 'Latency (P50 / P95)',
        'kpi.context': 'OV context injected',
        'kpi.contextSub': 'Avg share of triggered input',
        'kpi.sessions': 'Active sessions',
        'kpi.root': 'Root',
        'kpi.subagent': 'Subagent',
        'kpi.serverHealth': 'OV Server health',
        'kpi.healthy': 'Healthy',
        'kpi.degraded': 'Degraded',
        'ops.trendTitle': 'Call volume & P95 latency trend',
        'ops.trendSub': 'Stacked by channel with measured tool P95 latency',
        'ops.latencyTitle': 'Operation latency percentiles (P50 / P95 / Max)',
        'ops.latencySub': 'Live tools/execute timing + historical log backfill',
        'ops.topSessions': 'Top sessions by OV activity',
        'ops.topSessionsSub': 'Click any row to inspect its timeline',
        'ops.observerTitle': 'OpenViking Server components',
        'ops.observerSub': 'Read-only snapshot from /api/v1/observer/*',
        'res.banner': 'High-level deterministic clustering (0 LLM tokens) · Grouped by viking:// taxonomy, click to drill down',
        'res.chAll': 'All channels',
        'res.chRecall': 'Auto-Recall only',
        'res.chCli': 'ov CLI / MCP only',
        'res.l1Title': 'Top-level resource buckets',
        'res.l1Sub': 'By read hits · estimated context tokens',
        'res.invTitle': 'Memory inventory vs hotness',
        'res.l2Title': 'Semantic domain clusters',
        'res.l2Sub': 'Sorted by hits · click a cluster to drill down',
        'res.drawerTitle': 'Cluster drill-down',
        'res.drawerHint': 'Select an L2 cluster on the left to inspect top URIs',
        'res.viewInVfs': 'Open in VFS →',
        'res.totalReads': 'Total reads',
        'res.retry': 'Retry',
        'vfs.searchPlaceholder': 'Search viking:// paths, memory abstracts, or docs…',
        'vfs.modeFind': 'Semantic find',
        'vfs.modeGlob': 'Path glob',
        'vfs.roNotice': 'Strictly read-only · No write actions',
        'vfs.filterPlaceholder': 'Filter loaded nodes…',
        'vfs.copyUri': 'Copy URI',
        'vfs.copied': 'URI copied',
        'vfs.raw': 'Raw text',
        'vfs.rendered': 'Rendered',
        'vfs.selectPrompt': 'Select a file from the VFS tree or search above to preview L0/L1/L2 content',
        'vfs.related': 'Related hot resources in same cluster (7d · read-only)',
        'ses.tableTitle': 'DSH sessions ↔ OV sync status',
        'ses.searchPlaceholder': 'Filter by title or session ID…',
        'ses.all': 'All',
        'ses.rootOnly': 'Root',
        'ses.subOnly': 'Subagent',
        'ses.errOnly': 'Errors',
        'ses.timelineTitle': 'Session OV timeline',
        'ses.openSession': 'Open session ↗',
        'ses.tasksTitle': 'OV Server async tasks',
        'ses.diagTitle': 'Local hook state & pending queue',
        'unit.calls': 'calls',
        'unit.sessions': 'sessions',
        'unit.buckets': 'buckets',
        'unit.memories': 'memories',
        'kpi.measured': 'Measured',
        'kpi.windowSessions': 'Sessions in window',
        'kpi.localPending': 'Local pending',
        'col.session': 'Session',
        'col.avgLatency': 'Avg latency',
        'col.contextShare': 'Context share',
        'col.context': 'Context',
        'col.status': 'Status',
        'col.category': 'Category',
        'col.share': 'Share',
        'col.count': 'Count',
        'col.topUri': 'Top URI',
        'col.hits': 'Hits',
        'col.avgScore': 'Avg score',
        'col.taskType': 'Task type',
        'col.targetResource': 'Target resource',
        'col.duration': 'Duration',
        'status.ok': 'OK',
        'status.errSuffix': 'err',
        'obs.queue': 'Async queues',
        'obs.errorsTotal': 'Errors (total)',
        'obs.vikingdb': 'VikingDB vector store',
        'obs.retrieval': 'Retrieval stats',
        'obs.fsModels': 'Filesystem & models',
        'op.search': 'ov find / search / grep',
        'op.read': 'ov read / abstract / overview',
        'op.list': 'ov ls / tree / stat',
        'op.write': 'ov write / add-resource',
        'op.other': 'Other OV CLI / MCP',
        'l1.entities': 'Memories · Entities',
        'l1.skills': 'Agent skills',
        'l1.preferences': 'Memories · Preferences',
        'l1.shared_resources': 'Shared resources',
        'l1.user_resources': 'Personal resources',
        'l1.sessions': 'Session archives',
        'l1.profile': 'User profile',
        'l1.events_cases': 'Memories · Events & cases',
        'l1.other': 'Other resources',
        'res.catDist': 'Inventory by category',
        'res.hotness': 'Access hotness',
        'res.stale7d': 'Stale 7d',
        'res.stale30d': 'Stale 30d',
        'res.drawerSub': 'Expanded on demand when clicking a cluster (read-only)',
        'res.estContext': 'Est. context',
        'res.recallShare': 'Auto-Recall share',
        'vfs.searchBtn': 'Search',
        'vfs.clearSearch': 'Clear',
        'vfs.noMatches': 'No matching resources',
        'vfs.emptyContent': '(No content at this tier)',
        'vfs.loadFailed': 'Load failed',
        'vfs.tierAbstract': 'Abstract',
        'vfs.tierOverview': 'Overview',
        'vfs.tierFull': 'Full content',
        'vfs.size': 'Size',
        'vfs.updated': 'Updated',
        'vfs.endpoint': 'Endpoint',
        'vfs.reads7d': '7d agent reads',
        'ses.captureCommitTip': 'Capture → Commit progress: each turn is captured asynchronously into the OV session buffer; once buffered tokens reach the threshold (default 100k) or the session goes idle, OV commits the archive and extracts long-term memories, then resets the counter.',
        'ses.historyInjected': 'Injected',
        'ses.historyNotInjected': 'Not sent',
        'ses.selectTimeline': 'Select a session on the left to inspect its OV timeline',
        'ses.noTasks': 'No recent async tasks',
        'diag.conf': 'ovcli.conf config',
        'diag.loaded': 'Loaded',
        'diag.missing': 'Missing',
        'diag.channel': 'Active read channel',
        'diag.channelCli': 'Recall + ov CLI (MCP off)',
        'diag.channelMcp': 'Recall + MCP + CLI',
        'diag.hookFiles': 'Local hook-state files',
        'diag.pendingQueue': 'Local pending retry queue',
        'diag.pendingUnit': 'queued',
        'diag.debugLog': 'Debug exact recall log',
        'diag.enabled': 'Enabled',
        'diag.optionalOff': 'Off (optional)',
      },
    };

    /* ── Styles (100% host theme tokens + scoped class prefix .ovo-) ───────── */
    const CSS = `
.ovo-root {
  height: 100%;
  width: 100%;
  display: flex;
  flex-direction: column;
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "SF Pro Display", sans-serif;
  font-size: 13px;
  line-height: 1.45;
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  position: relative;
}
.ovo-root * { box-sizing: border-box; }
.ovo-mono { font-family: "SF Mono", Menlo, Monaco, Consolas, monospace; font-variant-numeric: tabular-nums; }
.ovo-header {
  flex: none;
  min-height: 54px;
  padding: 0 20px;
  border-bottom: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  background: var(--dsw-alias-bg-base, #ffffff);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
}
.ovo-header-left { display: flex; align-items: center; gap: 10px; white-space: nowrap; }
.ovo-title { font-size: 15px; font-weight: 700; margin: 0; color: var(--dsw-alias-label-primary, #111827); }
.ovo-badge {
  display: inline-flex; align-items: center; gap: 4px;
  padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 600;
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  background: var(--dsw-alias-bg-layer-1, #f9fafb);
  color: var(--dsw-alias-label-secondary, #4b5563);
  white-space: nowrap;
}
.ovo-badge-ok {
  border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary, #10b981) 35%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-success-primary, #10b981) 12%, transparent);
  color: var(--dsw-alias-state-success-primary, #047857);
}
.ovo-badge-warn {
  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #f59e0b) 35%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary, #f59e0b) 12%, transparent);
  color: var(--dsw-alias-state-warn-primary, #b45309);
}
.ovo-badge-err {
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary, #ef4444) 35%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary, #ef4444) 12%, transparent);
  color: var(--dsw-alias-state-error-primary, #b91c1c);
}
.ovo-badge-brand {
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary, #2563eb) 35%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #2563eb) 12%, transparent);
  color: var(--dsw-alias-brand-primary, #2563eb);
}
.ovo-tabs { display: flex; align-items: stretch; gap: 4px; height: 54px; }
.ovo-tab {
  position: relative; border: 0; background: transparent; cursor: pointer;
  padding: 0 14px; font-size: 13px; font-weight: 500; white-space: nowrap;
  color: var(--dsw-alias-label-secondary, #4b5563);
  border-bottom: 2px solid transparent;
  transition: color .12s ease, border-color .12s ease;
}
.ovo-tab:hover { color: var(--dsw-alias-label-primary, #111827); }
.ovo-tab[data-active="true"] {
  color: var(--dsw-alias-brand-primary, #2563eb);
  border-bottom-color: var(--dsw-alias-brand-primary, #2563eb);
  font-weight: 650;
}
.ovo-header-right { display: flex; align-items: center; gap: 10px; }
.ovo-seg {
  display: inline-flex; align-items: center; gap: 2px; padding: 2px;
  border-radius: 8px; border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  background: var(--dsw-alias-bg-layer-1, #f3f4f6);
}
.ovo-seg-btn {
  border: 0; background: transparent; cursor: pointer; border-radius: 6px;
  padding: 4px 10px; font-size: 11px; font-weight: 500;
  color: var(--dsw-alias-label-secondary, #4b5563);
}
.ovo-seg-btn[data-active="true"] {
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-brand-primary, #2563eb);
  font-weight: 650;
  box-shadow: 0 1px 2px rgba(0, 0, 0, .08);
}
.ovo-icon-btn {
  width: 30px; height: 30px; border-radius: 7px; cursor: pointer;
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-secondary, #4b5563);
  display: inline-flex; align-items: center; justify-content: center;
}
.ovo-icon-btn:hover { background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,.12)); }
.ovo-btn {
  height: 30px; padding: 0 10px; border-radius: 7px; cursor: pointer;
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  font-size: 12px; display: inline-flex; align-items: center; gap: 5px; white-space: nowrap;
}
.ovo-btn:hover { background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,.12)); }
.ovo-link-btn {
  border: 0; background: transparent; cursor: pointer; padding: 2px 4px;
  color: var(--dsw-alias-brand-primary, #2563eb); font-size: 11px; font-weight: 600; white-space: nowrap;
}
.ovo-link-btn:hover { text-decoration: underline; }
.ovo-progress-bar {
  height: 2px; width: 100%; background: transparent; overflow: hidden; flex: none;
}
.ovo-progress-fill {
  height: 100%; background: var(--dsw-alias-brand-primary, #2563eb);
  transition: width .2s ease;
}
.ovo-progress-indet {
  width: 35%; animation: ovo-slide 1.2s ease-in-out infinite;
}
@keyframes ovo-slide {
  0% { transform: translateX(-100%); }
  100% { transform: translateX(350%); }
}
.ovo-body {
  flex: 1; min-height: 0; overflow-y: auto; padding: 18px 22px 28px;
  display: flex; flex-direction: column; gap: 14px;
}
.ovo-body-flush {
  flex: 1; min-height: 0; overflow: hidden; display: flex; flex-direction: column;
}
.ovo-kpis { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 12px; }
@media (max-width: 1120px) { .ovo-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.ovo-split { display: grid; grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); gap: 14px; }
.ovo-split-55 { display: grid; grid-template-columns: minmax(0, 5.5fr) minmax(0, 6.5fr); gap: 14px; }
@media (max-width: 1020px) { .ovo-split, .ovo-split-55 { grid-template-columns: 1fr; } }
.ovo-card {
  min-width: 0;
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  border-radius: 11px;
  background: var(--dsw-alias-bg-layer-1, #ffffff);
  padding: 15px 16px;
  display: flex; flex-direction: column; gap: 10px;
}
.ovo-kpi-label { font-size: 12px; color: var(--dsw-alias-label-secondary, #4b5563); font-weight: 600; }
.ovo-kpi-val { font-size: 24px; font-weight: 750; letter-spacing: -.5px; display: flex; align-items: baseline; gap: 6px; }
.ovo-kpi-sub { font-size: 11px; color: var(--dsw-alias-label-secondary, #6b7280); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ovo-card-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; }
.ovo-card-title { font-size: 14px; font-weight: 700; margin: 0; }
.ovo-card-sub { font-size: 11px; color: var(--dsw-alias-label-secondary, #6b7280); margin-top: 2px; }
.ovo-track { height: 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2, #e5e7eb); overflow: hidden; width: 100%; }
.ovo-track-fill { height: 100%; border-radius: 999px; background: var(--dsw-alias-brand-primary, #2563eb); }
.ovo-table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 12px; }
.ovo-table th {
  text-align: left; padding: 8px; font-size: 11px; font-weight: 650;
  color: var(--dsw-alias-label-secondary, #6b7280);
  border-bottom: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  background: var(--dsw-alias-bg-layer-2, #f9fafb);
  white-space: nowrap;
}
.ovo-table td {
  padding: 9px 8px; border-bottom: 1px solid var(--dsw-alias-border-l1, #f0f2f5);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.ovo-table tbody tr { cursor: pointer; }
.ovo-table tbody tr:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary, #111827) 6%, transparent); }
.ovo-table tbody tr[data-selected="true"] {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #2563eb) 10%, transparent);
}
.ovo-obs-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.ovo-obs-box {
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  border-radius: 8px; padding: 10px 12px;
  background: var(--dsw-alias-bg-base, #ffffff);
}
.ovo-obs-box h4 { margin: 0 0 8px; font-size: 12px; font-weight: 700; }
.ovo-obs-row {
  display: flex; justify-content: space-between; align-items: center; gap: 6px;
  font-size: 11px; padding: 3px 0;
  border-bottom: 1px solid var(--dsw-alias-border-l1, #f3f4f6);
}
.ovo-obs-row:last-child { border-bottom: 0; }
.ovo-banner {
  display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
  padding: 9px 14px; border-radius: 9px;
  border: 1px solid color-mix(in srgb, var(--dsw-alias-brand-primary, #2563eb) 28%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #2563eb) 8%, transparent);
  font-size: 12px;
}
.ovo-cluster-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; }
@media (max-width: 780px) { .ovo-cluster-grid { grid-template-columns: 1fr; } }
.ovo-cluster-card {
  text-align: left; cursor: pointer; padding: 10px 12px; border-radius: 9px;
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  background: var(--dsw-alias-bg-base, #ffffff);
  color: inherit; display: flex; flex-direction: column; gap: 6px;
}
.ovo-cluster-card:hover { background: var(--dsw-alias-bg-layer-2, rgba(128,128,128,.12)); }
.ovo-cluster-card[data-selected="true"] {
  border-color: var(--dsw-alias-brand-primary, #2563eb);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #2563eb) 8%, transparent);
}
.ovo-stack-bar { display: flex; height: 9px; border-radius: 5px; overflow: hidden; background: var(--dsw-alias-bg-layer-2, #e5e7eb); width: 100%; }
.ovo-input {
  height: 32px; padding: 0 10px; border-radius: 7px; font-size: 12px;
  border: 1px solid var(--dsw-alias-border-l1, #d1d5db);
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  outline: none;
}
.ovo-input:focus { border-color: var(--dsw-alias-brand-primary, #2563eb); }
.ovo-vfs-top {
  flex: none; padding: 10px 20px; border-bottom: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  background: var(--dsw-alias-bg-layer-1, #f9fafb);
  display: flex; flex-direction: column; gap: 8px;
}
.ovo-vfs-main { flex: 1; min-height: 0; display: grid; grid-template-columns: 330px minmax(0, 1fr); }
@media (max-width: 900px) { .ovo-vfs-main { grid-template-columns: 240px minmax(0, 1fr); } }
.ovo-vfs-tree {
  border-right: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  background: var(--dsw-alias-bg-layer-1, #fbfbfc);
  display: flex; flex-direction: column; min-height: 0;
}
.ovo-vfs-tree-scroll { flex: 1; min-height: 0; overflow-y: auto; padding: 6px; }
.ovo-tree-row {
  width: 100%; border: 0; background: transparent; cursor: pointer;
  display: flex; align-items: center; gap: 6px; padding: 5px 8px;
  border-radius: 6px; color: var(--dsw-alias-label-primary, #111827);
  font-size: 12px; text-align: left; white-space: nowrap;
}
.ovo-tree-row:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary, #111827) 7%, transparent); }
.ovo-tree-row[data-selected="true"] {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #2563eb) 14%, transparent);
  color: var(--dsw-alias-brand-primary, #2563eb);
  font-weight: 650;
}
.ovo-vfs-reader {
  min-height: 0; overflow-y: auto; padding: 18px 24px;
  display: flex; flex-direction: column; gap: 12px;
}
.ovo-tier-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
.ovo-tier-btn {
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  background: var(--dsw-alias-bg-base, #ffffff);
  color: var(--dsw-alias-label-primary, #111827);
  border-radius: 8px; padding: 8px 10px; cursor: pointer; text-align: left;
  display: flex; align-items: center; gap: 8px;
}
.ovo-tier-btn[data-active="true"] {
  border-color: var(--dsw-alias-brand-primary, #2563eb);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary, #2563eb) 10%, transparent);
  color: var(--dsw-alias-brand-primary, #2563eb);
}
.ovo-md {
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  border-radius: 9px; padding: 16px 18px;
  background: var(--dsw-alias-bg-base, #ffffff);
  line-height: 1.65; font-size: 13px; overflow-x: auto;
}
.ovo-md h1 { font-size: 18px; margin: 0 0 10px; }
.ovo-md h2 { font-size: 15px; margin: 14px 0 6px; }
.ovo-md h3 { font-size: 13.5px; margin: 12px 0 4px; }
.ovo-md pre {
  padding: 10px 12px; border-radius: 7px; overflow-x: auto;
  background: var(--dsw-alias-bg-layer-2, #f3f4f6); font-size: 11.5px;
}
.ovo-md code {
  padding: 1px 4px; border-radius: 4px; font-size: 11.5px;
  background: var(--dsw-alias-bg-layer-2, #f3f4f6);
}
.ovo-md pre code { background: transparent; padding: 0; }
.ovo-timeline { list-style: none; margin: 0; padding: 0 0 0 18px; border-left: 1px solid var(--dsw-alias-border-l2, #d1d5db); display: flex; flex-direction: column; gap: 10px; }
.ovo-tl-item {
  position: relative; padding: 9px 12px; border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l1, #e5e7eb);
  background: var(--dsw-alias-bg-base, #ffffff);
}
.ovo-tl-dot {
  position: absolute; left: -24px; top: 13px; width: 9px; height: 9px; border-radius: 50%;
  border: 2px solid var(--dsw-alias-bg-base, #ffffff);
}
.ovo-toast {
  position: absolute; bottom: 18px; right: 22px; z-index: 20;
  padding: 7px 13px; border-radius: 8px; font-size: 12px; font-weight: 600;
  background: var(--dsw-alias-bg-overlay, #1f2937);
  color: var(--dsw-alias-label-primary, #ffffff);
  border: 1px solid var(--dsw-alias-border-l2, #374151);
  box-shadow: 0 6px 20px rgba(0, 0, 0, .18);
}
.ovo-empty {
  padding: 36px 16px; text-align: center;
  color: var(--dsw-alias-label-secondary, #6b7280); font-size: 12.5px;
}
.ovo-tip-wrap {
  position: relative; display: inline-flex; align-items: center; gap: 4px;
}
.ovo-tip-icon {
  display: inline-flex; align-items: center; justify-content: center;
  width: 14px; height: 14px; border-radius: 50%; cursor: help;
  font-size: 10px; font-weight: 700; line-height: 1;
  border: 1px solid var(--dsw-alias-border-l2, #9ca3af);
  color: var(--dsw-alias-label-secondary, #6b7280);
  background: var(--dsw-alias-bg-base, transparent);
}
.ovo-tip-bubble {
  display: none; position: absolute; top: calc(100% + 6px); right: 0; z-index: 40;
  width: 270px; padding: 8px 10px; border-radius: 8px;
  white-space: normal; font-size: 11px; font-weight: 400; line-height: 1.5; text-align: left;
  background: var(--dsw-alias-bg-overlay, #1f2937);
  color: var(--dsw-alias-label-primary, #f9fafb);
  border: 1px solid var(--dsw-alias-border-l2, #374151);
  box-shadow: 0 8px 24px rgba(0, 0, 0, .2);
  pointer-events: none;
}
.ovo-tip-wrap:hover .ovo-tip-bubble,
.ovo-tip-wrap:focus-within .ovo-tip-bubble {
  display: block;
}
`;

    /* ── Helper formatters ────────────────────────────────────────────────── */
    function fmtNum(n) {
      if (n == null || !Number.isFinite(Number(n))) return '0';
      return Number(n).toLocaleString('en-US');
    }
    function fmtTokens(n) {
      const v = Number(n) || 0;
      if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
      if (v >= 1000) return `${(v / 1000).toFixed(1)}k`;
      return String(v);
    }
    function fmtBytes(n) {
      const v = Number(n) || 0;
      if (v < 1024) return `${v} B`;
      if (v < 1024 * 1024) return `${(v / 1024).toFixed(1)} KB`;
      return `${(v / 1024 / 1024).toFixed(1)} MB`;
    }
    function fmtMs(ms) {
      if (ms == null || ms === 0) return '—';
      if (ms >= 1000) return `${(ms / 1000).toFixed(2)} s`;
      return `${Math.round(ms)} ms`;
    }
    function fmtTime(ts) {
      if (!ts) return '—';
      const d = new Date(typeof ts === 'number' && ts < 1e12 ? ts * 1000 : ts);
      if (Number.isNaN(d.getTime())) return String(ts).slice(0, 16);
      return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`;
    }
    function fmtDate(ts) {
      if (!ts) return '—';
      const d = new Date(ts);
      if (Number.isNaN(d.getTime())) return String(ts).slice(0, 16);
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    }

    const CHART_COLORS = ['#2563EB', '#7C3AED', '#0891B2', '#10B981', '#F59E0B', '#EC4899', '#64748B'];

    /* ── Safe Markdown Renderer (no dangerouslySetInnerHTML) ──────────────── */
    function renderInline(text) {
      const parts = String(text || '').split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
      return parts.map((p, idx) => {
        if (p.startsWith('`') && p.endsWith('`') && p.length >= 2) {
          return h('code', { key: idx, className: 'ovo-mono' }, p.slice(1, -1));
        }
        if (p.startsWith('**') && p.endsWith('**') && p.length >= 4) {
          return h('strong', { key: idx }, p.slice(2, -2));
        }
        return p;
      });
    }

    function MarkdownView({ text, emptyLabel = '(No content)' }) {
      const blocks = useMemo(() => {
        const lines = String(text || '').split('\n');
        const out = [];
        let i = 0;
        while (i < lines.length) {
          const line = lines[i];
          if (line.startsWith('```')) {
            const buf = [];
            i++;
            while (i < lines.length && !lines[i].startsWith('```')) {
              buf.push(lines[i]);
              i++;
            }
            i++;
            out.push({ type: 'code', text: buf.join('\n') });
            continue;
          }
          if (/^#{1,3}\s+/.test(line)) {
            const level = line.match(/^(#+)/)[1].length;
            out.push({ type: `h${level}`, text: line.replace(/^#+\s+/, '') });
            i++;
            continue;
          }
          if (/^\s*[-*]\s+/.test(line)) {
            const items = [];
            while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
              items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
              i++;
            }
            out.push({ type: 'ul', items });
            continue;
          }
          if (line.trim() === '') {
            i++;
            continue;
          }
          const para = [];
          while (i < lines.length && lines[i].trim() !== '' && !/^#{1,3}\s+/.test(lines[i]) && !lines[i].startsWith('```') && !/^\s*[-*]\s+/.test(lines[i])) {
            para.push(lines[i]);
            i++;
          }
          out.push({ type: 'p', text: para.join(' ') });
        }
        return out;
      }, [text]);

      if (!text) return h('div', { className: 'ovo-empty' }, emptyLabel);
      return h(
        'div',
        { className: 'ovo-md' },
        blocks.map((b, idx) => {
          if (b.type === 'code') return h('pre', { key: idx }, h('code', { className: 'ovo-mono' }, b.text));
          if (b.type === 'h1' || b.type === 'h2' || b.type === 'h3') return h(b.type, { key: idx }, renderInline(b.text));
          if (b.type === 'ul') {
            return h('ul', { key: idx, style: { margin: '6px 0', paddingLeft: 18 } }, b.items.map((it, j) => h('li', { key: j, style: { marginBottom: 4 } }, renderInline(it))));
          }
          return h('p', { key: idx, style: { margin: '6px 0' } }, renderInline(b.text));
        }),
      );
    }

    /* ── SVG Icons ────────────────────────────────────────────────────────── */
    function IconLock() {
      return h('svg', { width: 12, height: 12, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('rect', { x: 5, y: 11, width: 14, height: 10, rx: 2 }),
        h('path', { d: 'M8 11V7a4 4 0 0 1 8 0v4' }),
      );
    }
    function IconRefresh() {
      return h('svg', { width: 14, height: 14, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' },
        h('path', { d: 'M20 5v5h-5M4 19v-5h5' }),
        h('path', { d: 'M5 9a7.5 7.5 0 0 1 12.5-3L20 10M4 14l2.5 4A7.5 7.5 0 0 0 19 15' }),
      );
    }
    function PanelIcon({ size = 16 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.5,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      },
      h('circle', { cx: 12, cy: 12, r: 8.5 }),
      h('path', { d: 'M12 12l5-3.5M12 7.5v4.5M7.5 15.5a5.5 5.5 0 0 1 9 0' }),
      h('circle', { cx: 12, cy: 12, r: 1.5, fill: 'currentColor' }),
      );
    }

    /* ── SVG Trend Chart (Tab 1) ──────────────────────────────────────────── */
    function TrendChart({ trend }) {
      if (!trend || !trend.length) return h('div', { className: 'ovo-empty' }, '—');
      const W = 680;
      const H = 200;
      const padL = 32;
      const padR = 44;
      const padT = 18;
      const padB = 24;
      const innerW = W - padL - padR;
      const innerH = H - padT - padB;
      const maxCount = Math.max(4, ...trend.map((b) => b.recall + b.cli + b.mcp));
      const maxLat = Math.max(500, ...trend.map((b) => b.p95Ms || 0));
      const step = innerW / trend.length;
      const barW = Math.max(6, Math.min(18, step * 0.56));
      const yCount = (v) => padT + innerH - (v / maxCount) * innerH;
      const yLat = (v) => padT + innerH - (v / maxLat) * innerH;

      const latPts = [];
      trend.forEach((b, i) => {
        if (b.p95Ms != null && b.p95Ms > 0) {
          latPts.push([padL + (i + 0.5) * step, yLat(b.p95Ms), b.p95Ms, b.label]);
        }
      });
      const latPath = latPts.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt[0].toFixed(1)} ${pt[1].toFixed(1)}`).join(' ');

      const labelStride = trend.length > 16 ? 3 : (trend.length > 10 ? 2 : 1);

      return h('svg', { viewBox: `0 0 ${W} ${H}`, style: { width: '100%', height: 205, display: 'block' } },
        [0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
          const y = padT + innerH * (1 - frac);
          return h('g', { key: idx },
            h('line', { x1: padL, x2: W - padR, y1: y, y2: y, stroke: 'var(--dsw-alias-border-l1, #e5e7eb)', strokeDasharray: frac ? '3 3' : undefined }),
            h('text', { x: padL - 6, y: y + 3, textAnchor: 'end', fontSize: 10, fill: 'var(--dsw-alias-label-secondary, #6b7280)' }, Math.round(maxCount * frac)),
            h('text', { x: W - padR + 6, y: y + 3, textAnchor: 'start', fontSize: 10, fill: 'var(--dsw-alias-state-warn-primary, #d97706)' }, `${Math.round(maxLat * frac)}`),
          );
        }),
        trend.map((b, i) => {
          const cx = padL + (i + 0.5) * step;
          const total = b.recall + b.cli + b.mcp;
          const segs = [
            { v: b.recall, color: '#2563EB' },
            { v: b.cli + b.mcp - Math.min(b.errors, b.cli + b.mcp), color: '#0891B2' },
            { v: Math.min(b.errors, total), color: '#EF4444' },
          ];
          let acc = 0;
          return h('g', { key: i },
            segs.map((seg, j) => {
              if (!seg.v) return null;
              const yTop = yCount(acc + seg.v);
              const yBot = yCount(acc);
              acc += seg.v;
              return h('rect', {
                key: j,
                x: cx - barW / 2,
                y: yTop,
                width: barW,
                height: Math.max(1, yBot - yTop),
                rx: 2,
                fill: seg.color,
              }, h('title', null, `${b.label}: Recall ${b.recall}, CLI/MCP ${b.cli + b.mcp}, Err ${b.errors}`));
            }),
            (i % labelStride === 0 || i === trend.length - 1)
              ? h('text', { x: cx, y: H - 6, textAnchor: 'middle', fontSize: 10, fill: 'var(--dsw-alias-label-secondary, #6b7280)' }, b.label)
              : null,
          );
        }),
        latPath ? h('path', { d: latPath, fill: 'none', stroke: '#F59E0B', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' }) : null,
        latPts.map((pt, i) => h('circle', { key: i, cx: pt[0], cy: pt[1], r: 3, fill: '#F59E0B', stroke: 'var(--dsw-alias-bg-base, #fff)', strokeWidth: 1.2 },
          h('title', null, `${pt[3]} P95: ${pt[2]} ms`))),
      );
    }

    /* ── SVG Donut Chart (Tab 2) ──────────────────────────────────────────── */
    function DonutChart({ items, total, label = 'Total reads' }) {
      let offset = 0;
      return h('div', { style: { position: 'relative', width: 156, height: 156, flex: 'none', margin: '0 auto' } },
        h('svg', { viewBox: '0 0 180 180', style: { width: '100%', height: '100%', display: 'block' } },
          h('circle', { cx: 90, cy: 90, r: 70, fill: 'none', stroke: 'var(--dsw-alias-bg-layer-2, #e5e7eb)', strokeWidth: 18 }),
          h('g', { fill: 'none', strokeWidth: 18, transform: 'rotate(-90 90 90)' },
            items.map((it, idx) => {
              const pct = total > 0 ? (it.count / total) * 100 : 0;
              const dash = Math.max(0.8, pct - 0.8);
              const el = h('circle', {
                key: it.key,
                cx: 90,
                cy: 90,
                r: 70,
                pathLength: 100,
                stroke: CHART_COLORS[idx % CHART_COLORS.length],
                strokeDasharray: `${dash} ${100 - dash}`,
                strokeDashoffset: -offset,
              });
              offset += pct;
              return el;
            }),
          ),
        ),
        h('div', { style: { position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' } },
          h('strong', { className: 'ovo-mono', style: { fontSize: 24, lineHeight: 1.1 } }, fmtNum(total)),
          h('span', { style: { fontSize: 11, color: 'var(--dsw-alias-label-secondary, #6b7280)' } }, label),
        ),
      );
    }

    /* ── Error Boundary ───────────────────────────────────────────────────── */
    class ErrorBoundary extends React.Component {
      constructor(props) {
        super(props);
        this.state = { error: null };
      }
      static getDerivedStateFromError(error) {
        return { error };
      }
      render() {
        if (this.state.error) {
          return h('div', { className: 'ovo-root', style: { padding: 24 } },
            h('div', { className: 'ovo-card' },
              h('h3', { style: { margin: 0 } }, 'OV Observatory render error'),
              h('pre', { className: 'ovo-mono', style: { fontSize: 12, whiteSpace: 'pre-wrap' } }, String(this.state.error?.message || this.state.error)),
            ),
          );
        }
        return this.props.children;
      }
    }

    /* ── Main Workbench Page ──────────────────────────────────────────────── */
    function createObservatoryPage(ctx) {
      return function ObservatoryPage() {
        const localeSvc = ctx.get('locale');
        const [, setLocaleTick] = useState(0);
        useEffect(() => (localeSvc?.subscribe ? localeSvc.subscribe(() => setLocaleTick((x) => x + 1)) : undefined), [localeSvc]);
        const t = useCallback((key) => {
          const lang = localeSvc?.getLocale?.()?.active?.startsWith('en') ? 'en' : 'zh';
          return DICTS[lang]?.[key] || DICTS.zh[key] || key;
        }, [localeSvc]);

        const [tab, setTab] = useState('ops');
        const [range, setRange] = useState('today');
        const [loading, setLoading] = useState(false);
        const [serverData, setServerData] = useState(null);
        const [opsData, setOpsData] = useState(null);
        const [resData, setResData] = useState(null);
        const [resChannel, setResChannel] = useState('all');
        const [selectedClusterKey, setSelectedClusterKey] = useState(null);
        const [sessionsData, setSessionsData] = useState(null);
        const [selectedSessionId, setSelectedSessionId] = useState(null);
        const [timelineData, setTimelineData] = useState(null);
        const [sessionSearch, setSessionSearch] = useState('');
        const [sessionFilter, setSessionFilter] = useState('all');
        const [toast, setToast] = useState('');
        const [apiError, setApiError] = useState('');

        // Tab 3 VFS state
        const [vfsNodes, setVfsNodes] = useState({}); // uri -> { loading, entries, error }
        const [vfsOpen, setVfsOpen] = useState({}); // uri -> boolean
        const [vfsFilter, setVfsFilter] = useState('');
        const [vfsSelectedUri, setVfsSelectedUri] = useState('');
        const [vfsTier, setVfsTier] = useState('overview');
        const [vfsRawMode, setVfsRawMode] = useState(false);
        const [vfsContent, setVfsContent] = useState(null);
        const [vfsContentLoading, setVfsContentLoading] = useState(false);
        const [vfsQuery, setVfsQuery] = useState('');
        const [vfsSearchMode, setVfsSearchMode] = useState('find');
        const [vfsSearchRes, setVfsSearchRes] = useState(null);
        const [vfsSearching, setVfsSearching] = useState(false);

        const tabReqRef = useRef(0);
        const contentReqRef = useRef(0);
        const timelineReqRef = useRef(0);

        const toastTimer = useRef(null);
        useEffect(() => () => clearTimeout(toastTimer.current), []);
        const showToast = useCallback((msg) => {
          setToast(msg);
          clearTimeout(toastTimer.current);
          toastTimer.current = setTimeout(() => setToast(''), 2200);
        }, []);

        const apiGet = useCallback(async (path) => {
          try {
            const res = await fetch(`api/ov-observatory${path}`, { cache: 'no-store' });
            const data = await res.json().catch(() => null);
            if (!res.ok) {
              return { ok: false, error: data?.error || `HTTP ${res.status}` };
            }
            return data || { ok: false, error: 'Empty response' };
          } catch (err) {
            return { ok: false, error: err?.message || String(err) };
          }
        }, []);

        const loadServer = useCallback(async (force = false) => {
          try {
            const data = await apiGet(`/server/overview${force ? '?refresh=1' : ''}`);
            if (data?.ok) setServerData(data);
            else if (data?.error) setApiError(`Server API: ${data.error}`);
          } catch { /* ignore */ }
        }, [apiGet]);

        // VFS helpers
        const userSpace = serverData?.user || serverData?.connection?.user || '';
        const userRootPrefix = userSpace ? `viking://user/${userSpace}` : 'viking://~';
        const pinnedRoots = useMemo(() => ([
          { key: 'memories', label: 'memories', uri: `${userRootPrefix}/memories` },
          { key: 'resources', label: 'resources', uri: 'viking://resources' },
          { key: 'skills', label: 'agent/skills', uri: 'viking://agent/skills' },
          { key: 'user_resources', label: 'user/resources', uri: `${userRootPrefix}/resources` },
          { key: 'sessions', label: 'sessions', uri: `${userRootPrefix}/sessions` },
        ]), [userRootPrefix]);

        const loadDir = useCallback(async (uri, force = false) => {
          setVfsNodes((prev) => ({ ...prev, [uri]: { ...(prev[uri] || {}), loading: true, error: null } }));
          try {
            const d = await apiGet(`/vfs/ls?uri=${encodeURIComponent(uri)}${force ? '&refresh=1' : ''}`);
            setVfsNodes((prev) => ({
              ...prev,
              [uri]: { loading: false, entries: d.entries || [], error: d.ok ? null : d.error },
            }));
          } catch (err) {
            setVfsNodes((prev) => ({ ...prev, [uri]: { loading: false, entries: [], error: String(err) } }));
          }
        }, [apiGet]);

        const loadFileContent = useCallback(async (uri, tier, force = false) => {
          if (!uri) return;
          const reqId = ++contentReqRef.current;
          setVfsContentLoading(true);
          try {
            const d = await apiGet(`/vfs/content?uri=${encodeURIComponent(uri)}&tier=${tier}${force ? '&refresh=1' : ''}`);
            if (reqId === contentReqRef.current) setVfsContent(d);
          } finally {
            if (reqId === contentReqRef.current) setVfsContentLoading(false);
          }
        }, [apiGet]);

        const loadTab = useCallback(async (activeTab, activeRange, force = false) => {
          const reqId = ++tabReqRef.current;
          setLoading(true);
          setApiError('');
          const qRefresh = force ? '&refresh=1' : '';
          try {
            if (activeTab === 'ops') {
              const [ops] = await Promise.all([
                apiGet(`/ops/summary?range=${activeRange}${qRefresh}`),
                loadServer(force),
              ]);
              if (reqId === tabReqRef.current) {
                if (ops?.ok) setOpsData(ops);
                else if (ops?.error) setApiError(ops.error);
              }
            } else if (activeTab === 'resources') {
              const [clusters] = await Promise.all([
                apiGet(`/resources/clusters?range=${activeRange}&channel=${resChannel}${qRefresh}`),
                loadServer(force),
              ]);
              if (reqId === tabReqRef.current) {
                if (clusters?.ok) {
                  setResData(clusters);
                  setSelectedClusterKey((prev) => (prev && clusters.l2.some((c) => c.key === prev) ? prev : (clusters.l2[0]?.key || null)));
                } else if (clusters?.error) {
                  setApiError(clusters.error);
                }
              }
            } else if (activeTab === 'sessions') {
              const [ses] = await Promise.all([
                apiGet(`/ops/sessions?range=${activeRange}${qRefresh}`),
                loadServer(force),
              ]);
              if (reqId === tabReqRef.current) {
                if (ses?.ok) {
                  setSessionsData(ses);
                  setSelectedSessionId((prev) => (prev && ses.sessions.some((s) => s.id === prev) ? prev : (ses.sessions[0]?.id || null)));
                } else if (ses?.error) {
                  setApiError(ses.error);
                }
              }
            } else if (activeTab === 'vfs') {
              await loadServer(force);
              if (force) {
                const openRootUris = pinnedRoots.map((r) => r.uri).filter((u) => vfsOpen[u]);
                await Promise.all([
                  ...openRootUris.map((u) => loadDir(u, true)),
                  vfsSelectedUri ? loadFileContent(vfsSelectedUri, vfsTier, true) : Promise.resolve(),
                ]);
              }
            }
          } finally {
            if (reqId === tabReqRef.current) setLoading(false);
          }
        }, [apiGet, loadServer, resChannel, pinnedRoots, vfsOpen, loadDir, vfsSelectedUri, loadFileContent, vfsTier]);

        useEffect(() => {
          loadTab(tab, range, false);
        }, [tab, range, resChannel]); // eslint-disable-line react-hooks/exhaustive-deps

        useEffect(() => {
          if (tab !== 'sessions') return;
          if (!selectedSessionId) {
            setTimelineData(null);
            return;
          }
          const reqId = ++timelineReqRef.current;
          setTimelineData(null);
          apiGet(`/ops/session?id=${encodeURIComponent(selectedSessionId)}`).then((d) => {
            if (reqId === timelineReqRef.current && d?.ok) setTimelineData(d);
          }).catch(() => {});
        }, [tab, selectedSessionId, apiGet]);

        useEffect(() => {
          if (tab !== 'vfs' || !serverData) return;
          const memUri = `${userRootPrefix}/memories`;
          if (!vfsNodes[memUri]) {
            setVfsOpen((prev) => ({ ...prev, [memUri]: true }));
            loadDir(memUri);
          }
        }, [tab, serverData, userRootPrefix, vfsNodes, loadDir]);

        useEffect(() => {
          if (tab === 'vfs' && vfsSelectedUri) {
            loadFileContent(vfsSelectedUri, vfsTier, false);
          }
        }, [tab, vfsSelectedUri, vfsTier, loadFileContent]);

        const openUriInVfs = useCallback((uri) => {
          setVfsSelectedUri(uri);
          setVfsTier('overview');
          setVfsRawMode(false);
          setTab('vfs');
        }, []);

        const openDshSession = useCallback((sid) => {
          const uiWs = ctx.get('uiWorkspace');
          const layout = ctx.get('layout');
          const sessionsSvc = ctx.get('sessions');
          const target = sessionsSvc?.subagentAddress?.(sid) ?? sid;
          if (uiWs?.openSession) {
            uiWs.openSession(target);
          }
          if (layout?.selectPanel) layout.selectPanel('conversation');
        }, []);

        const runVfsSearch = useCallback(async () => {
          const q = vfsQuery.trim();
          if (!q) {
            setVfsSearchRes(null);
            return;
          }
          setVfsSearching(true);
          try {
            const d = await apiGet(`/vfs/search?q=${encodeURIComponent(q)}&mode=${vfsSearchMode}`);
            setVfsSearchRes(d);
          } finally {
            setVfsSearching(false);
          }
        }, [apiGet, vfsQuery, vfsSearchMode]);

        /* ── Render Header ──────────────────────────────────────────────── */
        const vectorCount = serverData?.observer?.vikingdb?.vectorCount || 0;
        const header = h('header', { className: 'ovo-header' },
          h('div', { className: 'ovo-header-left' },
            h(PanelIcon, { size: 18 }),
            h('h1', { className: 'ovo-title' }, t('header.title')),
            h('span', { className: 'ovo-badge' }, h(IconLock), t('header.readonly')),
          ),
          h('nav', { className: 'ovo-tabs', role: 'tablist' },
            [
              ['ops', t('tab.ops')],
              ['resources', t('tab.resources')],
              ['vfs', t('tab.vfs')],
              ['sessions', t('tab.sessions')],
            ].map(([id, label]) => h('button', {
              key: id,
              type: 'button',
              role: 'tab',
              'aria-selected': tab === id,
              'data-active': tab === id ? 'true' : 'false',
              className: 'ovo-tab',
              onClick: () => setTab(id),
            }, label)),
          ),
          h('div', { className: 'ovo-header-right' },
            h('div', { className: 'ovo-seg', role: 'group' },
              [
                ['today', t('range.today')],
                ['7d', t('range.7d')],
                ['30d', t('range.30d')],
              ].map(([id, label]) => h('button', {
                key: id,
                type: 'button',
                className: 'ovo-seg-btn',
                'data-active': range === id ? 'true' : 'false',
                onClick: () => setRange(id),
              }, label)),
            ),
            h('span', { className: `ovo-badge ${serverData?.online ? 'ovo-badge-ok' : 'ovo-badge-err'}` },
              serverData?.online
                ? `${t('server.online')} · ${fmtTokens(vectorCount)} ${t('server.vectors')}`
                : t('server.offline'),
            ),
            h('button', {
              type: 'button',
              className: 'ovo-icon-btn',
              title: t('btn.refresh'),
              'aria-label': t('btn.refresh'),
              onClick: () => loadTab(tab, range, true),
            }, h(IconRefresh)),
          ),
        );

        const backfill = opsData?.backfill || resData?.backfill || sessionsData?.backfill;
        const showProgress = loading || backfill?.running;
        const progressPct = backfill?.running && backfill.total > 0
          ? Math.round((backfill.scanned / backfill.total) * 100)
          : null;

        const progressBar = h('div', { className: 'ovo-progress-bar', role: showProgress ? 'progressbar' : undefined },
          showProgress
            ? h('div', {
              className: `ovo-progress-fill ${progressPct === null ? 'ovo-progress-indet' : ''}`,
              style: progressPct !== null ? { width: `${progressPct}%` } : undefined,
            })
            : null,
        );

        /* ── Render Tab 1: Ops Overview ─────────────────────────────────── */
        function renderOpsTab() {
          const kpi = opsData?.kpi;
          const obs = serverData?.observer;
          const localPending = serverData?.local?.pendingCount ?? sessionsData?.local?.pendingCount ?? 0;
          const maxOpMs = Math.max(1000, ...(opsData?.opBreakdown || []).map((o) => o.maxMs || 0));

          return h('div', { className: 'ovo-body' },
            // 5 KPI cards
            h('section', { className: 'ovo-kpis' },
              h('article', { className: 'ovo-card' },
                h('div', { className: 'ovo-kpi-label' }, t('kpi.totalCalls')),
                h('div', { className: 'ovo-kpi-val ovo-mono' }, fmtNum(kpi?.totalCalls ?? 0), h('span', { style: { fontSize: 12, fontWeight: 500 } }, t('unit.calls'))),
                h('div', { className: 'ovo-kpi-sub ovo-mono' }, `Recall ${kpi?.recallCalls ?? 0} · CLI ${kpi?.cliCalls ?? 0} · MCP ${kpi?.mcpCalls ?? 0}`),
                h('span', { className: `ovo-badge ${(kpi?.successRatePct ?? 100) >= 95 ? 'ovo-badge-ok' : 'ovo-badge-warn'}`, style: { alignSelf: 'flex-start' } }, `${t('kpi.successRate')} ${kpi?.successRatePct ?? 100}%`),
              ),
              h('article', { className: 'ovo-card' },
                h('div', { className: 'ovo-kpi-label' }, t('kpi.latency')),
                h('div', { className: 'ovo-kpi-val ovo-mono' },
                  fmtMs(kpi?.p50Ms),
                  kpi?.p95Ms ? h('span', { className: 'ovo-badge ovo-badge-warn' }, `P95 ${fmtMs(kpi.p95Ms)}`) : null,
                ),
                h('div', { className: 'ovo-kpi-sub' }, `${t('kpi.measured')} ${kpi?.measuredCount ?? 0} · Max ${fmtMs(kpi?.maxMs)}`),
              ),
              h('article', { className: 'ovo-card' },
                h('div', { className: 'ovo-kpi-label' }, t('kpi.context')),
                h('div', { className: 'ovo-kpi-val ovo-mono' }, fmtTokens(kpi?.totalOvTokens ?? 0), h('span', { style: { fontSize: 12, fontWeight: 500 } }, 'tok')),
                h('div', { className: 'ovo-kpi-sub' }, `${t('kpi.contextSub')} ${kpi?.avgContextSharePct != null ? `${kpi.avgContextSharePct}%` : '—'}`),
                h('div', { className: 'ovo-track' }, h('div', { className: 'ovo-track-fill', style: { width: `${Math.min(100, kpi?.avgContextSharePct || 0)}%`, background: '#7C3AED' } })),
              ),
              h('article', { className: 'ovo-card' },
                h('div', { className: 'ovo-kpi-label' }, t('kpi.sessions')),
                h('div', { className: 'ovo-kpi-val ovo-mono' }, fmtNum(kpi?.activeSessionsCount ?? 0)),
                h('div', { className: 'ovo-kpi-sub' }, `${t('kpi.root')} ${kpi?.rootSessionsCount ?? 0} · ${t('kpi.subagent')} ${kpi?.subagentSessionsCount ?? 0}`),
                h('div', { className: 'ovo-kpi-sub' }, `${t('kpi.windowSessions')} ${kpi?.totalSessionsInRange ?? 0}`),
              ),
              h('article', { className: 'ovo-card' },
                h('div', { className: 'ovo-kpi-label' }, t('kpi.serverHealth')),
                h('div', { className: 'ovo-kpi-val' },
                  h('span', { className: `ovo-badge ${obs?.healthy ? 'ovo-badge-ok' : 'ovo-badge-warn'}` }, obs?.healthy ? t('kpi.healthy') : t('kpi.degraded')),
                ),
                h('div', { className: 'ovo-kpi-sub ovo-mono' }, `VikingDB ${fmtNum(obs?.vikingdb?.vectorCount ?? 0)} · Q:${obs?.queue?.pending ?? 0}`),
                h('div', { className: 'ovo-kpi-sub' }, `${t('kpi.localPending')}: ${localPending}`),
              ),
            ),

            // Trend + Latency breakdown
            h('section', { className: 'ovo-split' },
              h('article', { className: 'ovo-card' },
                h('div', { className: 'ovo-card-head' },
                  h('div', null,
                    h('h2', { className: 'ovo-card-title' }, t('ops.trendTitle')),
                    h('div', { className: 'ovo-card-sub' }, t('ops.trendSub')),
                  ),
                  h('div', { style: { display: 'flex', gap: 10, fontSize: 11 } },
                    h('span', null, h('span', { style: { display: 'inline-block', width: 8, height: 8, borderRadius: 2, background: '#2563EB', marginRight: 4 } }), 'Auto-Recall'),
                    h('span', null, h('span', { style: { display: 'inline-block', width: 8, height: 8, borderRadius: 2, background: '#0891B2', marginRight: 4 } }), 'ov CLI / MCP'),
                    h('span', null, h('span', { style: { display: 'inline-block', width: 8, height: 8, borderRadius: 2, background: '#F59E0B', marginRight: 4 } }), 'P95 ms'),
                  ),
                ),
                h(TrendChart, { trend: opsData?.trend || [] }),
              ),
              h('article', { className: 'ovo-card' },
                h('div', { className: 'ovo-card-head' },
                  h('div', null,
                    h('h2', { className: 'ovo-card-title' }, t('ops.latencyTitle')),
                    h('div', { className: 'ovo-card-sub' }, t('ops.latencySub')),
                  ),
                  h('span', { className: 'ovo-badge ovo-mono' }, 'ms'),
                ),
                (opsData?.opBreakdown || []).map((row) => {
                  const p50Pct = Math.min(100, (row.p50Ms / maxOpMs) * 100);
                  const p95Pct = Math.min(100, (row.p95Ms / maxOpMs) * 100);
                  const maxPct = Math.min(100, (row.maxMs / maxOpMs) * 100);
                  return h('div', { key: row.key, style: { display: 'grid', gridTemplateColumns: '155px 1fr 105px', alignItems: 'center', gap: 8, padding: '6px 0', borderTop: '1px solid var(--dsw-alias-border-l1, #f0f2f5)' } },
                    h('div', { className: 'ovo-mono', style: { fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, t(`op.${row.key}`) || row.label, h('span', { style: { color: 'var(--dsw-alias-label-secondary, #6b7280)' } }, ` (${row.count})`)),
                    h('div', { style: { position: 'relative', height: 14, background: 'var(--dsw-alias-bg-layer-2, #f3f4f6)', borderRadius: 4 } },
                      row.count > 0 ? h('div', { style: { position: 'absolute', left: 0, top: 5, height: 4, width: `${maxPct}%`, background: '#93C5FD', borderRadius: 3 } }) : null,
                      row.count > 0 ? h('div', { style: { position: 'absolute', left: 0, top: 3, height: 8, width: `${p95Pct}%`, background: 'rgba(37,99,235,.25)', borderRadius: 3 } }) : null,
                      row.count > 0 ? h('div', { style: { position: 'absolute', left: `${p50Pct}%`, top: 3, width: 8, height: 8, borderRadius: '50%', background: '#2563EB', transform: 'translateX(-50%)' } }) : null,
                      row.count > 0 ? h('div', { style: { position: 'absolute', left: `${p95Pct}%`, top: 1, width: 2, height: 12, background: '#F59E0B' } }) : null,
                    ),
                    h('div', { className: 'ovo-mono', style: { fontSize: 11, textAlign: 'right' } }, row.count > 0 ? `${row.p50Ms} / ${row.p95Ms}` : '—'),
                  );
                }),
              ),
            ),

            // Top Sessions + Server Observer
            h('section', { className: 'ovo-split' },
              h('article', { className: 'ovo-card' },
                h('div', { className: 'ovo-card-head' },
                  h('div', null,
                    h('h2', { className: 'ovo-card-title' }, t('ops.topSessions')),
                    h('div', { className: 'ovo-card-sub' }, t('ops.topSessionsSub')),
                  ),
                  h('span', { className: 'ovo-badge ovo-mono' }, `${opsData?.topSessions?.length ?? 0} / ${opsData?.totalActiveSessions ?? 0}`),
                ),
                (opsData?.topSessions?.length)
                  ? h('table', { className: 'ovo-table' },
                    h('thead', null,
                      h('tr', null,
                        h('th', { style: { width: '36%' } }, t('col.session')),
                        h('th', { style: { width: '20%' } }, 'Recall / CLI'),
                        h('th', { style: { width: '14%' } }, t('col.avgLatency')),
                        h('th', { style: { width: '16%' } }, t('col.contextShare')),
                        h('th', { style: { width: '14%' } }, t('col.status')),
                      ),
                    ),
                    h('tbody', null,
                      opsData.topSessions.map((s) => h('tr', {
                        key: s.id,
                        onClick: () => {
                          setSelectedSessionId(s.id);
                          setTab('sessions');
                        },
                      },
                      h('td', { title: s.title },
                        h('strong', null, s.title),
                        s.origin === 'subagent' ? h('span', { className: 'ovo-badge ovo-badge-brand', style: { marginLeft: 5, fontSize: 9 } }, 'Sub') : null,
                      ),
                      h('td', { className: 'ovo-mono' }, `${s.recall} / ${s.cli + s.mcp}`),
                      h('td', { className: 'ovo-mono' }, fmtMs(s.avgLatencyMs)),
                      h('td', { className: 'ovo-mono' }, s.contextSharePct != null ? `${s.contextSharePct}%` : fmtTokens(s.ovTokens)),
                      h('td', null, h('span', { className: `ovo-badge ${s.errors ? 'ovo-badge-warn' : 'ovo-badge-ok'}` }, s.errors ? `${s.errors} ${t('status.errSuffix')}` : t('status.ok'))),
                      )),
                    ),
                  )
                  : h('div', { className: 'ovo-empty' }, t('empty.data')),
              ),

              h('article', { className: 'ovo-card' },
                h('div', { className: 'ovo-card-head' },
                  h('div', null,
                    h('h2', { className: 'ovo-card-title' }, t('ops.observerTitle')),
                    h('div', { className: 'ovo-card-sub' }, t('ops.observerSub')),
                  ),
                ),
                h('div', { className: 'ovo-obs-grid' },
                  h('div', { className: 'ovo-obs-box' },
                    h('h4', null, t('obs.queue')),
                    h('div', { className: 'ovo-obs-row' }, h('span', null, 'Pending / Active'), h('strong', { className: 'ovo-mono' }, `${obs?.queue?.pending ?? 0} / ${obs?.queue?.inProgress ?? 0}`)),
                    h('div', { className: 'ovo-obs-row' }, h('span', null, 'Processed'), h('strong', { className: 'ovo-mono' }, fmtNum(obs?.queue?.processed ?? 0))),
                    h('div', { className: 'ovo-obs-row' }, h('span', null, t('obs.errorsTotal')), h('strong', { className: 'ovo-mono', style: { color: (obs?.queue?.errors || 0) > 0 ? 'var(--dsw-alias-state-warn-primary, #d97706)' : undefined } }, fmtNum(obs?.queue?.errors ?? 0))),
                  ),
                  h('div', { className: 'ovo-obs-box' },
                    h('h4', null, t('obs.vikingdb')),
                    h('div', { className: 'ovo-obs-row' }, h('span', null, 'Backend'), h('strong', { className: 'ovo-mono' }, obs?.vikingdb?.backend || '—')),
                    h('div', { className: 'ovo-obs-row' }, h('span', null, 'Dimension'), h('strong', { className: 'ovo-mono' }, obs?.vikingdb?.dimension ? `${obs.vikingdb.dimension}d` : '—')),
                    h('div', { className: 'ovo-obs-row' }, h('span', null, 'Vectors'), h('strong', { className: 'ovo-mono' }, fmtNum(obs?.vikingdb?.vectorCount ?? 0))),
                  ),
                  h('div', { className: 'ovo-obs-box' },
                    h('h4', null, t('obs.retrieval')),
                    h('div', { className: 'ovo-obs-row' }, h('span', null, 'Total Queries'), h('strong', { className: 'ovo-mono' }, fmtNum(obs?.retrieval?.totalQueries ?? 0))),
                    h('div', { className: 'ovo-obs-row' }, h('span', null, 'Avg / Max'), h('strong', { className: 'ovo-mono' }, `${obs?.retrieval?.avgLatencyMs ?? 0} / ${obs?.retrieval?.maxLatencyMs ?? 0} ms`)),
                    h('div', { className: 'ovo-obs-row' }, h('span', null, 'Zero-Result'), h('strong', { className: 'ovo-mono' }, obs?.retrieval?.zeroResultRate || '—')),
                  ),
                  h('div', { className: 'ovo-obs-box' },
                    h('h4', null, t('obs.fsModels')),
                    h('div', { className: 'ovo-obs-row' }, h('span', null, 'FS read / stat'), h('strong', { className: 'ovo-mono' }, `${obs?.filesystem?.readAvgMs ?? 0} / ${obs?.filesystem?.statAvgMs ?? 0} ms`)),
                    h('div', { className: 'ovo-obs-row' }, h('span', null, 'Mount'), h('strong', { className: 'ovo-mono' }, (obs?.filesystem?.mount || '—').slice(0, 18))),
                    h('div', { className: 'ovo-obs-row' }, h('span', null, 'Models'), h('span', { className: `ovo-badge ${obs?.models?.healthy ? 'ovo-badge-ok' : 'ovo-badge-warn'}` }, obs?.models?.healthy ? 'Healthy' : 'Check')),
                  ),
                ),
              ),
            ),
          );
        }

        /* ── Render Tab 2: Resource Insights ────────────────────────────── */
        function renderResourcesTab() {
          const l1 = resData?.l1 || [];
          const l2 = resData?.l2 || [];
          const selectedCluster = l2.find((c) => c.key === selectedClusterKey) || l2[0] || null;
          const memStats = serverData?.memoryStats;
          const catEntries = memStats?.by_category
            ? Object.entries(memStats.by_category).filter(([, v]) => Number(v) > 0).sort((a, b) => b[1] - a[1])
            : [];
          const totalMem = Number(memStats?.total_memories) || 0;
          const hot = memStats?.hotness_distribution || {};
          const stale = memStats?.staleness || {};

          return h('div', { className: 'ovo-body' },
            h('div', { className: 'ovo-banner' },
              h('span', null, t('res.banner')),
              h('div', { className: 'ovo-seg' },
                [
                  ['all', t('res.chAll')],
                  ['recall', t('res.chRecall')],
                  ['cli', t('res.chCli')],
                ].map(([ch, label]) => h('button', {
                  key: ch,
                  type: 'button',
                  className: 'ovo-seg-btn',
                  'data-active': resChannel === ch ? 'true' : 'false',
                  onClick: () => setResChannel(ch),
                }, label)),
              ),
            ),

            // Top row: L1 Donut + Static Memory Inventory
            h('section', { className: 'ovo-split-55' },
              h('article', { className: 'ovo-card' },
                h('div', { className: 'ovo-card-head' },
                  h('div', null,
                    h('h2', { className: 'ovo-card-title' }, 'L1 · ', t('res.l1Title')),
                    h('div', { className: 'ovo-card-sub' }, t('res.l1Sub')),
                  ),
                  h('span', { className: 'ovo-badge' }, `${l1.length} ${t('unit.buckets')}`),
                ),
                l1.length
                  ? h('div', { style: { display: 'grid', gridTemplateColumns: '165px minmax(0, 1fr)', gap: 14, alignItems: 'center' } },
                    h(DonutChart, { items: l1, total: resData?.totalReads || 0, label: t('res.totalReads') }),
                    h('table', { className: 'ovo-table' },
                      h('thead', null, h('tr', null, h('th', { style: { width: '50%' } }, t('col.category')), h('th', { style: { width: '16%' } }, t('col.share')), h('th', { style: { width: '16%' } }, t('col.count')), h('th', { style: { width: '18%' } }, 'Tokens'))),
                      h('tbody', null, l1.map((it, idx) => h('tr', { key: it.key, style: { cursor: 'default' } },
                        h('td', null, h('span', { style: { display: 'inline-block', width: 8, height: 8, borderRadius: '50%', background: CHART_COLORS[idx % CHART_COLORS.length], marginRight: 6 } }), t(`l1.${it.key}`) || it.label),
                        h('td', { className: 'ovo-mono' }, `${it.pct}%`),
                        h('td', { className: 'ovo-mono' }, it.count),
                        h('td', { className: 'ovo-mono' }, `~${fmtTokens(it.tokens)}`),
                      ))),
                    ),
                  )
                  : h('div', { className: 'ovo-empty' }, t('empty.data')),
              ),

              h('article', { className: 'ovo-card' },
                h('div', { className: 'ovo-card-head' },
                  h('div', null,
                    h('h2', { className: 'ovo-card-title' }, t('res.invTitle')),
                    h('div', { className: 'ovo-card-sub ovo-mono' }, '/api/v1/stats/memories'),
                  ),
                  h('span', { className: 'ovo-badge ovo-mono' }, `${fmtNum(totalMem)} ${t('unit.memories')}`),
                ),
                memStats
                  ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 12 } },
                    h('div', null,
                      h('div', { style: { fontSize: 12, fontWeight: 600, marginBottom: 6 } }, t('res.catDist')),
                      h('div', { className: 'ovo-stack-bar' },
                        catEntries.map(([k, v], i) => h('div', {
                          key: k,
                          title: `${k}: ${v}`,
                          style: { width: `${totalMem ? (v / totalMem) * 100 : 0}%`, background: CHART_COLORS[i % CHART_COLORS.length] },
                        })),
                      ),
                      h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 } },
                        catEntries.map(([k, v], i) => h('span', { key: k, className: 'ovo-badge' },
                          h('span', { style: { width: 6, height: 6, borderRadius: '50%', background: CHART_COLORS[i % CHART_COLORS.length] } }),
                          `${k}: ${fmtNum(v)}`,
                        )),
                      ),
                    ),
                    h('div', null,
                      h('div', { style: { fontSize: 12, fontWeight: 600, marginBottom: 6 } }, t('res.hotness')),
                      h('div', { className: 'ovo-stack-bar' },
                        h('div', { style: { width: `${totalMem ? ((hot.hot || 0) / totalMem) * 100 : 0}%`, background: '#F59E0B' } }),
                        h('div', { style: { width: `${totalMem ? ((hot.warm || 0) / totalMem) * 100 : 0}%`, background: '#0D9488' } }),
                        h('div', { style: { width: `${totalMem ? ((hot.cold || 0) / totalMem) * 100 : 0}%`, background: '#94A3B8' } }),
                      ),
                      h('div', { style: { display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' } },
                        h('span', { className: 'ovo-badge' }, `Hot: ${fmtNum(hot.hot || 0)}`),
                        h('span', { className: 'ovo-badge' }, `Warm: ${fmtNum(hot.warm || 0)}`),
                        h('span', { className: 'ovo-badge' }, `Cold: ${fmtNum(hot.cold || 0)}`),
                        h('span', { className: 'ovo-badge ovo-badge-warn' }, `${t('res.stale7d')}: ${fmtNum(stale.not_accessed_7d || 0)}`),
                        h('span', { className: 'ovo-badge' }, `${t('res.stale30d')}: ${fmtNum(stale.not_accessed_30d || 0)}`),
                      ),
                    ),
                  )
                  : h('div', { className: 'ovo-empty' }, serverData && !serverData.online
                    ? `${t('server.offline')}${serverData.statusError ? `: ${serverData.statusError}` : ''}`
                    : t('loading')),
              ),
            ),

            // Bottom row: L2 Cluster Grid + Drill-Down Drawer
            h('section', { className: 'ovo-split' },
              h('article', { className: 'ovo-card' },
                h('div', { className: 'ovo-card-head' },
                  h('div', null,
                    h('h2', { className: 'ovo-card-title' }, 'L2 · ', t('res.l2Title')),
                    h('div', { className: 'ovo-card-sub' }, t('res.l2Sub')),
                  ),
                ),
                l2.length
                  ? h('div', { className: 'ovo-cluster-grid' },
                    l2.slice(0, 12).map((c) => h('button', {
                      key: c.key,
                      type: 'button',
                      className: 'ovo-cluster-card',
                      'data-selected': selectedCluster?.key === c.key ? 'true' : 'false',
                      onClick: () => setSelectedClusterKey(c.key),
                    },
                    h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 } },
                      h('code', { className: 'ovo-mono', style: { fontSize: 11.5, fontWeight: 650, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, c.label),
                      h('span', { className: 'ovo-badge', style: { fontSize: 9.5 } }, c.l1Key),
                    ),
                    h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' } },
                      h('strong', { className: 'ovo-mono', style: { fontSize: 18 } }, c.count, h('span', { style: { fontSize: 11, fontWeight: 400, marginLeft: 3 } }, t('unit.calls'))),
                      h('span', { className: 'ovo-mono', style: { fontSize: 11, color: 'var(--dsw-alias-label-secondary, #6b7280)' } }, `${c.sessionCount} ${t('unit.sessions')}${c.avgScore != null ? ` · avg ${c.avgScore}` : ''}`),
                    ),
                    h('div', { className: 'ovo-stack-bar', style: { height: 5 } },
                      h('div', { style: { width: `${c.recallPct}%`, background: '#2563EB' } }),
                      h('div', { style: { width: `${100 - c.recallPct}%`, background: '#0891B2' } }),
                    ),
                    )),
                  )
                  : h('div', { className: 'ovo-empty' }, t('empty.data')),
              ),

              h('article', { className: 'ovo-card' },
                h('div', { className: 'ovo-card-head' },
                  h('div', null,
                    h('h2', { className: 'ovo-card-title' }, t('res.drawerTitle'), selectedCluster ? ` · ${selectedCluster.label}` : ''),
                    h('div', { className: 'ovo-card-sub' }, t('res.drawerSub')),
                  ),
                ),
                selectedCluster
                  ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 10 } },
                    h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 } },
                      h('div', { className: 'ovo-obs-box' }, h('div', { className: 'ovo-kpi-sub' }, t('res.totalReads')), h('strong', { className: 'ovo-mono', style: { fontSize: 18 } }, selectedCluster.count)),
                      h('div', { className: 'ovo-obs-box' }, h('div', { className: 'ovo-kpi-sub' }, t('res.estContext')), h('strong', { className: 'ovo-mono', style: { fontSize: 18 } }, fmtTokens(selectedCluster.tokens))),
                      h('div', { className: 'ovo-obs-box' }, h('div', { className: 'ovo-kpi-sub' }, t('res.recallShare')), h('strong', { className: 'ovo-mono', style: { fontSize: 18 } }, `${selectedCluster.recallPct}%`)),
                    ),
                    h('table', { className: 'ovo-table' },
                      h('thead', null, h('tr', null, h('th', { style: { width: '54%' } }, t('col.topUri')), h('th', { style: { width: '14%' } }, t('col.hits')), h('th', { style: { width: '12%' } }, t('col.avgScore')), h('th', { style: { width: '20%' } }, ''))),
                      h('tbody', null,
                        selectedCluster.topUris.map((u) => h('tr', { key: u.uri, onClick: () => openUriInVfs(u.uri) },
                          h('td', { className: 'ovo-mono', title: u.uri, style: { fontSize: 11 } }, u.name),
                          h('td', { className: 'ovo-mono' }, u.count),
                          h('td', { className: 'ovo-mono' }, u.avgScore ?? '—'),
                          h('td', { style: { textAlign: 'right' } }, h('button', { type: 'button', className: 'ovo-link-btn', onClick: (e) => { e.stopPropagation(); openUriInVfs(u.uri); } }, t('res.viewInVfs'))),
                        )),
                      ),
                    ),
                  )
                  : h('div', { className: 'ovo-empty' }, t('res.drawerHint')),
              ),
            ),
          );
        }

        /* ── Render Tab 3: Read-Only VFS Explorer ───────────────────────── */
        function renderTreeNodes(parentUri, depth = 0) {
          const state = vfsNodes[parentUri];
          if (!state) return null;
          if (state.loading) {
            return h('div', { style: { paddingLeft: 18 + depth * 14, fontSize: 11, color: 'var(--dsw-alias-label-secondary, #6b7280)' } }, t('loading'));
          }
          if (state.error) {
            return h('div', { style: { paddingLeft: 18 + depth * 14, fontSize: 11, color: 'var(--dsw-alias-state-error-primary, #ef4444)', display: 'flex', alignItems: 'center', gap: 6 } },
              h('span', null, state.error),
              h('button', { type: 'button', className: 'ovo-link-btn', onClick: () => loadDir(parentUri, true) }, t('res.retry')),
            );
          }
          const q = vfsFilter.trim().toLowerCase();
          const list = (state.entries || []).filter((e) => !q || e.name.toLowerCase().includes(q) || e.isDir);
          return list.map((entry) => {
            const isOpen = Boolean(vfsOpen[entry.uri]);
            return h('div', { key: entry.uri },
              h('button', {
                type: 'button',
                className: 'ovo-tree-row',
                style: { paddingLeft: 8 + depth * 14 },
                'data-selected': vfsSelectedUri === entry.uri ? 'true' : 'false',
                onClick: () => {
                  if (entry.isDir) {
                    const nextOpen = !isOpen;
                    setVfsOpen((prev) => ({ ...prev, [entry.uri]: nextOpen }));
                    if (nextOpen && (!vfsNodes[entry.uri] || vfsNodes[entry.uri].error)) loadDir(entry.uri, Boolean(vfsNodes[entry.uri]?.error));
                  } else {
                    setVfsSelectedUri(entry.uri);
                  }
                },
              },
              h('span', { className: 'ovo-mono', style: { width: 12, textAlign: 'center', opacity: 0.7 } }, entry.isDir ? (isOpen ? '▾' : '▸') : '·'),
              h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }, className: 'ovo-mono', title: entry.uri }, entry.isDir ? `${entry.name}/` : entry.name),
              entry.reads7d > 0 ? h('span', { className: 'ovo-badge ovo-badge-warn', style: { fontSize: 9.5, padding: '1px 5px' } }, `7d:${entry.reads7d}`) : null,
              ),
              entry.isDir && isOpen ? renderTreeNodes(entry.uri, depth + 1) : null,
            );
          });
        }

        function renderVfsTab() {
          const crumbs = vfsSelectedUri ? ['viking://', ...vfsSelectedUri.slice('viking://'.length).split('/').filter(Boolean)] : [];
          return h('div', { className: 'ovo-body-flush' },
            // Search + pinned roots bar
            h('div', { className: 'ovo-vfs-top' },
              h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
                h('input', {
                  type: 'search',
                  className: 'ovo-input',
                  style: { flex: 1, minWidth: 260, maxWidth: 520 },
                  value: vfsQuery,
                  placeholder: t('vfs.searchPlaceholder'),
                  onChange: (e) => setVfsQuery(e.target.value),
                  onKeyDown: (e) => { if (e.key === 'Enter') runVfsSearch(); },
                }),
                h('div', { className: 'ovo-seg' },
                  h('button', { type: 'button', className: 'ovo-seg-btn', 'data-active': vfsSearchMode === 'find' ? 'true' : 'false', onClick: () => setVfsSearchMode('find') }, t('vfs.modeFind')),
                  h('button', { type: 'button', className: 'ovo-seg-btn', 'data-active': vfsSearchMode === 'glob' ? 'true' : 'false', onClick: () => setVfsSearchMode('glob') }, t('vfs.modeGlob')),
                ),
                h('button', { type: 'button', className: 'ovo-btn', onClick: runVfsSearch }, vfsSearching ? t('loading') : t('vfs.searchBtn')),
                vfsSearchRes ? h('button', { type: 'button', className: 'ovo-link-btn', onClick: () => { setVfsSearchRes(null); setVfsQuery(''); } }, t('vfs.clearSearch')) : null,
                h('span', { className: 'ovo-badge', style: { marginLeft: 'auto' } }, h(IconLock), t('vfs.roNotice')),
              ),
              h('div', { style: { display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' } },
                pinnedRoots.map((rt) => h('button', {
                  key: rt.key,
                  type: 'button',
                  className: 'ovo-btn',
                  style: {
                    height: 25,
                    fontSize: 11,
                    borderColor: vfsOpen[rt.uri] ? 'var(--dsw-alias-brand-primary, #2563eb)' : undefined,
                  },
                  onClick: () => {
                    setVfsOpen((prev) => ({ ...prev, [rt.uri]: true }));
                    loadDir(rt.uri);
                  },
                }, rt.label)),
              ),
            ),

            // Search results strip (when active)
            vfsSearchRes
              ? h('div', { style: { maxHeight: 190, overflowY: 'auto', padding: '10px 20px', borderBottom: '1px solid var(--dsw-alias-border-l1, #e5e7eb)', background: 'var(--dsw-alias-bg-layer-2, #f9fafb)' } },
                vfsSearchRes.ok
                  ? (vfsSearchRes.items?.length
                    ? h('div', { style: { display: 'flex', flexDirection: 'column', gap: 4 } },
                      vfsSearchRes.items.map((it) => h('button', {
                        key: it.uri,
                        type: 'button',
                        className: 'ovo-tree-row',
                        onClick: () => setVfsSelectedUri(it.uri),
                      },
                      h('span', { className: 'ovo-badge', style: { fontSize: 10 } }, it.type),
                      h('code', { className: 'ovo-mono', style: { fontSize: 11.5, overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 } }, it.uri),
                      it.score != null ? h('span', { className: 'ovo-badge ovo-badge-brand ovo-mono' }, it.score) : null,
                      )),
                    )
                    : h('div', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary, #6b7280)' } }, t('vfs.noMatches')))
                  : h('div', { style: { fontSize: 12, color: 'var(--dsw-alias-state-error-primary, #ef4444)' } }, vfsSearchRes.error),
              )
              : null,

            // Split Tree + Read-Only Preview
            h('div', { className: 'ovo-vfs-main' },
              h('aside', { className: 'ovo-vfs-tree' },
                h('div', { style: { padding: '8px 10px', borderBottom: '1px solid var(--dsw-alias-border-l1, #e5e7eb)' } },
                  h('input', {
                    type: 'search',
                    className: 'ovo-input',
                    style: { width: '100%', height: 28 },
                    value: vfsFilter,
                    placeholder: t('vfs.filterPlaceholder'),
                    onChange: (e) => setVfsFilter(e.target.value),
                  }),
                ),
                h('div', { className: 'ovo-vfs-tree-scroll' },
                  pinnedRoots.map((rt) => {
                    const isOpen = Boolean(vfsOpen[rt.uri]);
                    return h('div', { key: rt.uri, style: { marginBottom: 4 } },
                      h('button', {
                        type: 'button',
                        className: 'ovo-tree-row',
                        style: { fontWeight: 650 },
                        onClick: () => {
                          const next = !isOpen;
                          setVfsOpen((prev) => ({ ...prev, [rt.uri]: next }));
                          if (next && (!vfsNodes[rt.uri] || vfsNodes[rt.uri].error)) loadDir(rt.uri, Boolean(vfsNodes[rt.uri]?.error));
                        },
                      },
                      h('span', { className: 'ovo-mono', style: { width: 12 } }, isOpen ? '▾' : '▸'),
                      h('span', { className: 'ovo-mono', style: { fontSize: 11.5, overflow: 'hidden', textOverflow: 'ellipsis' }, title: rt.uri }, rt.uri),
                      ),
                      isOpen ? renderTreeNodes(rt.uri, 1) : null,
                    );
                  }),
                ),
              ),

              h('section', { className: 'ovo-vfs-reader' },
                vfsSelectedUri
                  ? h(React.Fragment, null,
                    // Breadcrumbs + Strictly Read-Only Actions (Copy URI & Raw Toggle ONLY)
                    h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' } },
                      h('div', { className: 'ovo-mono', style: { fontSize: 11.5, color: 'var(--dsw-alias-label-secondary, #6b7280)', wordBreak: 'break-all' } },
                        crumbs.map((seg, idx) => h('span', { key: idx },
                          idx > 0 ? ' / ' : '',
                          idx === crumbs.length - 1 ? h('strong', { style: { color: 'var(--dsw-alias-label-primary, #111827)' } }, seg) : seg,
                        )),
                      ),
                      h('div', { style: { display: 'flex', gap: 6, flex: 'none' } },
                        h('button', {
                          type: 'button',
                          className: 'ovo-btn',
                          onClick: () => {
                            navigator.clipboard?.writeText?.(vfsSelectedUri).then(() => showToast(t('vfs.copied'))).catch(() => {});
                          },
                        }, t('vfs.copyUri')),
                        h('button', {
                          type: 'button',
                          className: 'ovo-btn',
                          onClick: () => setVfsRawMode((v) => !v),
                        }, vfsRawMode ? t('vfs.rendered') : t('vfs.raw')),
                      ),
                    ),

                    // L0 / L1 / L2 Tier Switcher
                    h('div', { className: 'ovo-tier-grid', role: 'tablist' },
                      [
                        ['abstract', 'L0', t('vfs.tierAbstract')],
                        ['overview', 'L1', t('vfs.tierOverview')],
                        ['read', 'L2', t('vfs.tierFull')],
                      ].map(([tierKey, badge, label]) => h('button', {
                        key: tierKey,
                        type: 'button',
                        role: 'tab',
                        className: 'ovo-tier-btn',
                        'data-active': vfsTier === tierKey ? 'true' : 'false',
                        onClick: () => setVfsTier(tierKey),
                      },
                      h('span', { className: 'ovo-badge ovo-badge-brand ovo-mono' }, badge),
                      h('span', { style: { fontWeight: 600, fontSize: 12 } }, label),
                      )),
                    ),

                    // Metadata & 7d Read Heat Strip
                    vfsContent
                      ? h('div', { className: 'ovo-card', style: { padding: '10px 14px', gap: 8 } },
                        h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 12 } },
                          h('span', null, `${t('vfs.size')}: `, h('strong', { className: 'ovo-mono' }, vfsContent.stat?.size != null ? fmtBytes(vfsContent.stat.size) : '—')),
                          h('span', null, `${t('vfs.updated')}: `, h('strong', { className: 'ovo-mono' }, fmtDate(vfsContent.stat?.modTime || vfsContent.stat?.mod_time))),
                          h('span', null, `${t('vfs.endpoint')}: `, h('code', { className: 'ovo-mono', style: { fontSize: 11 } }, `${vfsContent.endpoint || ''} · ${vfsContent.latencyMs ?? 0}ms${vfsContent.cached ? ' (cached)' : ''}`)),
                          h('span', { className: 'ovo-badge ovo-badge-warn' }, `${t('vfs.reads7d')}: ${vfsContent.heat?.reads7d ?? 0} (Recall ${vfsContent.heat?.recall7d ?? 0} · CLI ${vfsContent.heat?.cli7d ?? 0})`),
                        ),
                        (vfsContent.tags?.length)
                          ? h('div', { style: { display: 'flex', gap: 6, flexWrap: 'wrap' } },
                            vfsContent.tags.map((tg, i) => h('span', { key: i, className: 'ovo-badge ovo-mono' }, `#${tg}`)),
                          )
                          : null,
                      )
                      : null,

                    // Content Viewer
                    vfsContentLoading
                      ? h('div', { className: 'ovo-empty' }, t('loading'))
                      : (vfsContent && !vfsContent.ok
                        ? h('div', { className: 'ovo-card' }, h('span', { className: 'ovo-badge ovo-badge-err' }, vfsContent.error || t('vfs.loadFailed')))
                        : (vfsRawMode
                          ? h('pre', { className: 'ovo-md ovo-mono', style: { whiteSpace: 'pre-wrap', margin: 0 } }, vfsContent?.content || '')
                          : h(MarkdownView, { text: vfsContent?.content || '', emptyLabel: t('vfs.emptyContent') }))),

                    // Related Same-Cluster Resources (Read-Only Jump)
                    vfsContent?.heat?.related?.length
                      ? h('div', { className: 'ovo-card', style: { padding: '10px 14px' } },
                        h('div', { style: { fontSize: 12, fontWeight: 650 } }, t('vfs.related')),
                        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 } },
                          vfsContent.heat.related.map((rel) => h('button', {
                            key: rel.uri,
                            type: 'button',
                            className: 'ovo-cluster-card',
                            onClick: () => setVfsSelectedUri(rel.uri),
                          },
                          h('code', { className: 'ovo-mono', style: { fontSize: 11, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, title: rel.uri }, rel.name),
                          h('span', { className: 'ovo-kpi-sub' }, `7d: ${rel.count} ${t('unit.calls')}`),
                          )),
                        ),
                      )
                      : null,
                  )
                  : h('div', { className: 'ovo-empty' }, t('vfs.selectPrompt')),
              ),
            ),
          );
        }

        /* ── Render Tab 4: Sessions & Diagnostics ───────────────────────── */
        function renderSessionsTab() {
          const allSes = sessionsData?.sessions || [];
          const q = sessionSearch.trim().toLowerCase();
          const filtered = allSes.filter((s) => {
            if (sessionFilter === 'root' && s.origin === 'subagent') return false;
            if (sessionFilter === 'subagent' && s.origin !== 'subagent') return false;
            if (sessionFilter === 'error' && !s.errors) return false;
            if (q && !s.title.toLowerCase().includes(q) && !s.id.toLowerCase().includes(q)) return false;
            return true;
          });
          const tasks = serverData?.tasks || [];
          const conn = serverData?.connection || {};
          const local = sessionsData?.local || {};

          return h('div', { className: 'ovo-body' },
            // Top Split: Sessions Table + Timeline Drawer
            h('section', { className: 'ovo-split' },
              h('article', { className: 'ovo-card' },
                h('div', { className: 'ovo-card-head' },
                  h('h2', { className: 'ovo-card-title' }, t('ses.tableTitle')),
                  h('span', { className: 'ovo-badge ovo-mono' }, `${filtered.length} / ${allSes.length}`),
                ),
                h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' } },
                  h('input', {
                    type: 'search',
                    className: 'ovo-input',
                    style: { flex: 1, minWidth: 180 },
                    value: sessionSearch,
                    placeholder: t('ses.searchPlaceholder'),
                    onChange: (e) => setSessionSearch(e.target.value),
                  }),
                  h('div', { className: 'ovo-seg' },
                    [
                      ['all', `${t('ses.all')} ${allSes.length}`],
                      ['root', t('ses.rootOnly')],
                      ['subagent', t('ses.subOnly')],
                      ['error', t('ses.errOnly')],
                    ].map(([k, lbl]) => h('button', {
                      key: k,
                      type: 'button',
                      className: 'ovo-seg-btn',
                      'data-active': sessionFilter === k ? 'true' : 'false',
                      onClick: () => setSessionFilter(k),
                    }, lbl)),
                  ),
                ),
                filtered.length
                  ? h('div', { style: { maxHeight: 380, overflowY: 'auto' } },
                    h('table', { className: 'ovo-table' },
                      h('thead', null, h('tr', null,
                        h('th', { style: { width: '30%' } }, t('col.session')),
                        h('th', { style: { width: '16%' } }, 'Recall / CLI'),
                        h('th', { style: { width: '12%' } }, t('col.avgLatency')),
                        h('th', { style: { width: '12%' } }, t('col.context')),
                        h('th', { style: { width: '20%', overflow: 'visible' } },
                          h('span', { className: 'ovo-tip-wrap', title: t('ses.captureCommitTip') },
                            'Capture → Commit',
                            h('span', { className: 'ovo-tip-icon', tabIndex: 0, 'aria-label': t('ses.captureCommitTip') }, '?'),
                            h('span', { className: 'ovo-tip-bubble', role: 'tooltip' }, t('ses.captureCommitTip')),
                          ),
                        ),
                        h('th', { style: { width: '10%' } }, t('col.status')),
                      )),
                      h('tbody', null,
                        filtered.slice(0, 40).map((s) => {
                          const cap = s.hookState?.capturedSinceCommit ?? 0;
                          const thr = s.hookState?.commitThreshold ?? 100000;
                          const pct = Math.min(100, Math.round((cap / Math.max(1, thr)) * 100));
                          return h('tr', {
                            key: s.id,
                            'data-selected': selectedSessionId === s.id ? 'true' : 'false',
                            onClick: () => setSelectedSessionId(s.id),
                          },
                          h('td', { title: `${s.title} (${s.id})` },
                            h('div', { style: { fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' } }, s.title),
                            h('div', { className: 'ovo-mono', style: { fontSize: 10, color: 'var(--dsw-alias-label-secondary, #6b7280)' } }, s.id.slice(0, 12)),
                          ),
                          h('td', { className: 'ovo-mono' }, `R:${s.recall} · C:${s.cli + s.mcp}`),
                          h('td', { className: 'ovo-mono' }, fmtMs(s.avgLatencyMs)),
                          h('td', { className: 'ovo-mono' }, s.contextSharePct != null ? `${s.contextSharePct}%` : fmtTokens(s.ovTokens)),
                          h('td', null,
                            s.hookState
                              ? h('div', null,
                                h('div', { className: 'ovo-mono', style: { fontSize: 10, marginBottom: 3 } }, `${fmtTokens(cap)} / ${fmtTokens(thr)}`),
                                h('div', { className: 'ovo-track', style: { height: 4 } }, h('div', { className: 'ovo-track-fill', style: { width: `${pct}%`, background: pct > 80 ? '#F59E0B' : '#2563EB' } })),
                              )
                              : h('span', { style: { fontSize: 11, color: 'var(--dsw-alias-label-secondary, #6b7280)' } }, '—'),
                          ),
                          h('td', null, h('span', { className: `ovo-badge ${s.errors ? 'ovo-badge-warn' : (s.origin === 'subagent' ? 'ovo-badge-brand' : 'ovo-badge-ok')}` }, s.errors ? `${s.errors} ${t('status.errSuffix')}` : (s.origin === 'subagent' ? 'Sub' : t('status.ok')))),
                          );
                        }),
                      ),
                    ),
                  )
                  : h('div', { className: 'ovo-empty' }, t('empty.data')),
              ),

              // Right Timeline Drawer
              h('article', { className: 'ovo-card' },
                h('div', { className: 'ovo-card-head' },
                  h('div', null,
                    h('h2', { className: 'ovo-card-title' }, t('ses.timelineTitle')),
                    h('div', { className: 'ovo-card-sub' }, timelineData?.title || '—'),
                  ),
                  selectedSessionId
                    ? h('button', { type: 'button', className: 'ovo-link-btn', onClick: () => openDshSession(selectedSessionId) }, t('ses.openSession'))
                    : null,
                ),
                timelineData?.hookState
                  ? h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
                    h('span', { className: 'ovo-badge ovo-mono' }, `Profile: ${timelineData.hookState.profileHash || '—'}${timelineData.hookState.profileStale ? ' (Stale)' : ''}`),
                    h('span', { className: 'ovo-badge' }, `HistoryPtr: ${timelineData.hookState.historyPointerSent ? t('ses.historyInjected') : t('ses.historyNotInjected')}`),
                  )
                  : null,
                timelineData?.timeline?.length
                  ? h('div', { style: { maxHeight: 370, overflowY: 'auto', paddingRight: 4 } },
                    h('ol', { className: 'ovo-timeline' },
                      timelineData.timeline.map((ev, i) => {
                        const dotColor = ev.op === 'session_start' ? '#2563EB' : (ev.channel === 'recall' ? '#7C3AED' : '#0891B2');
                        return h('li', { key: `${ev.seq}-${i}`, className: 'ovo-tl-item' },
                          h('span', { className: 'ovo-tl-dot', style: { background: dotColor } }),
                          h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 } },
                            h('strong', { style: { fontSize: 12 } }, `${fmtTime(ev.ts)} · ${ev.op === 'session_start' ? 'Session Start' : (ev.channel === 'recall' ? 'Auto-Recall' : `${ev.channel.toUpperCase()} ${ev.op}`)}`),
                            h('span', { className: `ovo-badge ovo-mono ${ev.ok ? 'ovo-badge-brand' : 'ovo-badge-err'}` },
                              `${ev.durationMs ? `${fmtMs(ev.durationMs)} · ` : ''}+${fmtTokens(ev.tokens)} tok`,
                            ),
                          ),
                          ev.commandPreview
                            ? h('code', { className: 'ovo-mono', style: { display: 'block', fontSize: 10.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', marginBottom: 4 } }, ev.commandPreview)
                            : null,
                          ev.clusters?.length
                            ? h('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 5 } },
                              ev.clusters.map((c) => h('span', { key: c.label, className: 'ovo-badge ovo-mono', style: { fontSize: 10 } }, `${c.label} ×${c.count}`)),
                              ev.topScore != null ? h('span', { className: 'ovo-badge ovo-mono', style: { fontSize: 10 } }, `top ${ev.topScore}`) : null,
                            )
                            : null,
                        );
                      }),
                    ),
                  )
                  : h('div', { className: 'ovo-empty' }, t('ses.selectTimeline')),
              ),
            ),

            // Bottom Split: Server Async Tasks + Local Hook & Pending Diagnostics
            h('section', { className: 'ovo-split' },
              h('article', { className: 'ovo-card' },
                h('div', { className: 'ovo-card-head' },
                  h('div', null,
                    h('h2', { className: 'ovo-card-title' }, t('ses.tasksTitle')),
                    h('div', { className: 'ovo-card-sub ovo-mono' }, '/api/v1/tasks'),
                  ),
                ),
                tasks.length
                  ? h('table', { className: 'ovo-table' },
                    h('thead', null, h('tr', null,
                      h('th', { style: { width: '16%' } }, 'Task ID'),
                      h('th', { style: { width: '20%' } }, t('col.taskType')),
                      h('th', { style: { width: '36%' } }, t('col.targetResource')),
                      h('th', { style: { width: '14%' } }, t('col.duration')),
                      h('th', { style: { width: '14%' } }, t('col.status')),
                    )),
                    h('tbody', null,
                      tasks.slice(0, 8).map((tk) => h('tr', { key: tk.task_id, style: { cursor: 'default' } },
                        h('td', { className: 'ovo-mono' }, String(tk.task_id || '').slice(0, 8)),
                        h('td', { className: 'ovo-mono' }, tk.task_type || '—'),
                        h('td', { className: 'ovo-mono', title: tk.resource_id || '' }, String(tk.resource_id || '—').replace(/^viking:\/\//, '')),
                        h('td', { className: 'ovo-mono' }, tk.processing_seconds != null ? `${Number(tk.processing_seconds).toFixed(2)}s` : '—'),
                        h('td', null, h('span', { className: `ovo-badge ${tk.status === 'completed' ? 'ovo-badge-ok' : (tk.status === 'failed' ? 'ovo-badge-err' : 'ovo-badge-brand')}` }, tk.status || '—')),
                      )),
                    ),
                  )
                  : h('div', { className: 'ovo-empty' }, t('ses.noTasks')),
              ),

              h('article', { className: 'ovo-card' },
                h('div', { className: 'ovo-card-head' }, h('h2', { className: 'ovo-card-title' }, t('ses.diagTitle'))),
                h('div', { className: 'ovo-obs-box' },
                  h('div', { className: 'ovo-obs-row' }, h('span', null, t('diag.conf')), h('span', { className: `ovo-badge ${conn.confExists && conn.hasApiKey ? 'ovo-badge-ok' : 'ovo-badge-err'}` }, conn.confExists ? t('diag.loaded') : t('diag.missing'))),
                  h('div', { className: 'ovo-obs-row' }, h('span', null, t('diag.channel')), h('strong', { className: 'ovo-mono' }, conn.mcpEnabled ? t('diag.channelMcp') : t('diag.channelCli'))),
                  h('div', { className: 'ovo-obs-row' }, h('span', null, t('diag.hookFiles')), h('strong', { className: 'ovo-mono' }, fmtNum(local.hookStateCount ?? 0))),
                  h('div', { className: 'ovo-obs-row' }, h('span', null, t('diag.pendingQueue')), h('span', { className: `ovo-badge ${(local.pendingCount || 0) === 0 ? 'ovo-badge-ok' : 'ovo-badge-warn'}` }, `${local.pendingCount ?? 0} ${t('diag.pendingUnit')}`)),
                  h('div', { className: 'ovo-obs-row' }, h('span', null, t('diag.debugLog')), h('span', { className: `ovo-badge ${conn.debugEnabled ? 'ovo-badge-ok' : ''}` }, conn.debugEnabled ? t('diag.enabled') : t('diag.optionalOff'))),
                ),
              ),
            ),
          );
        }

        return h(ErrorBoundary, null,
          h('div', { className: 'ovo-root' },
            header,
            progressBar,
            apiError
              ? h('div', { style: { padding: '8px 20px', fontSize: 12, color: 'var(--dsw-alias-state-error-primary, #ef4444)', borderBottom: '1px solid var(--dsw-alias-border-l1, #e5e7eb)', background: 'color-mix(in srgb, var(--dsw-alias-state-error-primary, #ef4444) 8%, transparent)' } }, `API Error: ${apiError}`)
              : null,
            tab === 'ops' ? renderOpsTab()
              : tab === 'resources' ? renderResourcesTab()
                : tab === 'vfs' ? renderVfsTab()
                  : renderSessionsTab(),
            toast ? h('div', { className: 'ovo-toast', role: 'status' }, toast) : null,
          ),
        );
      };
    }

    /* ── Cordis Client Plugin Export ──────────────────────────────────────── */
    return {
      inject: ['slots'],
      apply(ctx) {
        // Register locale dictionaries
        const localeSvc = ctx.get('locale');
        const disposeLocale = localeSvc?.register
          ? (() => {
            const d1 = localeSvc.register(LOCALE_NS, 'zh', DICTS.zh);
            const d2 = localeSvc.register(LOCALE_NS, 'en', DICTS.en);
            return () => {
              try { d1?.(); } catch {}
              try { d2?.(); } catch {}
            };
          })()
          : () => {};

        const getLabel = () => {
          const lang = ctx.get('locale')?.getLocale?.()?.active?.startsWith('en') ? 'en' : 'zh';
          return DICTS[lang]['nav.label'];
        };

        // Scoped style insertion with guaranteed teardown
        ctx.effect(() => {
          let el = document.getElementById(STYLE_ID);
          if (!el) {
            el = document.createElement('style');
            el.id = STYLE_ID;
            document.head.appendChild(el);
          }
          el.textContent = CSS;
          return () => {
            el?.remove();
            disposeLocale();
          };
        });

        const ObservatoryPage = createObservatoryPage(ctx);

        // Register sidebar entry + main workbench panel via host slots
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: PANEL_ORDER,
          label: getLabel,
        }, PanelIcon));

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
        }, ObservatoryPage));
      },
    };
  },
});
