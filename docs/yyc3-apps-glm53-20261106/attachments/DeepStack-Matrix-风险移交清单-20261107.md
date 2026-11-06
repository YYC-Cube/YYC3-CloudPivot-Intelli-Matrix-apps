# YYC³ DeepStack-Matrix · 风险项移交清单（2026-11-07）

> **性质**：apps 仓 sess_f72ee779 会话组在跨仓分析（P0 衔接勘察）中发现的目标仓风险项，**只读产出、未对目标仓做任何修改**；移交 YYC3-DeepStack-Matrix 维护会话处置。
> **目标仓**：`~/YYC-Cube/personal/YYC3-DeepStack-Matrix`（远程 `git@github.com:YYC-Cube/YYC3-DeepStack-Matrix.git`，分析时点 HEAD = eecf734）
> **关联文档**：apps 仓《P0重复盘点与漂移证据报告》§五（路线影响）、03 CONTEXT_LINK（P1 首要裁决）

## 移交项（按风险排序）

| # | 级别 | 风险项 | 证据位置 | 建议处置 |
| ---- | ---- | ---- | ---- | ---- |
| 1 | 🔴 高 | **生产预置口令 123456 落码**：leisure-api auth/staff 模块代码内出现明文预置口令，commit `9513eb1` 明示「管理员生产建号+全局预设口令 123456」。若后端已对内网/公网提供服务，任何可达者可用该账号登录 | `services/leisure-api/src/modules/auth/auth.module.ts` · `services/leisure-api/src/modules/staff/staff.module.ts` | 强制首登改密（force-change-password 标志）或口令环境变量化 + 部署侧轮换；处置后全仓复扫 `123456` 清零 |
| 2 | 🟡 中 | **gates 门禁名单滞后**：`verify-gates.sh` G1 写死十二包（缺 leisure-core，实际十三包）；G2-G4 写死四端（实际六应用——app-mp-artist、app-leisure-web 未入 tsc/build/mock 门禁）；G5 i18n 扫描路径未含两新应用 | `scripts/verify-gates.sh:14,21,32,41` | 名单改 glob 或显式追加；新应用入 gatse 后跑一轮全绿留档 |
| 3 | 🟡 中 | **三版本线并存**：家族线（React 19.2.5/Vite 8.0.9/TS 5.9.3）· leisure 线（19.3/8.3.4）· sandbox-lite 线（Vite 6/TS 5.7.3）；源码型包可缓冲但 peer 版本差有双实例风险面 | 各 app package.json 实测 | 制定版本收敛目标线（对齐家族线或声明 leisure 线为合法分线）；sandbox-lite 的 Vite 6/TS 5.7 优先对齐 |
| 4 | 🟡 中 | **包级测试缺口**：13 包中仅 leisure-core 有 3 个测试文件，其余 12 包 0 测试；质量靠 app 级 vitest 兜底 | `find packages/* -name "*.test.*"` | 按 Packages 指导分层覆盖率门禁（85/80/60）补核心包测试，优先 ui/core/store |
| 5 | ⚪ 低 | **跨域包依赖 3 处**：ops→ide、monitor→ai-family+ops、shell→admin+ide——包级合法但与 apps 仓 monitor 携带 ai-family 副本同根源，收敛期是主要耦合面 | 各包 package.json dependencies | dependency-cruiser 边界规则 + 逐个裁决（专属逻辑下沉或 props 注入） |
| 6 | ⚪ 低 | **dependabot PR 回摆**：PR #4 合并后即 revert（commit `9d9fbe6`）——依赖升级流程缺预检 | git log | 升级前跑 gates:quick；revert 原因入档 |
| 7 | ⚪ 低 | **README 品牌叙事不一致**：仓 slug DeepStack-Matrix vs README 标题「CloudPivot Intelli-Matrix」 | `README.md` 头部 | 二选一定名或加注说明（如「DeepStack = CloudPivot Matrix 的 monorepo 底座实现」） |

## 与 apps 仓的协同注记

1. **双仓同源漂移时钟已启动**：packages/ui 原子与 apps 仓 admin `components/ui` md5 相同（同源抽取实证）——两仓任一侧改动即开始漂移；建议两仓各自登记对方 HEAD 基线，收敛裁决前不做单侧演进；
2. **apps 仓 P1 借鉴范围**：仅读其根配置形态（pnpm-workspace.yaml allowBuilds/overrides/auditConfig）与 gates 脚本模式，**不引入其代码**；
3. **music 试点两条路**（apps 仓内包化 vs 迁入 DeepStack 底座）仍为所有者待裁决项，本清单不预设结论。

## 变更记录

| 版本 | 日期 | 说明 | 作者 |
| ---- | ---- | ---- | ---- |
| v1.0.0 | 2026-11-07 | 初版：7 项移交（1 高 / 3 中 / 3 低）+ 双仓协同注记 | AI Tutor <GLM-5.3>（apps 仓 sess_f72ee779 会话组） |
