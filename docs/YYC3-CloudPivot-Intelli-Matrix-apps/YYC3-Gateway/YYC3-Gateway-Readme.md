---
file: YYC3-Gateway-Readme.md
title: YYC³ Gateway 深度技术分析拆分架构 Readme
description: YYC³ Gateway 0379-World AI 网关控制台 — 模型注册/流量/灰度/Playground/MCP 市场的深度技术分析与拆分架构
author: YYC³ Team <admin@0379.email>
version: v2.1.0
created: 2026-11-06
updated: 2026-11-07
status: active
tags: [yyc3, gateway, 0379-world, canary, mcp, architecture, split]
category: architecture
language: zh-CN
audience: developers,architects
complexity: advanced
---

# YYC³ Gateway 深度技术分析拆分架构 Readme

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 一、应用定位

`apps/yyc3-gateway`（0379-World 控制台）是「三新应用」之首，承接「AI智能」域的**网关治理子域**：模型注册与流量、Playground、Embedding 实验室、知识库、灰度切换台、密钥管理、MCP 市场、Prometheus 监控页。**定位澄清**：它是前端 React SPA 控制台，不是后端网关服务——真正的网关后端被假设运行于 `GW_PORT 8000`（`deploy/server.mjs` 经 `/api/gw → 127.0.0.1:8000` 转发），该后端服务不在本仓库内。

## 二、工程事实

| 维度 | 事实 |
| ------ | ------ |
| 包名 / 端口 | `yyc3-gateway` · dev **3227** / 生产 **3627**（成对 plist `com.yyc3.gateway(.server)`，内嵌路径含旧机器路径 `/Users/my/YYC3-…` 待参数化） |
| 规模 | src 583 文件（184 tsx + 399 ts，ts 文件数全仓第一）· 组件文件 77 |
| 路由 | `/` · models · traffic · mcp · matrix · ai · ai-diagnosis · playground · embeddings · knowledge · canary · keys · prometheus + settings/users/rbac/theme/performance |
| 部署特有 | `deploy/server.mjs`（342 行，家族最大：静态服务 + Ollama 反代 + `/api/gw` 转发）+ `deploy/console-auth.mjs`（102 行控制台鉴权） |

## 三、目录结构（实测）

```
yyc3-gateway/src/app/modules/
├── gateway/       # ★ 10 页面：GatewayOverview · ModelRegistry · TrafficMetrics ·
│                 #   Playground · EmbeddingLab · KnowledgeBase · CanaryBoard ·
│                 #   GatewayKeysPanel · McpMarketPage ·（+ PrometheusPage 在 monitor 模块）
├── aiconsole/     # SDKChatPanel · ModelProviderPanel · PatternAnalyzer ·
│                 #   ActionRecommender · AISuggestionPanel · AIDiagnostics + 自带 tc-zh 词典
├── monitor/       # PrometheusPage
├── ai-family/     # ✅ 已删除（2026-11-07：路由不可达模板死副本 49 文件/696K，commit f4dcdef）
├── admin/ · shared/
└── lib/           # ★ 独有：gateway-api · registry-api · canary-api · gateway-admin ·
                  #   provider-registry · prometheus-adapter · model-assets ·
                  #   playground-chat · rag/ · config/builtin-providers.json
```

## 四、核心资产

- **模型注册与治理**（registry-api + provider-registry + builtin-providers.json）：provider 生命周期管理，是家族模型接入的**权威注册端**；
- **灰度切换台**（canary-api + CanaryBoard）：E2 演进落地方案（`E2-Gateway-Canary切换台-实施方案.md`）的实现——模型版本灰度放量与回滚；
- **Playground + EmbeddingLab + rag/**：模型试用、向量化实验与检索增强实验台；
- **MCP 市场**（McpMarketPage）：MCP 工具市场前端，与 core/lib/mcp 基座衔接；
- **Prometheus 适配**（prometheus-adapter + PrometheusPage）：监控中心的网关侧视图。

## 五、源项目文件映射

| 本应用内容 | 源项目位置 |
| ------------ | ------------ |
| AI 控制台面板 | `components/`：SDKChatPanel、ModelProviderPanel、PatternAnalyzer、ActionRecommender、AISuggestionPanel、AIDiagnostics 的副本改造 |
| 监控页 | 监控中心 Dashboard/图表模式复用（monitor 模块） |
| 网关 API 层 | 新业务（2026-10-07 构建，参照《YYC3-远程三仓-独立应用构建建议文档》第 8 应用位设计 + E1/E2 实施方案） |
| shared 漂移 | ⚠ 本应用 `modules/shared` 已比家族模板多出 FadeIn 等文件——**全仓复制漂移的实证**，workspace 化时须 diff 裁决 |

## 六、依赖关系与拆分要点

- **依赖核心**：MCP 基座、agent/推理服务层、图表组件（recharts）、useWebSocketData；
- **与 ai-assistant**：本应用治理模型，assistant 消费模型；provider-registry 类型须两端对齐；
- **与 monitor**：PrometheusPage 与 yyc3-monitor 的监控体系互通（指标源一致）；
- **外部依赖**：GW_PORT 8000 网关后端（不在仓库）——部署文档须显式声明该外部服务依赖与 console-auth 鉴权前置。

## 七、拆分状态与遗留问题

| # | 事项 | 状态/处理 |
| ---- | ------ | ----------- |
| 1 | 业务完整性 | ✅ 网关控制台 10 页 + API 层自洽（前端闭环） |
| 2 | shared 漂移 | ⏳ 模板副本已分叉，workspace 化前须人工裁决差异（《拆分指导》风险 4 的首位案例） |
| 3 | plist 路径 | ⏳ 内嵌旧机器路径待参数化 |
| 4 | 网关后端缺失 | ⏳ 仓库内无 8000 端口后端服务——部署验收须确认外部服务在线，或补充 mock/适配层 |
| 5 | aiconsole 与规划位 | ⏳ 「yyc3-ai-intelligence」规划位的模型治理部分由本应用 aiconsole 承担 |

## 八、验收对照

- ✅ 功能回归：对照《三新应用全维度深度审核报告》《E1/E2 实施方案》验收记录（2026-10-07）；
- ⏳ 灰度切换台与注册中心的全链路验收随网关后端联调后复测。

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | ---- | ---- |
| v2.1.0 | 2026-11-07 | ai-family 死副本删除同步（f4dcdef：49 文件/696K 路由不可达，零外部引用实证） | YYC³ Team |
| v2.0.0 | 2026-11-07 | 升级为完整 Readme：网关治理资产分析、shared 漂移实证、后端依赖澄清 | YYC³ Team |
| v1.0.0 | 2026-11-06 | 初版占位 | YYC³ Team |

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）<br>
  言启象限 | 语枢未来<br>
  <i>Words Initiate Quadrants, Language Serves as Core for Future</i><br>
  万象归元于云枢 | 深栈智启新纪元<br>
  <i>All things converge in cloud pivot; Deep stacks ignite a new era of intelligence</i><br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· <a href="mailto:admin@0379.email">admin@0379.email</a></sub>
</p>
