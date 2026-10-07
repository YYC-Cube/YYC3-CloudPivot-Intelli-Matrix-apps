---
@file: YYC3-TokenConsole-归档前置回移清单.md
@description: YYC3-AI-API-Token-Console 归档前置回移清单 —— 可复用内容/核心代码/端口数据已对齐同步至 yyc3-gateway
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-07
@updated: 2026-10-07
@status: ready-to-archive
@tags: [token-console], [归档前置], [回移清单], [gateway]
@trace_id: YYC3-TC-BACKPORT-20261007-001
---

# YYC3-AI-API-Token-Console · 归档前置回移清单

> 源仓：`YYC-Cube/YYC3-AI-API-Token-Console` @**81268f2**（v0.2.0，665 文件/166M，main，fsck 干净，
> 最近提交 2026-10-05「漫剧投放账号面板开发提示词 — FamilyDrama 扩展」）。
> 定位：**0379-World 原对接项**——"AI 智能/模型管理"板块与网关 Token 管理控制台的源头工程。
> 结论：**可复用内容与核心代码已对齐同步至 `yyc3-gateway`，满足归档前置条件**（同 AgentOrchestrator 四件先例）。

---

## 一、端口数据登记（归档后唯一需要记住的数字）

| 端口 | 归属 | 说明 |
|------|------|------|
| **3030** | Token-Console dev/preview | `vite --port 3030` |
| **3100** | console-server.mjs | 生产控制台服务：Traefik `api.0379.world/console → 127.0.0.1:3100`，HMAC 会话鉴权 + GW 代理（服务端注入 ADMIN key，浏览器零暴露） |
| **3118** | deploy/server.mjs（静态） | Token-Console 自身静态部署位 |
| **41888** | yyc3-comfyui | 文生图上游（chat 目录 image 协议） |
| **42218** | yyc3-syncnet | 口型评分上游（score 协议） |
| **42118** | yyc3-tts | piper 配音上游（tts 协议） |
| **8002** | yyc3-h3 | MiniMax-H3 图生视频上游（video 协议） |
| **25080** | yyc3-gateway 上游（Token-Console 口径） | 0379-World 内网 OpenAI 兼容位 |

## 二、回移清单（✅ 全部完成，宿主 = yyc3-gateway）

| # | 回移件 | 源位置（Token-Console） | 落位（yyc3-gateway） | 状态 |
|---|--------|------------------------|---------------------|------|
| R1 | **服务商声明式目录**（24 家 × 五协议 chat20/image1/tts1/video1/score1） | `src/app/config/providers/builtin-providers.json` + `provider-schema.ts`（zod 校验） | `src/app/config/builtin-providers.json` + `src/app/lib/provider-registry.ts`（findRegistryProvider/providersByProtocol/registryStats）；/models 页挂"服务商声明式目录"卡 | ✅ |
| R2 | **GatewayKeysPanel 虚拟密钥面板**（/v1/admin/virtual-keys 增删改查 + 预算/TPM/白名单 + 明文一次性展示） | `src/app/components/GatewayKeysPanel.tsx`（299 行）+ `lib/api-config.ts` GATEWAY_DEFAULTS 块 | `src/app/modules/gateway/GatewayKeysPanel.tsx` + `src/app/lib/gateway-admin.ts`（独立化，存储 `yyc3:gateway:gateway_config`）；新路由 **/keys**（Sidebar/palette/i18n/RBAC `gw:keys:manage` high） | ✅ |
| R3 | **console-auth.mjs 公网鉴权备件**（HMAC-SHA256 会话 + constant-time 比对 + 登录限流 5/5min） | `deploy/console-auth.mjs` | `deploy/console-auth.mjs`（备件，公网部署接线用；凭据仅环境变量 CONSOLE_AUTH_SECRET/CONSOLE_ADMIN_PASSWORD） | ✅ |
| R4 | **回移测试** | `src/app/__tests__/`（GatewayKeys 相关） | `src/app/__tests__/archive-backport.test.tsx`（7 测试：目录统计/协议筛选/五协议端口断言/代理模式零凭据/401 降级/真连列表/目录卡渲染） | ✅ |

**回移验证**：yyc3-gateway 全量 **3314/0**（3307+7）· tsc 0 · build 591ms · 生产 3627（launchd kickstart 载新 build）+ /keys 深路由 200 · dev 3227 = 200。

## 三、明确不回移清单（归档即弃，理由登记）

| 件 | 理由 |
|----|------|
| ModelProviderPanel/ProviderEditorModal/AddModelModal/useModelProvider | 与家族 provider-slice 同源异构（基线前身），家族侧已按七应用范式独立演化且全绿——回移反而制造第二套实现（范式 29 教训） |
| FamilyModelSettings/FamilyChat 等家庭域件 | ai-family 域已承袭同源实现 |
| console-server.mjs 整体 | 其精华（GW 代理+鉴权）已分别由 yyc3-gateway `deploy/server.mjs` 反代与 `console-auth.mjs` 备件承接 |
| useBigModelSDK/chat-stream | 家族 ai-assistant 已有同源通道 |
| e2e/DesignTokens/投放面板脚手架 | FamilyDrama 扩展属漫剧投放域，随主仓归档，comic-drama E4 运营反哺位另起 |

## 四、归档操作指引（后期执行）

```bash
# 前置核对：本清单 R1-R4 落位仍在（yyc3-gateway 全量绿）
cd YYC3/apps/yyc3-gateway && pnpm test
# 归档（与四副本同批或单独）
mv /Users/my/YYC3-GitHub/YYC-Cube/YYC3-AI-API-Token-Console /Users/my/YYC3-CloudPivot-Intelli-Matrix/_archive/
```

归档后，"AI 智能/模型管理"能力由 `yyc3-gateway`（模型注册表+服务商目录+虚拟密钥）与家族 provider 底座（含「YYC³ Gateway」第四预设）承接，无功能真空。
