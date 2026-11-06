<p align="center">
  <img src="public/yyc3-family.png" alt="YYC³ 十应用家族 · YanYuCloudCube" width="100%">
</p>

<h1 align="center">YYC³ Apps · 十应用家族总仓</h1>

<h3 align="center">CloudPivot Intelli-Matrix · 言启象限，语枢未来</h3>

<p align="center">
  <a href="https://github.com/YYC-Cube/YYC3-CloudPivot-Intelli-Matrix-apps"><img src="https://img.shields.io/badge/YYC³-Family-00d4ff?style=flat-square" alt="YYC³ Family"></a>
  <a href="https://github.com/YYC-Cube/YYC3-CloudPivot-Intelli-Matrix-apps/commits"><img src="https://img.shields.io/github/last-commit/YYC-Cube/YYC3-CloudPivot-Intelli-Matrix-apps?style=flat-square" alt="Last Commit"></a>
  <a href="https://github.com/YYC-Cube/YYC3-CloudPivot-Intelli-Matrix-apps/blob/main/LICENSE"><img src="https://img.shields.io/github/license/YYC-Cube/YYC3-CloudPivot-Intelli-Matrix-apps?style=flat-square" alt="License"></a>
  <a href="https://github.com/YYC-Cube/YYC3-CloudPivot-Intelli-Matrix-apps/pulls"><img src="https://img.shields.io/badge/PRs-welcome-00d4ff?style=flat-square" alt="PRs Welcome"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/apps-10-00d4ff?style=flat-square" alt="10 Apps">
  <img src="https://img.shields.io/badge/React-19.2-61dafb?style=flat-square&logo=react" alt="React 19">
  <img src="https://img.shields.io/badge/Vite-8-646cff?style=flat-square&logo=vite" alt="Vite 8">
  <img src="https://img.shields.io/badge/TypeScript-5.9-3178c6?style=flat-square&logo=typescript" alt="TypeScript 5.9">
  <img src="https://img.shields.io/badge/Vitest-4-6da75d?style=flat-square" alt="Vitest 4">
  <img src="https://img.shields.io/badge/Tailwind-4-38bdf8?style=flat-square" alt="Tailwind 4">
  <img src="https://img.shields.io/badge/PWA-ready-5a0fc8?style=flat-square" alt="PWA">
</p>

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 核心理念

**五高架构**：高可用 | 高性能 | 高安全 | 高扩展 | 高智能
**五标体系**：标准化 | 规范化 | 自动化 | 可视化 | 智能化
**五化转型**：流程化 | 数字化 | 生态化 | 工具化 | 服务化
**五维评估**：时间维 | 空间维 | 属性维 | 事件维 | 关联维

---

YYC³ 十应用家族 **monorepo**——十个 React 19 控制面应用同仓共栖、统一演进，是全家族源码的**唯一上游**。

## 🧩 十应用矩阵

| 应用 | 中文名 | 开发端口 | 生产端口 | 接入指引 |
|---|---|---|---|---|
| `yyc3-ai-family` | AI 家庭（主应用） | 3220 | 3620 | [DEVELOPERS.md](apps/yyc3-ai-family/DEVELOPERS.md) |
| `yyc3-monitor` | 监控中心 | 3221 | 3621 | [DEVELOPERS.md](apps/yyc3-monitor/DEVELOPERS.md) |
| `yyc3-ops` | 运维管理 | 3222 | 3622 | [DEVELOPERS.md](apps/yyc3-ops/DEVELOPERS.md) |
| `yyc3-dev` | 开发者工作站（IDE） | 3223 | 3623 | [DEVELOPERS.md](apps/yyc3-dev/DEVELOPERS.md) |
| `yyc3-admin` | 系统管理 | 3224 | 3624 | [DEVELOPERS.md](apps/yyc3-admin/DEVELOPERS.md) |
| `yyc3-music` | 音乐空间 | 3225 | 3625 | [DEVELOPERS.md](apps/yyc3-music/DEVELOPERS.md) |
| `yyc3-ai-assistant` | 智能助理 | 3226 | 3626 | [DEVELOPERS.md](apps/yyc3-ai-assistant/DEVELOPERS.md) |
| `yyc3-gateway` | 0379-World 控制台 | 3227 | 3627 | [DEVELOPERS.md](apps/yyc3-gateway/DEVELOPERS.md) |
| `yyc3-digital-human` | MiniMax-H3 工作台 | 3228 | 3628 | [DEVELOPERS.md](apps/yyc3-digital-human/DEVELOPERS.md) |
| `yyc3-comic-drama` | 言启象限漫剧工场 | 3229 | 3629 | [DEVELOPERS.md](apps/yyc3-comic-drama/DEVELOPERS.md) |

端口规律：开发 `322X` ↔ 生产 `362X`（同后缀成对）；生产由 launchd 常驻托管（`deploy/launchd/`）。

## 📁 仓库结构

```
YYC3-CloudPivot-Intelli-Matrix-apps/
├── apps/         # 十应用（每应用完全独立：自有 package.json / vite.config / dist）
├── docs/         # 家族文档（标规 SSOT / 认证报告 / 衔接文档 / 会话存档）
├── deploy/       # 生产装载（launchd 脚本 + server.mjs 静态托管）
├── public/       # 家族公共视觉资产（顶图 / 矩阵图 / 五端图标）
└── 治理文件       # README / DEVELOPERS / CONTRIBUTING / SECURITY / CODE_OF_CONDUCT / LICENSE
```

## 🎨 可视化交互体系设计

家族的可视化交互体系遵循「**奢侈极简**」审美——留白、字重对比、单一强调色（`#00d4ff`），分五层：

| 层 | 内容 | 载体 |
|---|---|---|
| **资产层** | 家族顶图、矩阵全景图、五端图标集（Android / iOS / macOS / watchOS / Web App） | `public/yyc3-family.png` · `public/yyc3-matrix.png` · `public/yyc3-icons/` |
| **徽章层** | 三行徽章制：品牌徽章（静态）→ 仓库徽章（last-commit / license / PRs）→ 技术徽章（React / Vite / TS / Vitest / Tailwind / PWA），统一 `flat-square` 风格 | 本 README 顶部 · [shields.io](https://shields.io) |
| **主题层** | 多套主题预设（明暗双色板、单强调色），运行时可切换 | 各应用 `src/app/modules/dev/theme/theme-presets.ts` |
| **交互层** | AI 浮窗助手（每应用必带）· 命令面板（CommandPalette）· PWA 安装提示 · 家族时钟（useClock）· 双语 i18n（zh-CN / en-US） | 各应用 `src/app/` |
| **状态层** | 三级降级可视化：真连 → 样例（degraded 徽标）→ Mock，配置缺失回落默认值，永不硬崩 | 各应用数据链路 |

## 🚀 快速开始

```bash
git clone https://github.com/YYC-Cube/YYC3-CloudPivot-Intelli-Matrix-apps.git
cd YYC3-CloudPivot-Intelli-Matrix-apps
for app in apps/*/; do (cd "$app" && pnpm install); done   # 依赖按应用独立重建
cd apps/yyc3-ai-family && pnpm dev                          # 任选一应用开发
bash deploy/launchd/setup-yyc3-launchd.sh                   # 生产常驻（构建→装载 3620-3629→冒烟）
```

## 📚 文档

- [团队标准规范 SSOT](docs/YYC3-团队通用-标规文档/README.md)（五维驱动 / 开发标准 / 命名规范 / 标头标尾 / 文档闭环 / AI 协同开发）
- [开发者总览](DEVELOPERS.md) · [贡献指南](CONTRIBUTING.md) · [行为准则](CODE_OF_CONDUCT.md) · [安全政策](SECURITY.md)
- [未执行项活清单（接手必读）](docs/YYC3-远程三仓-独立应用建议/YYC3-十应用家族-未执行项及建议汇总.md)
- **深度技术分析拆分架构指南**（[总导航](docs/YYC3-CloudPivot-Intelli-Matrix-apps/README.md)）：[全局拆分总纲](docs/YYC3-CloudPivot-Intelli-Matrix-apps/YYC3-Cloud-Intelli-Matrix全局代码拆分与复用指导.md) · [应用名单 SSOT](docs/YYC3-CloudPivot-Intelli-Matrix-apps/YYC3-Cloud-Intelli-Matrix-拆分APPS.md) · [Packages 共享包体系指导](docs/YYC3-CloudPivot-Intelli-Matrix-apps/YYC3-Cloud-Intelli-Matrix-Packages共享包复用体系指导.md) · [历史蓝图恢复](docs/YYC3-CloudPivot-Intelli-Matrix-apps/YYC3-项目拆分指导文档-历史草案恢复.md) · 十四应用位 Readme
- [AI 智能衔接提示词文档（新会话入职必读）](docs/YYC3-项目开发-智能协同/YYC3-CPIM-Apps-AI智能衔接提示词文档.md)

## 🔒 家族红线（所有应用一体适用）

1. **三级降级**：真连 → 样例（degraded 徽标）→ Mock；配置缺失回落默认值，永不硬崩
2. **零密钥入库**：`.env` 不入 git（仅 `VITE_YYC3_*` 被消费，缺失不影响运行）；API Key 经控制台 UI 填入
3. **品牌**：视觉统一 YanYuCloud；YYC³® / YanYuCloudCube® 为注册商标；AI 浮窗助手为每应用必带项
4. **冒烟纪律**：vite 端口被占自动递增避让，验证以**实起端口**为准

## 🕰 同步史（写实记录）

2026-10-07 远端曾 404，本仓以 `yyc3-77 → yyc3-22` 同步包形式保全全史（SHA256 校验齐备）；远端重建后于 2026-10-29 重新上云并补齐开发者文档五件套；2026-11-06 仓库更名 `YYC3-APPS` → `YYC3-CloudPivot-Intelli-Matrix-apps`，目录扁平化上移（`YYC3/*` → 根目录）；2026-11-07 完成**拆分深度审计**：四份拆分指导文档重审入指南目录、十四应用位 Readme 全覆盖、Packages 共享包体系指导成文，并自遗留 swap 恢复 2026-10-09《项目拆分指导文档》历史蓝图（详见指南目录）。

## 📄 许可

[MIT](LICENSE) © YanYuCloudCube Team

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v2.1.0 | 2026-11-07 | 顶图引用改为原图 100% 尺寸 · 文档章节接入深度技术分析拆分架构指南（总纲/名单/Packages/历史蓝图/十四 Readme）与 AI 智能衔接提示词文档 · 同步史补录 2026-11-07 拆分深度审计 | YYC³ Team |
| v2.0.0 | 2026-11-06 | 仓库更名与目录扁平化；README 按团队标规重制：顶图 + 三行徽章体系 + 可视化交互体系设计章节；全文档远程地址统一切换 | YYC³ Team |
| v1.0.0 | 2026-10-29 | 十应用家族总仓 README 初版 | YYC³ Team |

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）<br>
  言启象限 | 语枢未来<br>
  <i>Words Initiate Quadrants, Language Serves as Core for Future</i><br>
  万象归元于云枢 | 深栈智启新纪元<br>
  <i>All things converge in cloud pivot; Deep stacks ignite a new era of intelligence</i><br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· <a href="mailto:admin@0379.email">admin@0379.email</a></sub>
</p>
