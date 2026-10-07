# yyc3-intelli-commerce-docs · 库根导航（电商智能运维文档库）

> 📌 **主库 · 演进主线**：本库随工程主仓版本管理，所有文档修订在此进行；集成目录下的同名库为镜像副本（只读快照，勿在此修改）。
> 🪞 镜像副本：`/Users/my/YYC3-CloudPivot-Intelli-Matrix-集成/yyc3-intelli-commerce-docs/`（2026-10-07 复制快照，两份如有差异以本库为准）
> 版本 v1.0.0｜2026-10-07｜38 份文档｜工程真源：`/Users/my/YYC3-CloudPivot-Intelli-Matrix/YYC3/`｜集成根总图（源侧）：[../../YYC3-CloudPivot-Intelli-Matrix-集成/README.md](../../YYC3-CloudPivot-Intelli-Matrix-集成/README.md)

## 一、库结构映射

```text
yyc3-intelli-commerce-docs/
└── docs/
    ├── README.md                        文档架构索引（阅读路径/行业对标/代码锚点）→ [进入](./docs/README.md)
    ├── YYC3-智能电商-开发文档/           主文档区（12 份）
    │   ├── 可行性分析 · 技术支持 · 开发者指导(v1.1.0)
    │   ├── 数据底座与指标字典 · SLO与告警治理 · AIOps算法与模型治理
    │   ├── 系统对接契约规范 · 安全与合规专项
    │   ├── 应急预案Runbook库 · 复盘与知识库机制 · 大促保障作战手册
    │   └── 十应用工程-文档衔接说明 · README索引
    └── YYC3-AI-Family-Agent/            智能体区（26 份）
        ├── README.md                    编排框架总纲（含 8 角色索引表）
        └── yyc3-{meta-oracle,sentinel,prophet,thinker,master,bolero,navigator,creative}/
            └── 各含 README.md + SKILL.md + Prompt.md（运维域三件套）
```

## 二、快速入口

| 我要… | 去哪 |
| --- | --- |
| 立项决策 | [可行性分析](./docs/YYC3-智能电商-开发文档/YYC3-CloudPivot-Intelli-Matrix电商智能链路运维-多Agent协同落地可行性分析.md) |
| 按文档落地开发 | [开发者指导文档](./docs/YYC3-智能电商-开发文档/YYC3-电商智能链路运维开发者指导文档.md) |
| 查指标口径 / SLO | [数据底座](./docs/YYC3-智能电商-开发文档/YYC3-电商运维-数据底座与指标字典.md) / [SLO 治理](./docs/YYC3-智能电商-开发文档/YYC3-电商运维-SLO体系与告警治理.md) |
| 故障处置 | [Runbook 库](./docs/YYC3-智能电商-开发文档/YYC3-电商运维-应急预案Runbook库.md)（告警自动携带链接） |
| 对接工程代码 | [工程衔接说明](./docs/YYC3-智能电商-开发文档/YYC3-十应用工程-文档衔接说明.md)（orchestration 对照表） |
| 加载角色 Prompt | [AI-Family-Agent](./docs/YYC3-AI-Family-Agent/README.md) → 对应角色 Prompt.md |

## 三、姊妹库（同内核多域格局）

| 库 | 域 | 位置 |
| --- | --- | --- |
| 本库 | 电商智能运维 | —— |
| [内容营销库](../yyc3-content-marketing-docs/README.md) | 内容全生命周期 AI 生产 | 本仓同级（主库） |
| [企业知识中枢库](../yyc3-knowledge-hub-docs/README.md) | 企业知识问答与治理 | 本仓同级（主库） |

三域共享 8 角色编排内核（yyc3-ai-family orchestration），场景模板各自注册、域隔离。

## 四、工程验收基线（2026-10-07）

yyc3-ai-family：tsc 0 错误 ｜ 测试 3,001/3,001 全过（含 orchestration 79 项）｜ build 通过 ｜ 营销域模板已注册（MARKETING_SCENARIO_TEMPLATES）
