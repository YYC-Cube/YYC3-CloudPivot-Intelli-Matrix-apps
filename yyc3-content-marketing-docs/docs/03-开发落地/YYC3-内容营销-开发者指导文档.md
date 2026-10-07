# YYC3 内容营销 · 开发者指导文档（落地闭环版）

> 版本 v1.0.0｜2026-10-07｜基于 YYC³ 十应用工程实况，覆盖架构 → 工程落点 → 部署 → 分阶段落地 → 评估 → 规范
> 镜像文档：《电商智能链路运维开发者指导文档》（同工程规范）

---

## 一、项目概述

### 1.1 背景与目标

基于 YYC³ 成熟的 8 角色编排底座与内容产线先例（comic-drama/digital-human），构建内容营销 AI Agent 系统，实现「策略 → 创作 → 审核 → 分发 → 分析 → 沉淀」全生命周期自动化，达成图示六大业务价值（效率 3-10 倍、质量 +30%、曝光/转化 +20%、人力 -40%、复用 +50%、决策科学化）。

### 1.2 核心目标（首期 90 天）

- 一句话目标 → 过审内容 ≤ 30 分钟
- 单篇内容多平台适配发布 ≤ 5 分钟
- 内容审核自动化通过率 ≥ 80%（四道关）
- 内容资产入库率 100%、复用率 ≥ 30%（首期）
- 效果数据 T+1 全量可视

### 1.3 适用范围

- 内容形态：图文、海报、短视频脚本、口播视频、PPT
- 渠道：公众号、小红书、视频号、邮件、社群（首期 3-5 个，适配器化扩展）
- 团队：市场营销、内容运营、品牌、销售赋能、渠道伙伴

---

## 二、整体架构设计

```text
┌────────────────────────────────────────────────────────────────┐
│ 内容营销 AI Agent 平台（工作台 yyc3-content-marketing，端口 3230）│
├────────────────────────────────────────────────────────────────┤
│ 应用层  内容日历 · 创作工作台 · 审核台 · 分发排期 · 效果看板       │
├────────────────────────────────────────────────────────────────┤
│ 智能层  yyc3-ai-family 编排内核 + 8 角色营销域映射 + 5 场景模板   │
├────────────────────────────────────────────────────────────────┤
│ 模型层  yyc3-gateway 统一网关（文案/多模态/embedding 路由）       │
├────────────────────────────────────────────────────────────────┤
│ 工具层  渠道适配器群 · DAM 素材库 · 创作工具（图像/视频/数字人）   │
├────────────────────────────────────────────────────────────────┤
│ 数据层  内容数据底座（PostgreSQL + Milvus RAG + 网关接入）        │
├────────────────────────────────────────────────────────────────┤
│ 保障层  yyc3-monitor + yyc3-ops + yyc3-admin（监控/运维/审计）   │
└────────────────────────────────────────────────────────────────┘
```

**能力流闭环**：目标输入 → 策略洞察 → 规划排期 → 批量创作 → 四道审核 → 多平台分发 → 效果归因 → 资产沉淀 → 方法论反哺下一周期。

---

## 三、工程落点与项目映射

| 模块 | 落点 | 性质 |
| --- | --- | --- |
| 编排内核 | yyc3-ai-family `orchestration/`（已实现） | 复用 |
| 8 角色映射 | role-registry 不变 + 营销域 Prompt/工具绑定 | 配置 |
| 场景模板 | `scenario-templates.ts` 注册 5+1 模板 | 新增（唯一核心代码改动点） |
| 内容工作台 | 新应用 yyc3-content-marketing（建议 dev 端口 3230，待十应用终验后正式分配） | 新建 |
| 模型网关 | yyc3-gateway（0379-World + Ollama 路由） | 复用 |
| 图像/视频 | comic-drama 产线（SDXL/Flux）+ digital-human | 复用 |
| RAG/知识库 | ai-assistant `lib/rag/` + Milvus | 复用+扩展 |
| 渠道适配器 | gateway 统一契约接入（公众号/小红书/邮件先行） | 新建 |
| 监控运维审计 | monitor/ops/admin | 复用 |

**工作台技术栈**（家族统一）：React 19 + Vite 8 + Tailwind 4 + Zustand + Hash 路由 + 懒加载分包；Mock 登录 + AI 浮窗 + RBAC + i18n + PWA 直接继承。

### 3.1 场景模板注册规格（核心开发项）

在 `orchestration/scenario-templates.ts` 按既有 `ScenarioTemplate` 接口注册：

```typescript
// 示例：内容生产流水线（链式流转）
{
  id: "content-pipeline",
  name: "内容生产流水线",
  mode: "chain",
  matchKeywords: ["内容", "创作", "文案", "选题", "campaign"],
  steps: [
    { stepId: "insight",      assignee: "prophet",   category: "analysis",      dependsOn: [] },
    { stepId: "plan",         assignee: "prophet",   category: "notification",  dependsOn: ["insight"] },
    { stepId: "schedule",     assignee: "navigator", category: "notification",  dependsOn: ["plan"] },
    { stepId: "create",       assignee: "creative",  category: "documentation", dependsOn: ["schedule"] },
    { stepId: "review",       assignee: "sentinel",  category: "monitoring",    dependsOn: ["create"] },   // 强制门禁
    { stepId: "publish",      assignee: "navigator", category: "notification",  dependsOn: ["review"] },
    { stepId: "measure",      assignee: "thinker",   category: "analysis",      dependsOn: ["publish"] },
    { stepId: "archive",      assignee: "bolero",    category: "documentation", dependsOn: ["measure"] },
    { stepId: "retrospect",   assignee: "master",    category: "monitoring",    dependsOn: ["archive"] },
  ],
  successCriteria: "内容发布且效果数据回收",
  verifyAssignee: "master",
}
```

另注册：`hotspot-response`（层级指挥）、`multi-channel-publish`（并行协作）、`campaign-planning`（自主协商）、`asset-reuse`（链式）。

---

## 四、环境搭建与部署

### 4.1 环境要求

| 依赖 | 版本 | 说明 |
| --- | --- | --- |
| Node.js | ≥ 20.x LTS | 家族统一 |
| pnpm | ≥ 11.x | 家族统一（注意 minimumReleaseAge 供应链冷却） |
| Docker | ≥ 24.x | 容器化 |
| Ollama | ≥ 0.3.x | 本地模型（可选） |
| Milvus | 2.4.5 | 向量检索（复用漫剧工程实例） |

### 4.2 快速开始（工作台应用）

```bash
# 1. 以家族骨架克隆裁剪
cp -r yyc3-ai-family yyc3-content-marketing && cd yyc3-content-marketing
# 2. 改身份（按拆分工程 P0-P1 流程：package.json/标题/Logo/RBAC 路由）
# 3. 安装与配置
pnpm install && cp .env.example .env
# 4. 启动（dev 端口 3230）
pnpm dev   # http://localhost:3230
# 5. 构建与验收
pnpm type-check && pnpm test:ci && pnpm build
```

### 4.3 编排层联调

```bash
# yyc3-ai-family 内注册模板后验证
pnpm vitest --run src/app/__tests__/lib/orchestration-*.test.ts
# 端到端冒烟：提交一条内容生产目标，断言六阶段闭环报告
```

---

## 五、分阶段落地实施指南

### 阶段一：创作闭环（3-4 周）

**任务**：注册 5+1 场景模板；打通 prophet→creative→sentinel 链路；品牌知识库 RAG 注入；四道审核关上线。
**验收**：一句话目标 → 过审内容 ≤ 30 分钟；审核自动化通过率 ≥ 70%；AI 生成标识元数据 100% 携带。

### 阶段二：分发与数据（3-4 周）

**任务**：工作台应用上线（骨架裁剪 + 内容日历/审核台/看板）；公众号+小红书+邮件 3 个渠道适配器经网关接入；thinker 效果归因链路。
**验收**：多平台一键排期发布；渠道操作全程审计可回放；效果 T+1 看板可用。

### 阶段三：资产与优化（3-4 周）

**任务**：DAM 素材库 + 标签体系 + 相似推荐；master 复盘与 A/B 建议；视频内容接入（comic-drama/digital-human）。
**验收**：爆款方法论入库并被创作引用（RAG 命中可验证）；资产复用率 ≥ 30%。

### 阶段四：全自动化与扩展（持续）

**任务**：常规内容 L3 白名单自动发布；更多渠道适配器；与电商域联动（大促内容战役）。
**验收**：L3 白名单场景人工干预率 ≤ 10%。

---

## 六、效果评估体系

| 维度 | 指标 | 首期目标 |
| --- | --- | --- |
| 效率 | 单位内容生产工时 | ↓60% |
| 质量 | 审核一次通过率 / 质量评分 | ≥80% / +30% |
| 分发 | 按排期准时发布率 / 互动率提升 | ≥95% / +20% |
| 资产 | 入库率 / 复用率 | 100% / ≥30% |
| 稳定 | 编排闭环成功率 / 渠道 API 成功率 | ≥95% / ≥99% |

评估周期：周度产能与质量、月度 ROI 与复用、Campaign 后专项复盘。

---

## 七、开发与运维规范

1. **代码规范**：家族统一（TS 严格模式、PascalCase 组件、kebab-case 文件、禁 any、文件头注释、testid 前缀）
2. **提交规范**：Conventional Commits（feat/fix/docs/refactor/perf/test/chore）
3. **场景模板规范**：新模板必须声明 successCriteria 与 verifyAssignee；审核步骤一律强制门禁（非 optional）
4. **Prompt 版本化**：8 角色 Prompt 变更走 PR 评审 + 版本号，可回滚
5. **渠道适配器规范**：统一经网关鉴权、幂等键、限流适配、失败降级邮件通道
6. **质量红线**：type-check 0 错误、测试 0 失败、build 通过（对齐家族红线）
7. **内容红线**：未过审内容禁止出创作区；AI 生成内容必须携带标识；品牌类内容 L2 人工终审
