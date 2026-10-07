# YYC³ 十应用家族 · 开发者总览

> 仓库：**git@github.com:YYC-Cube/YYC3-APPS.git**（私有 monorepo · 即 `https://github.com/YYC-Cube/YYC3-APPS`；HTTPS 通道部分网络不可用，**统一走 SSH**）
> 本 monorepo 是十应用源码的**唯一上游**；每个项目的接入指引见 `YYC3/apps/<应用>/DEVELOPERS.md`。

## 仓库结构

```
YYC3/
├── apps/          # 十应用（每应用完全独立：自有 package.json / vite.config / dist）
├── docs/          # 家族文档（总纲/审核认证报告/活清单/衔接文档）
├── deploy/launchd/  # 生产常驻装载脚本（setup-yyc3-launchd.sh）
└── public/        # 家族公共资产
```

## 十应用 ↔ 上游仓库矩阵

| 应用 | 中文名 | 开发端口 | 生产端口 | 上游/来源 |
|---|---|---|---|---|
| [yyc3-ai-family](apps/yyc3-ai-family/DEVELOPERS.md) | AI 家庭 | 3220 | 3620 | 拆分自基线 CloudPivot-Intelli-Matrix ① |
| [yyc3-monitor](apps/yyc3-monitor/DEVELOPERS.md) | 监控中心 | 3221 | 3621 | 拆分自基线（同上）① |
| [yyc3-ops](apps/yyc3-ops/DEVELOPERS.md) | 运维管理 | 3222 | 3622 | 拆分自基线（同上）① |
| [yyc3-dev](apps/yyc3-dev/DEVELOPERS.md) | 开发者工作站（IDE） | 3223 | 3623 | 拆分自基线（同上）① |
| [yyc3-admin](apps/yyc3-admin/DEVELOPERS.md) | 系统管理 | 3224 | 3624 | 拆分自基线（同上）① |
| [yyc3-music](apps/yyc3-music/DEVELOPERS.md) | 音乐空间 | 3225 | 3625 | 拆分自基线（同上）① |
| [yyc3-ai-assistant](apps/yyc3-ai-assistant/DEVELOPERS.md) | 智能助理 | 3226 | 3626 | 拆分自基线（同上）① |
| [yyc3-gateway](apps/yyc3-gateway/DEVELOPERS.md) | 0379-World 控制台 | 3227 | 3627 | 蓝本：`YYC-Cube/YYC3-0379-World`（FastAPI 网关 → 生产 api.0379.world）② |
| [yyc3-digital-human](apps/yyc3-digital-human/DEVELOPERS.md) | MiniMax-H3 工作台 | 3228 | 3628 | 蓝本：`YYC-Cube/MiniMax-H3` ② |
| [yyc3-comic-drama](apps/yyc3-comic-drama/DEVELOPERS.md) | 言启象限漫剧工场 | 3229 | 3629 | 蓝本：`YYC-Cube/AI-Family-Comic-Drama` ② |

- ① 七拆分应用源自同一基线四副本（md5 家族级同源判定，缺陷修复跨应用整体移植）；源副本已归档于 yyc3-77 `_archive/`（3.4G，不入仓库）。
- ② 三新应用以远程三仓为**设计蓝本**，本地为独立 React 实现；蓝本仓与 monorepo 同属 YYC-Cube，均为私有。
- 生产端口规律：362X ↔ 开发端口 322X（同后缀成对）；生产由 launchd `com.yyc3.app.<app>.server` 托管（`deploy/server.mjs` 静态托管 dist，KeepAlive）。

## 说明文档地图

| 文档 | 位置 |
|---|---|
| 家族总纲（提示词核心闭环八要素 · 附录 E 范式 1-31） | `docs/YYC3-应用拆分-提示词闭环/YYC3-应用拆分-提示词核心闭环.md` |
| 全家族演进认证报告（七应用认证矩阵） | `docs/YYC3-应用拆分-提示词闭环/审核报告/YYC3-全家族演进认证报告.md` |
| 未执行项活清单（**接手必读**） | `docs/YYC3-远程三仓-独立应用建议/YYC3-十应用家族-未执行项及建议汇总.md` |
| 衔接文档（后续工作入口） | `docs/YYC3-远程三仓-独立应用建议/YYC3-十应用家族-衔接文档.md` |
| 各应用接入指引 | `apps/<应用>/DEVELOPERS.md` ×10 |

## 快速开始（家族级）

```bash
git clone git@github.com:YYC-Cube/YYC3-APPS.git && cd YYC3-APPS
for app in YYC3/apps/*/; do (cd "$app" && pnpm install); done   # 依赖按应用独立重建
cd YYC3/apps/yyc3-<app> && pnpm dev                              # 任选一应用开发
bash YYC3/deploy/launchd/setup-yyc3-launchd.sh                   # 生产常驻（构建十应用→装载 3620-3629→冒烟）
```

## 家族红线（所有项目一体适用）

1. **三级降级**：真连 → 样例（degraded 徽标）→ Mock；配置缺失回落默认值，永不硬崩
2. **零密钥入库**：`.env` 不入 git（可选覆盖层，仅 `VITE_YYC3_*` 被消费，缺失不影响运行）；API Key 经控制台 UI 填入
3. **品牌**：视觉统一 **YanYuCloud**；YYC³® / YanYuCloudCube® 为 YanYuCloudCube Team 注册商标；AI 浮窗助手为每应用必带项
4. **冒烟纪律**：vite 端口被占自动递增避让，验证以**实起端口**为准（范式 29/31）

---
<div align="center">**YanYuCloudCube · YYC³ Family** —— 云枢矩阵，智联万物 · YYC³® / YanYuCloudCube® 注册商标 · © 2026</div>
