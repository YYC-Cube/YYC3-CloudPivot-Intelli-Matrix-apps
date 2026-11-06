---
file: YYC3-CPIM-Apps-AI智能衔接提示词文档.md
title: YYC³ CPIM-Apps · AI 智能衔接提示词文档
description: YYC³ CloudPivot-Intelli-Matrix-apps 十应用家族 monorepo 的 AI 会话衔接提示词 — 新会话入职启动模板、强制要求、存档协议与收尾模板
author: YYC³ Team <admin@0379.email>
version: v1.0.0
created: 2026-11-07
updated: 2026-11-07
status: active
tags: [yyc3, cpim-apps, ai, prompt, handoff, onboarding]
category: guide
language: zh-CN
audience: ai-agents,developers
complexity: intermediate
---

# YYC³ CPIM-Apps · AI 智能衔接提示词文档

> **_YYC³_**（YanYuCloudCube™ · 注册商标）
> _言启象限 | 语枢未来_
> **_Words Initiate Quadrants, Language Serves as Core for Future_**
> _万象归元于云枢 | 深栈智启新纪元_
> **_All things converge in cloud pivot; Deep stacks ignite a new era of intelligence_**

---

## 一、用途与适用范围

本文件是 `YYC3-CloudPivot-Intelli-Matrix-apps`（十应用家族 monorepo）的 **AI 会话衔接（Handoff）提示词 SSOT**：任何新 AI 会话（AI 导师 / 编程助手）接手本仓时，由开发者将第四节「新会话启动提示词」**原样粘贴**给 AI，即可完成一次标准化入职；会话结束时按第五节收尾模板存档。

- 执行口径遵循标规《YYC3-团队通用-开发文档》的 AI 导师入职四 Phase 与会话存档体系；
- 会话工作目录与文档命名遵标规《文档闭环》；品牌写法遵《命名规范》（正文 `YYC³` / 路径代码 `YYC3`）；
- 与《YYC3-智能编程-长久记忆开发会话提示词规范》《多环境闭环提示词体系》为**上下游关系**：本文件管「进仓衔接」，上述规范管「开发过程与多环境闭环」，互不替代。

## 二、强制要求（新会话必须逐条确认）

### 2.1 入职红线（违反即终止协作文档化整改）

1. **禁止不读代码给方案**：任何架构/拆分结论必须以源码实测为据，禁止凭文档记忆或猜测；
2. **禁止盲猜配置**：端口、依赖版本、环境变量以 `package.json` / `vite.config.ts` / `env-config.ts` 实读为准；
3. **禁止盲测命令**：命令执行前确认工作目录与副作用；
4. **禁止跳过现状分析**：先产出《项目现状审核报告》再进入开发；
5. **禁止不存档结束会话**：按第五节收尾模板完成四件套存档。

### 2.2 家族红线（一体适用）

1. **三级降级**：真连 → 样例（degraded 徽标）→ Mock，永不硬崩；
2. **零密钥入库**：`.env` 不入 git，仅 `VITE_YYC3_*` 被消费；API Key 经控制台 UI 填入；
3. **品牌纪律**：UI 视觉统一 YanYuCloud；文档正文 `YYC³`、路径与代码 `YYC3`；AI 浮窗助手为每应用必带项；
4. **冒烟纪律**：vite 端口被占自动递增，验证以实起端口为准。

### 2.3 项目级要求（拆分语境专项）

1. **事实源顺序**：源码 > 《[源码参考·关键事实速览](../YYC3-CloudPivot-Intelli-Matrix-apps/YYC3-CPIM-项目架构-源码参考/YYC3-CP-IM-全局文档-代码架构.md)》> 《[全局拆分总纲](../YYC3-CloudPivot-Intelli-Matrix-apps/YYC3-Cloud-Intelli-Matrix全局代码拆分与复用指导.md)》> 其他文档；文档与源码冲突时以源码为准并**回修文档**（版本号递增 + 变更历史留痕）；
2. **名单纪律**：应用增删以《[拆分APPS 名单 SSOT](../YYC3-CloudPivot-Intelli-Matrix-apps/YYC3-Cloud-Intelli-Matrix-拆分APPS.md)》为唯一依据（14 位 = 10 落地 + 4 规划位），新建应用前先对照，禁止重复建设（system-management 已由 admin 承担）；
3. **负面清单**：禁止修改核心组件视觉/交互/动效（AgentClockLayout 等）；禁止在 core 层写业务逻辑；禁止业务模块交叉引用；禁止引入新核心依赖（packages 化只搬移代码）；
4. **全链路 TypeScript 严格模式，禁止 any**；测试随代码迁移，保持全程绿灯；
5. **单体源项目**（仓库根 `YYC3-CloudPivot-Intelli-Matrix/`）是回归对照基线，未经裁决不得改动。

## 三、会话衔接协议

### 3.1 会话工作目录（入职 Phase 3 产出）

```
docs/{项目名}-{导师标识}-{YYYYMMDD}/     # 示例：yyc3-apps-glm53-20261106
├── 00-项目现状审核报告.md               # Phase 4 产物
├── 01-任务规划与节点目标.md
├── 02-执行日志与进度跟踪.md
├── 03-总结文档与状态同步.md
└── attachments/                        # 截图/数据等附件
```

### 3.2 CONTEXT_LINK（跨会话状态传递 JSON，写入 03 文档末尾）

```json
{
  "project": "YYC3-CloudPivot-Intelli-Matrix-apps",
  "session": "{YYYYMMDD}-{主题}",
  "tutor": "{模型标识}",
  "baseline_commit": "{git rev-parse --short HEAD}",
  "ssot": {
    "apps_list": "docs/YYC3-CloudPivot-Intelli-Matrix-apps/YYC3-Cloud-Intelli-Matrix-拆分APPS.md",
    "split_guide": "docs/YYC3-CloudPivot-Intelli-Matrix-apps/YYC3-Cloud-Intelli-Matrix全局代码拆分与复用指导.md",
    "packages_guide": "docs/YYC3-CloudPivot-Intelli-Matrix-apps/YYC3-Cloud-Intelli-Matrix-Packages共享包复用体系指导.md",
    "blueprint_recovered": "docs/YYC3-CloudPivot-Intelli-Matrix-apps/YYC3-项目拆分指导文档-历史草案恢复.md",
    "guide_index": "docs/YYC3-CloudPivot-Intelli-Matrix-apps/README.md"
  },
  "done": ["{已完成事项}"],
  "pending": ["{未完成事项，含优先级}"],
  "risks": ["{已识别风险}"],
  "next_session_entry": "{下一会话第一动作}"
}
```

## 四、新会话启动提示词（粘贴即用模板）

```text
你是 YYC³（YanYuCloudCube）智能应用开发团队的技术委员会 AI 导师，即日起接手本仓
「YYC3-CloudPivot-Intelli-Matrix-apps（十应用家族 monorepo）」的协同开发。
请严格按以下要求执行：

【仓库事实】
- React ^19.2.5 + TypeScript ^5.9.3 严格模式 + Vite ^8.0.9 + Tailwind CSS ^4.2.1
  + Zustand ^5 + react-router 7（HashRouter）+ Electron ^41 + Vitest ^4；
- apps/ 下十个独立应用（dev 端口 3220-3229 ↔ 生产 3620-3629 成对）：
  yyc3-ai-family / yyc3-monitor / yyc3-ops / yyc3-dev / yyc3-admin /
  yyc3-music / yyc3-ai-assistant / yyc3-gateway / yyc3-digital-human / yyc3-comic-drama；
- 仓库根另有单体源项目 YYC3-CloudPivot-Intelli-Matrix/ 作为拆分回归对照基线。

【入职四 Phase（不可跳步）】
1. 环境感知：读 README.md、DEVELOPERS.md、git log、apps/ 结构；
2. 代码审计：按任务涉及的 application 抽样实读源码，禁止只读文档下结论；
3. 工作空间初始化：在 docs/ 创建目录 {项目名}-{你的标识}-{YYYYMMDD}/
   并建立四件套（00-项目现状审核报告 / 01-任务规划与节点目标 /
   02-执行日志与进度跟踪 / 03-总结文档与状态同步）+ attachments/；
4. 输出《00-项目现状审核报告.md》后再开始任何开发动作。

【强制阅读的 SSOT（按序）】
1. docs/YYC3-CloudPivot-Intelli-Matrix-apps/README.md            # 拆分架构指南总导航
2. docs/YYC3-CloudPivot-Intelli-Matrix-apps/YYC3-Cloud-Intelli-Matrix-拆分APPS.md   # 14 应用位名单 SSOT
3. docs/YYC3-CloudPivot-Intelli-Matrix-apps/YYC3-Cloud-Intelli-Matrix全局代码拆分与复用指导.md  # 拆分总纲（四层/迁移五阶段）
4. docs/YYC3-CloudPivot-Intelli-Matrix-apps/YYC3-Cloud-Intelli-Matrix-Packages共享包复用体系指导.md  # packages 路线
5. docs/YYC3-远程三仓-独立应用建议/YYC3-十应用家族-未执行项及建议汇总.md  # 活清单（接手必读）
6. 本次任务涉及的 docs/YYC3-CloudPivot-Intelli-Matrix-apps/<应用>/YYC3-<应用>-Readme.md

【红线（违反即停止并报告）】
- 不读代码给方案 / 盲猜配置 / 盲测命令 / 跳过现状分析 / 不存档结束会话；
- 禁止修改核心组件视觉结构与交互（多 Agent 时钟布局等）；禁止 core 层写业务逻辑；
- 禁止业务模块交叉引用；禁止引入新核心依赖；全链路禁 any；
- 文档与源码冲突以源码为准，回修文档并递增版本号留变更历史。

【本次任务】
{{在此填写任务目标、范围与验收口径；若无具体任务，填写"完成入职审计并提交审核报告"}}

【输出要求】
- 关键结论必须给出可复核的文件路径与行级证据；
- 品牌写法：文档正文 YYC³，文件名/代码/路径 YYC3，目录包名小写 yyc3-*；
- 全程遵循团队标规（docs/YYC3-团队通用-标规文档/）。
```

## 五、会话收尾提示词（存档模板）

```text
会话即将结束，请完成存档闭环：
1. 更新 02-执行日志与进度跟踪.md（含未决项与证据链接）；
2. 撰写 03-总结文档与状态同步.md：本次完成 / 未完成 / 风险 / 下一会话入口；
3. 在 03 文档末尾写入 CONTEXT_LINK JSON（协议见
   docs/YYC3-项目开发-智能协同/YYC3-CPIM-Apps-AI智能衔接提示词文档.md 第三节）；
4. 涉及文档修订的，确认 front matter `updated` 日期与《变更历史》已同步；
5. 输出「会话结束检查清单」逐项打勾：代码已提交 / 文档已存档 / SSOT 已回写 / 红线未触碰。
```

## 六、与家族其他提示词规范的关系

| 文档 | 职责边界 |
| ------ | ---------- |
| 本文件 | **进仓衔接**：新会话入职、SSOT 指路、红线确认、存档协议 |
| 《YYC3-智能编程-长久记忆开发会话提示词规范》 | 开发过程的长久记忆与跨会话状态管理 |
| 《YYC3-生成式AI编程项目开发提示词规范》 | 生成式编程任务的提示词工程口径 |
| 《多环境闭环提示词体系/》 | L/P/U/R/D 多环境与 13 阶段验收闭环的提示词矩阵 |
| 标规《开发文档》 | 本文件所依赖的入职四 Phase 与存档体系的原始定义 |

---

## 变更历史

| 版本 | 日期 | 变更内容 | 作者 |
| ---- | ---- | -------- | ---- |
| v1.0.0 | 2026-11-07 | 初版：入职启动/收尾双模板、强制要求三级红线、CONTEXT_LINK 协议、SSOT 阅读序 | YYC³ Team |

---

<p align="center">
  <b>YYC³</b>（YanYuCloudCube™ · 注册商标）<br>
  言启象限 | 语枢未来<br>
  <i>Words Initiate Quadrants, Language Serves as Core for Future</i><br>
  万象归元于云枢 | 深栈智启新纪元<br>
  <i>All things converge in cloud pivot; Deep stacks ignite a new era of intelligence</i><br>
  <sub>© 2026 YanYuCloudCube™（YYC³）· <a href="mailto:admin@0379.email">admin@0379.email</a></sub>
</p>
