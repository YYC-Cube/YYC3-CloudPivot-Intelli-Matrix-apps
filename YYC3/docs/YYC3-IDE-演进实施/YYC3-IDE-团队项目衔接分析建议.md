# YYC³ IDE 演进实施文档 · 深度审查报告

## 一、文档事实性纠错（现状对标表 ≠ 代码实况）

文档 §2.1 能力对标矩阵有 **3 处与代码不符**，会直接误导 E2/E4 的任务拆解：

| # | 文档声明 | 代码实况 | 影响 |
|---|---------|---------|------|
| F1 | “编辑器：**Monaco**（语法高亮/多 Tab）” | 实际是 **CodeMirror**（[@uiw/react-codemirror](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/src/app/components/CodeEditor.tsx#L14-L21)），package.json 无任何 monaco 依赖 | E4 若按“Monaco 升级”规划会做无用功；文档应改为 CodeMirror 基线 |
| F2 | “实时预览：**Sandpack**（PreviewEngine）” | **Sandpack 根本不存在**——全 src 仅 [AIAssistant.tsx:110](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/src/app/modules/shared/AIAssistant.tsx#L110) 的一条命令描述字符串提到它；[CodePreviewPanel.tsx](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/src/app/modules/dev/ide/CodePreviewPanel.tsx) 只是 CodeMirror 编辑视图，**无任何执行/预览能力** | E4 验收“沙箱预览冷启动 <3s”目前是**从零建**而非“升级”，工作量被严重低估 |
| F3 | “终端桥：Electron `SHELL_EXECUTE` IPC 已存在” | 半真：[ipc-handlers.ts:383-403](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/electron/ipc-handlers.ts#L383-L403) 确有白名单+危险参数过滤的 `execFile`，但 ① preload 暴露为 `yyc3.shell.execute`（[preload.ts:158](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/electron/preload.ts#L158)），**渲染层零调用**（grep 无 `window.yyc3` 使用）；② 它是**一次性 execFile，非会话级 PTY** | E2-P4 不是“接线”而是“新建通道+双端协议”，且需先解决“已有真实通道未被使用”的断链问题 |

另有一处**低估**：文档称 Git “无 Agent 级 commit/PR 流”（🟡），实况更差——[GitService.ts](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/src/app/lib/GitService.ts) 桌面分支依赖 `window.electronAPI.git`，**preload 中不存在该命名空间**，故 web 模式全量走 mock（[L163-L216](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/src/app/lib/GitService.ts#L163-L216) 硬编码 5 个变更文件、[L293](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/src/app/lib/GitService.ts#L293) mock commits、[L415](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/src/app/lib/GitService.ts#L415) mock branches、[L627](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/src/app/lib/GitService.ts#L627) push/pull 用 `setTimeout` 模拟）。Git 应判 🔴。

## 二、Mock 项全量盘点（“拒绝 Mock”验收必须逐项打掉）

| # | Mock 项 | 位置 | 现状 | E 阶段归口 |
|---|--------|------|------|-----------|
| M1 | CLI 命令注册表：`cpim status/node/model` 返回硬编码 ASCII 看板与假节点列表 | [useTerminal.ts:41-55](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/src/app/modules/dev/hooks/useTerminal.ts#L41) 起整个 COMMANDS 处理器 | 纯 Mock（仅 `env`/`goto`/`kb` 三组是真实现） | E2-P4 |
| M2 | Text-to-CLI 关键词匹配（非 LLM） | [useTerminal.ts](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/src/app/modules/dev/hooks/useTerminal.ts) `aiTextToCli` | 规则 Mock | E2（PlanService 接管） |
| M3 | xterm 终端后端：`MockTerminalBackend` 为默认后端，回显 `"$ "` 假提示符 | [XtermIntegration.ts:118-176](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/src/app/modules/dev/ide/XtermIntegration.ts#L118-L176)、[L254-258](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/src/app/modules/dev/ide/XtermIntegration.ts#L254-L258) | WebSocket 后端存在但无真实 PTY 服务端 | E2-P4 |
| M4 | Git 全套 mock（status/commits/branches/push/pull） | GitService.ts（见 F3） | Web 模式全假 | E2（Agent 级 Git 前置：先真后智） |
| M5 | AI 对话**静默回退**：provider 失败或缺失时走 `generateEnhancedResponse` 假响应 + 600-1400ms 假打字延迟 | [AIChatPanel.tsx:137-167](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/src/app/modules/dev/ide/AIChatPanel.tsx#L137-L167) | **最危险的一项**：真实 SDK 失败被吞掉，用户无法区分真假 AI | E1（记忆注入时一并修） |
| M6 | 知识库上下文死代码：`_kbContext` 计算后丢弃，从未注入 prompt | [AIChatPanel.tsx:131-132](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/src/app/modules/dev/ide/AIChatPanel.tsx#L131-L132) | 死代码（下划线前缀） | E1-P3（prompt 注入链路正好覆盖） |
| M7 | 初始聊天记录 `MOCK_CHAT_HISTORY` + 文件树 `MOCK_FILE_TREE` | [AIChatPanel.tsx:104](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/src/app/modules/dev/ide/AIChatPanel.tsx#L104)、[FileExplorer.tsx:22](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/src/app/modules/dev/ide/FileExplorer.tsx#L22) 引 [ide-mock-data.ts](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/src/app/modules/dev/ide/ide-mock-data.ts) | 展示型假数据 | E2-P1（接入真实工作区） |
| M8 | 集群管理器全链路模拟：SSH 连接/命令执行/文件传输/健康检查/速度 | [yyc3-cluster-manager.ts:709,748,786,804,1034,1217,1263](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/src/app/lib/yyc3-cluster-manager.ts#L709) | 代码自注释“模拟方法（实际实现时替换为真实SSH/网络操作）” | **不在 E1-E4 范围**——建议文档显式声明“豁免清单”，否则四阶段验收无法闭环 |

**补充风险**：文档称“回收基线 AgentOrchestrator/MultiAgentPanel/RAGChat/LLMService 四件”，已确认 yyc3-dev src 内零匹配。回收动作依赖源项目归档窗口，**E2-P1 应加验收：四文件入仓 + 单测通过后才算 P1 完成**（现在只写了“回移”，无验收钩子）。

## 三、任务拆解粒度审查

### E1（粒度合格，缺 2 项）
- ✅ P1-P5 边界清晰，验收可测（重启生效/热生效/可删除/grep 无外发）。
- 🔴 **缺任务：M5/M6 修复**。记忆注入链路（P3）与 `generateEnhancedResponse` 静默回退是同一注入点，不先修会导致“记忆注入了但失败时仍回假响应”，E1 验收“告知偏好重启生效”可能被假响应**假通过**。→ 增补 **P0：摘除静默回退**（provider 失败必须显式报错，禁止 fallback 假内容；假打字延迟一并移除）。
- 🔴 **缺任务：导出/导入**。记忆属用户资产，文档未定义可迁移性（见 §四：两个 HUB 均有 JSON 导出导入先例）。

### E2（粒度最粗，需拆 2 项、补 3 项）
- 🔴 **P4 “Electron PTY 桥”过粗**，实为三件事：① 新增 IPC 通道（node-pty 依赖引入 + electron-builder 重构建配置）② 会话生命周期协议（create/write/resize/exit 事件）③ 白名单策略从“命令级”升级到“会话级”。node-pty 是原生模块，**建议单列 spike 卡（P4a）**，风险前置。
- 🔴 **P4 缺渲染层接线任务**：`SHELL_EXECUTE` 已存在但渲染层零调用——文档没有解释为什么真实通道闲置。**必须先做“断链审计”**（为何 `yyc3.shell.execute` 无人用），否则 E2 会再建一条无人用的通道。
- 🔴 **M1/M2 未被任何 P 覆盖**：`cpim` 假命令注册表是 CLITerminal 页的展示主体，E2 自治闭环跑真终端后，Mock 注册表与真 PTY 并存会造成双终端语义分裂。→ 增补 **P8：Mock 命令注册表下线**（`cpim` 系列迁移为 MCP tool 或删除）。
- 🟡 验收“构建错误自愈”依赖 `pnpm build` 可在 PTY 中运行——但 vite/tsc 均超 `execFile` 10s 超时，**验收前置条件未写明超时策略**。
- 🟡 “diff 可见可回滚”缺快照存储格式定义（复用 ide 快照体系是提法，无 schema）。

### E3（粒度可，1 处越权）
- 🟡 “内置 database Server（复用 DB_*）”与 [database-handlers.ts](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/apps/yyc3-dev/electron/database-handlers.ts) 现状匹配 ✅；但 **filesystem Server 复用 FILE_\* 时需注意 preload 的 fileSystem 通道是“对话框驱动”**（showOpenDialog 系），MCP 需要的是**路径驱动**读写——两者协议不同，验收“列目录/读写文件”需要新 handler，不是纯复用。建议 P 任务里点名。

### E4（顺序问题）
- 🔴 E4 验收含 `yyc-ide agent "修复 lint 错误"` 无头执行——**依赖 E2 的 PTY 与 SelfHeal**，但文档说 E4“可与 E3 并行”。并行的是 WASM POC，**CLI 不行**（E2 完成前无法启动）。依赖图需改为：`E4-WASM ∥ E3`，`E4-CLI → E2`。
- 🟡 POC 验收“热更新 <3s”应补充**基线测量任务**（先测当前 WebContainer/Nodebox 在本机的原始冷启动，否则 <3s 无对照）。

## 四、结合团队项目的分析（反哺点）

两个 HUB 虽是单文件 HTML，但提供了三条**已被验证的反 Mock 模式**，建议直接吸收进文档：

### 4.1 YYC-CUBE-HUB：脚本生成数据区 → E1/E2 的上下文注入源
- [YYC-CUBE-HUB.html:1434-2251](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC-CUBE-HUB.html#L1434) 用 `/*DATA_START（由 scripts/sync-yyc-cube-hub.js 生成，勿手改）*/ ... /*DATA_END*/` 标记**脚本生成区**——这是“数据真实性由构建管道保证”而非手写 Mock 的成熟范式。
- 其中 **99 个仓库的真实注册表**（org/repo/site/desc/技术栈描述）正是 IDE AI 对话最缺的“仓库级上下文”素材：E1 的 `.yycrules` 加载器可直接把 sync 脚本产物作为 workspace 上下文源；**建议 E1 增补 P6：repo-registry 上下文源**（读取 sync 脚本 JSON 产物注入项目摘要）。
- 该模式同样适用于 IDE 自身：`ide-mock-data.ts`（M7）应改为**生成区**——文件树由 `SHELL_EXECUTE ls` 或 FILE IPC 实时生成，“勿手改”。

### 4.2 DGX-SPARK-HUB-OFFLINE：真实命令知识库 → E2 SelfHeal / E3 的领域语料
- [DGX-SPARK-HUB-OFFLINE.html:1748](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/DGX-SPARK-HUB-OFFLINE.html#L1748) 起的 GUIDES 全部是**可执行的真实运维知识**（docker run 带真实卷挂载、`nvidia-smi --query-gpu` 真实查询、mDNS/SSH 隧道真实配置），且显式集成 MCP 工具定义（[L2717](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/DGX-SPARK-HUB-OFFLINE.html#L2717)）。
- **E2 SelfHeal 修复提示词的 few-shot 语料可直接取自该库**（真实报错→真实修复命令对），比文档现在的空模板更可执行；E3 的内置 MCP Server 市场清单（本地 json）可用其 GUIDE 分类（getting-started/inference/training/…）作为目录骨架。
- 该文件本身就是 E4“本地优先知识分发”的产品形态参照（371KB 单文件离线可用 + 进度 JSON 导入导出）。

### 4.3 共同范式：进度即数据，导入导出即资产
两个 HUB 均实现 `localStorage` 进度追踪 + JSON 导入导出（[YYC-CUBE-HUB.html:2795-2820](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC-CUBE-HUB.html#L2795)、[DGX-HUB:8905-8951](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/DGX-SPARK-HUB-OFFLINE.html#L8905)）。**E1 记忆层应沿用同一资产契约**（导出/导入/重置三件套），文档验收补一条：“✅ 记忆可导出为 JSON 并在另一台设备导入生效”。

### 4.4 端口规范一致性
文档写“yyc3-dev（YYC³ IDE，端口 3223）”，vite 配置亦为 3223——**违反前端 20000-24999 区间规范**（本会话已按 `21-77-1 → 21771` 分配启动）。E 文档与 vite.config.ts 应同步修订，且 E2 的 PTY 白名单/验收命令中涉及端口处（如 dev server 校验）需引用新规范，DGX-HUB 内大量 3000/8080 默认端口的指南命令在纳入 E3 知识库时需做端口映射标注。

## 五、修订建议汇总（按优先级）

| 优先级 | 修订项 | 归属 |
|-------|--------|------|
| P0 | E1 增补 **P0：摘除 AIChatPanel 静默回退**（M5/M6），验收加“断网/错 key 时必须显式报错” | E1 |
| P0 | §2.1 对标表纠正 F1（CodeMirror）/F2（无 Sandpack，E4 为从零建）/Git 判 🔴 | 文档 |
| P1 | E2-P4 拆为 P4a（node-pty spike）+ P4b（IPC 协议）+ P4c（渲染层接线+断链审计）；超时策略写入验收 | E2 |
| P1 | E2 增补 P8：`cpim` Mock 注册表下线；P1 增加四文件回移验收钩子 | E2 |
| P1 | E1 增补 P6（repo-registry 上下文源）+ 记忆导入导出验收 | E1 |
| P2 | M8 集群模拟器列入“Mock 豁免清单”显式声明，不阻塞四阶段验收 | 文档 |
| P2 | 依赖图修正：E4-CLI 依赖 E2，仅 E4-WASM 可与 E3 并行；E4 增加 POC 基线测量任务 | 文档 |
| P2 | 全文端口 3223 → 21771（及家族 3220/3221/3222 → 21863/21421/21301）同步修订 | 文档 |

---

需要我把以上修订直接写入 [YYC3-IDE-演进实施文档.md](file:///Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/docs/YYC3-IDE-演进实施/YYC3-IDE-演进实施文档.md)（产出 v1.1.0 版本，含修订后的对标矩阵、任务卡拆解与 Mock 豁免清单）吗？