# YYC³ 十应用家族 · yyc3-77 → yyc3-22 同步包说明

- 打包时间：2026-10-07（yyc3-77 副开发机）
- 基线：git main @ `a1942ca`（feat: YYC³ 十应用家族现状快照 docs + apps×10 + 资产）
- 远程状态：github.com/YYC-Cube/YYC3-APPS 已关闭（`git ls-remote` 返回 Repository not found），**本包即当前唯一完整副本，含 .git 全部历史，请妥善保管**
- 校验：SHA256 见压缩包同目录 `YYC3-APPS-sync-20261007.zip.sha256`

## 包含内容

| 路径 | 内容 |
|---|---|
| `YYC3/apps/` | 十应用源码：ai-family / monitor / ops / dev / admin / music / ai-assistant / gateway / digital-human / comic-drama |
| `YYC3/docs/` | 提示词核心闭环总纲（附录 E 范式 1-31、E-1~E-8）、十应用审核/认证报告、活清单 |
| `YYC3/public/` | 家族公共资产 |
| `.git/` | 完整仓库历史（a1942ca，唯一副本） |
| 根配置 | .gitignore、.zcodeignore 等 |

## 未包含（有意排除）

- `node_modules/`、`dist/`、`coverage/` —— 可重建，落地后 `pnpm install` 即可
- `_archive/`（3.4G 源四副本归档）—— 按约定不入远程，仅存 yyc3-77 本地
- `.env*`、`*.log`、`.DS_Store`、`.mimosa/` 等运行时/临时项

## yyc3-22 端还原步骤

```bash
shasum -a 256 -c YYC3-APPS-sync-20261007.zip.sha256
mkdir -p ~/YYC3-CloudPivot-Intelli-Matrix && unzip -q YYC3-APPS-sync-20261007.zip -d ~/YYC3-CloudPivot-Intelli-Matrix
cd ~/YYC3-CloudPivot-Intelli-Matrix && git status -sb   # 应显示 main @ a1942ca 干净
pnpm install                                            # workspace 根执行
```

## 当前成果基线（详见 YYC3/docs/ 内报告）

- 十应用链式终验 25,242 用例 / 0 失败；家族级三缺陷推广后 ≈26,034 / 0
- gateway E1-E4 全序列：Registry 管控 / Canary 切换台 / Playground / EmbeddingLab+KnowledgeBase / MCP 市场
- 生产 launchd 常驻 3620-3626（yyc3-77）；三新应用端口规划 gateway 3227/3627、digital-human 3228/3628、comic-drama 3229/3629
