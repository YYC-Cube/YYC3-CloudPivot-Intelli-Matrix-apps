# YYC3 AI Family · 内容营销域角色文档总索引

> 版本 v1.0.0｜2026-10-07｜8 角色 × 三件套（README 自述 + SKILL 技能清单 + Prompt 系统提示词）
> 域说明：与《电商运维域角色文档》（`yyc3-intelli-commerce-docs/docs/YYC3-AI-Family-Agent/`）**同一角色、两套域 Prompt**——角色身份/权限/编排内核共享，域职责与技能按场景重映射，按域加载对应 Prompt。

## 一、角色总表（图示智能体 ↔ YYC³ 角色）

| YYC³ 角色 | 内容营销定位 | 权限等级 | 文档目录 |
| --- | --- | --- | --- |
| 🌐 meta-oracle（元启·天枢） | 内容营销编排总控 | L3 决策级 | [yyc3-meta-oracle/](./yyc3-meta-oracle/README.md) |
| 👁️ prophet（预见·先知） | 策略洞察（含内容规划分担） | L0-L1 只读分析级 | [yyc3-prophet/](./yyc3-prophet/README.md) |
| 💡 creative（创想·灵韵） | 内容创作 | L1 创作级 | [yyc3-creative/](./yyc3-creative/README.md) |
| 🛡️ sentinel（智云·守护） | 内容审核（一票否决） | L0 检测 + 门禁否决权 | [yyc3-sentinel/](./yyc3-sentinel/README.md) |
| 🧠 thinker（语枢·万物） | 数据分析 | L0-L1 只读分析级 | [yyc3-thinker/](./yyc3-thinker/README.md) |
| 🎧 navigator（言启·千行） | 分发运营 | L1 发布执行级 | [yyc3-navigator/](./yyc3-navigator/README.md) |
| ⭐ bolero（千里·伯乐） | 资产管理 | L1 资产级 | [yyc3-bolero/](./yyc3-bolero/README.md) |
| ⚖️ master（格物·宗师） | 优化迭代 | L1 建议级 | [yyc3-master/](./yyc3-master/README.md) |

## 二、三件套说明

- **README.md**：角色自述——定位、层级、核心职责、能力、标准产物、交互边界、典型工作流
- **SKILL.md**：技能清单——6 大类 18 项技能（描述/输入/输出/调用工具/处理规则）
- **Prompt.md**：系统提示词——可直接加载至模型（身份/定位/职责/原则/流程/输出规范/权限约束/域特殊要求）

## 三、协同框架

角色间编排模式、上下文、熔断与人机协同详见：[《内容营销-智能体协同框架与角色映射》](../YYC3-内容营销-智能体协同框架与角色映射.md)；工程实现锚点：`yyc3-ai-family/src/app/lib/agent/orchestration/`（营销域场景模板已注册至 `MARKETING_SCENARIO_TEMPLATES`）。
