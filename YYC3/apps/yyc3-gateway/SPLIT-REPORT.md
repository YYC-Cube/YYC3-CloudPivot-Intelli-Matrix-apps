<!--
@file: SPLIT-REPORT.md
@description: yyc3-gateway 构建（克隆裁剪）验收报告 —— 按《YYC3-应用拆分-提示词核心闭环》7.3 模板
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-07
@updated: 2026-10-07
@status: accepted
@tags: [gateway], [split-report]
@trace_id: YYC3-gateway-splitreport-20261007-001
-->

# YYC³ 应用构建验收报告 — yyc3-gateway

- **构建日期 / 执行者 / 克隆源**：2026-10-07 / 远程三仓工程（H0→P6 全程）/ `yyc3-monitor`（3713 全绿绿灯基线，执行律 3 实况勘察）
- **应用定位**：YYC3-0379-World（FastAPI 全链路 AI 模型网关，生产级 api.0379.world）的**本地控制面**——上游池时钟总览、P0 三件套观测、灰度只读看板、RAG 知识库。
- **身份五件套**：name=`yyc3-gateway` / appId=`com.yyc3.app.gateway` / dev 3227 / 生产 3627 / 存储 `yyc3:gateway:*`（41 处键全量命名空间化）

## 保留/裁剪/新增

| 类别 | 明细 |
|------|------|
| 保留路由 | `/`（时钟）`/models` `/traffic` `/playground` `/embeddings` `/knowledge` `/canary` `/prometheus`（monitor E1 沿用）+ admin 组 `/settings` `/users` `/rbac` `/theme` `/performance` |
| 裁剪 | monitor 域 21 组件 + ops 模块（2 文件）+ 孤儿 hooks（usePatrol/useAlertRules/useAIDiagnostics）+ 监控域测试 26 份 + 音乐大资产 134MB + VinylPhotoPlayer 孤儿测试 |
| 新增 | modules/gateway/ 八正身页 + lib/gateway-api.ts（三级降级链）+ ai-assistant-config.ts + `/api/gw/*` 反代（vite+server.mjs） |

## 三大能力适配

- **登录**：「YYC³ YanYuCloud」主标题 + 「Gateway · 0379-World 控制台」副标题 + 命名空间化 + Ghost 模式保留；
- **AI 浮窗（有脑必备）**：「Gateway 枢机」人设，10 命令 + 5 预设网关域全量替换，配置抽离 `ai-assistant-config.ts`，Mock 词表网关域（状态/路由/配额/灰度/知识/向量/日志），data-testid 全保留，四交互测试绿；
- **系统管理**：9 分区精简 + RBAC 域化（13 路由 × 14 命令，八角色家族矩阵不变量保持，canary:switch/registry:write 归 high 仅超管，数量断言同步 13）。

## 量化指标实测（总纲 §7.2）

| 指标 | 实测 | 判定 |
|------|------|------|
| tsc --noEmit | 0 错误 | ✅ |
| vitest run | **3307 通过 / 0 失败**（174 文件） | ✅ |
| pnpm build | 成功出 dist（chunk>600KB 警告为家族共性，懒加载已分包） | ✅ |
| dev 引导 | 3227 = 200 + 标题「YYC³ Gateway · 0379-World 控制台」 | ✅ |
| 生产引导 | 3627 = 200 + 深路由回退 200 + launchd 常驻（KeepAlive+RunAtLoad） | ✅ |
| 隔离 | 基线/兄弟应用引用 grep = 0（modules/monitor 唯一保留引用=PrometheusPage 合法保留） | ✅ |
| 残留 | CP-IM/cpim/CPIM = 0；CloudPivot Intelli-Matrix = 0；旧端口 3221/3621 = 0；yyc3:monitor = 0 | ✅ |
| 零字节扫描 | deploy 5 文件 = 0（范式 27 铁律） | ✅ |
| 标准件 | README 徽章 9 + 顶图/插图/五端 Logo/社区四件套 4-4 | ✅ |
| 降级链 | gateway-api 三级降级测试 5/5 绿；生产 `/api/gw/*` 冒烟 200 | ✅ |

## 三级降级链验证

| 层 | 触发 | 证据 |
|----|------|------|
| 真连 | `/api/gw/v1/models` 200 | `degraded:false` + Registry 模型名注入主用位（单测覆盖） |
| 样例 | HTTP 500 / ECONNREFUSED | `degraded:true` + 样例快照 + UI 模拟徽标「样例模式 · 网关不可达」（5 单测覆盖） |
| 契约 | X-YYC3-Upstream 头 | server.mjs 透传 + extractUpstreamHeader 单测 |

## 问题与修复

| 问题 | 根因 | 修复 | 复测 |
|------|------|------|------|
| useModelProvider.test 断言 3 providers | H0 增第四预设 | 范式 12 改写为 4 + gateway 存在断言（七应用同步） | 59×6 全绿 |
| rf-phase2 引用已删 useAlertRules | 孤儿 hook 裁剪连带 | RF-007 块改写保留通用件部分 | 全量绿 |
| Sidebar/CommandPalette/AIAssistant/RBAC 断言旧结构 | P1/P2/P3 有意变更 | 范式 11/12 全量改写（gateway 域） | 全量绿 |
| TrafficMetrics JSX `>` 解析错 | JSX 文本特殊字符 | `{'>'}` 转义 | tsc 0 |

## 遗留与建议

1. 覆盖率过渡门槛锁定（实测向下取整）——覆盖率专项口径单独跑（8G 堆），建议归入家族覆盖率专项会话；
2. Playground 完整 chat 通道（当前占位 + UnifiedModelSelector 就位）、EmbeddingLab/KnowledgeBase 正身（E1/E2 演进位）；
3. Playwright 四步冒烟接入（家族共性遗留）；
4. Electron 真机实测（家族共性遗留）。

## 结论

✅ **通过验收** —— yyc3-gateway 达到独立运营闭环标准（自足/有门/有脑/有治/有证/有档/有牌/有约），生产 3627 launchd 上线。
