# YYC3 AI Family · 知识中枢域角色文档总索引

> 版本 v1.0.0｜2026-10-07｜8 角色 × 三件套（README 自述 + SKILL 技能清单 + Prompt 系统提示词）
> 域说明：与电商运维域、内容营销域**同一角色、三套域 Prompt**——身份/权限/编排内核共享，域职责按「问答九环 + 知识六步」重映射，按域加载对应 Prompt。

## 一、角色总表（九环链路 + 六步管道分工）

| YYC³ 角色 | 知识中枢定位 | 核心环/步 | 权限等级 | 文档目录 |
| --- | --- | --- | --- | --- |
| 🌐 meta-oracle（元启·天枢） | 问答编排总控 | 九环全链路编排 · 答/拒/转三态裁决 | L3 决策级 | [yyc3-meta-oracle/](./yyc3-meta-oracle/README.md) |
| 🛡️ sentinel（智云·守护） | 权限守门与出处核验 | ②环检索前过滤 · ⑥环核验拒答 · 一票否决 | L0 + 门禁否决 | [yyc3-sentinel/](./yyc3-sentinel/README.md) |
| 🧠 thinker（语枢·万物） | 口径定标与知识纠错 | ③步定口径 ★ · ②步去重 · 坏例归因 | L0-L1 只读分析 | [yyc3-thinker/](./yyc3-thinker/README.md) |
| 👁️ prophet（预见·先知） | 时效预警与需求预测 | ⑥步过期提醒 · 高频场景预测 | L0-L1 只读分析 | [yyc3-prophet/](./yyc3-prophet/README.md) |
| 💡 creative（创想·灵韵） | 组织答复与知识撰写 | ⑤环四带生成 · 经验四段式沉淀 | L1 生成级 | [yyc3-creative/](./yyc3-creative/README.md) |
| 🎧 navigator（言启·千行） | 问答入口与转人工 | ①环提问解析 · ⑦环人签 · 拒答路径 | L1 交互级 | [yyc3-navigator/](./yyc3-navigator/README.md) |
| ⭐ bolero（千里·伯乐） | 知识资产管理 | ①步汇集 · ④步切分打标 · 溯源指针 | L1 资产级 | [yyc3-bolero/](./yyc3-bolero/README.md) |
| ⚖️ master（格物·宗师） | 应答质量与持续变准 | ⑧环记账 · ⑨环坏例回流 · 评分校准 | L1 建议级 | [yyc3-master/](./yyc3-master/README.md) |

## 二、三件套说明

- **README.md**：角色自述——定位、层级、核心职责、能力、标准产物、交互边界、典型工作流
- **SKILL.md**：技能清单——6 大类 18 项技能（描述/输入/输出/调用工具/处理规则）
- **Prompt.md**：系统提示词——可直接加载（身份/定位/职责/原则/流程/输出规范/权限约束/域特殊要求）

## 三、协同框架

九环链路分工、六步管道、拒答机制、编排模式详见：[《知识中枢-智能体协同框架与角色映射》](../YYC3-知识中枢-智能体协同框架与角色映射.md)；工程锚点：`yyc3-ai-family/src/app/lib/agent/orchestration/`（`KNOWLEDGE_HUB_SCENARIO_TEMPLATES` 注册范式沿用营销域注入式方案）。

## 四、域红线（全部角色 Prompt 共同约束）

1. **宁可不答不乱答**：拒答是正确行为，幻觉零容忍
2. **权限在检索前**：无权内容不进上下文，任何角色不得绕过
3. **口径以字典为准**：未登记指标拒答，不猜口径
4. **关键动作人签**：报价承诺/合同解释/审批类，AI 只给依据不代执行
