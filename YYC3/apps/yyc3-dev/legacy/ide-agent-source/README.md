# ide-agent-source · Agent 四件归档（原样回移）

> **溯源**：`YYC3-CloudPivot Intelli-Matrix/ide/`（拆分基线源项目，待归档）。
> 2026-10-07 由演进排期执行「归档前抢救性回移」——四件在拆分时判定"零引用未迁入"
>（见 `yyc3-dev/SPLIT-REPORT.md` 遗留项与《YYC3-IDE-演进实施文档》§六 同步动作）。

## 归档清单

| 文件 | 原版本 | 价值（对 E2 重建的输入） |
|------|--------|--------------------------|
| `AgentOrchestrator.tsx` | v1.0.0 (2026-03-14) | 可视化节点编排（input/llm/tool/rag/condition/code/output 七类节点）|
| `MultiAgentPanel.tsx` | v1.0.0 (2026-04-02) | **planner/coder/tester/reviewer 四角色** + 六阶段流水线 + 记忆/变更预览视图 |
| `RAGChat.tsx` | v1.0.0 (2026-03-14) | RAG 系统提示词 + 引用溯源 UI 设计（真实 RAG 已在 yyc3-ai-assistant 落地）|
| `LLMService.ts` | v2.0.0 (2026-04-16) | SSE 流式解析 / 连通性测试 / 意图分类（现役四通道底座已继承其设计）|

## 构建排除

本目录**不参与构建**：

- `tsconfig.json` / `tsconfig.base.json` → `exclude: ["legacy"]`
- `vitest.config.ts` → `exclude: ["legacy"]`（vitest 默认排除 node_modules 之外需显式）
- Vite 仅打包被 import 的代码，本目录无任何入边，天然不进产物

## 使用方式

只读参考。E2 Agent 闭环的现役实现位于 `src/app/modules/dev/agent/` 与 `src/app/lib/agent/`，
其"编排者/编码者/评审者三角色 + Plan→MultiFile→Terminal→SelfHeal 四步闭环"继承自本目录设计。

---
YYC³® / YanYuCloudCube® 为 YanYuCloudCube Team 注册商标 · © 2026 · MIT License
