<!--
@file: YYC3-十应用家族-未执行项及建议汇总.md
@description: 十应用家族（7+3）跨会话未执行项及建议汇总 —— 合并双会话盘点（本席审核指导 + sess_4eef5f96 实施会话）并经 2026-10-07 工作区实况核验
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-07
@updated: 2026-10-07
@status: active
@tags: [未执行项, 汇总, 十应用, 运维清单]
@trace_id: YYC3-FAMILY-OPENITEMS-20261007-001
-->

# YYC³ 十应用家族 · 未执行项及建议汇总（活文档）

> 合并来源：① 本席《YYC3-远程三仓-审核分析与完善指导》（范式 1-31 标尺）；② 实施会话 sess_4eef5f96《会话未执行项盘点与建议》（H0+三新应用+Token-Console 回移）。
> 实况核验：2026-10-07 工作区逐项对盘（apps 十应用齐、H0 十处分发 ✓、gateway 8 页+KeysPanel 在位、三残留实锤）。
> **使用方式**：本文件为家族唯一未执行项活清单——完成一项打勾一项，新增一项登记一项；各会话接手前先读此文件。

---

## 一、验证类（外部依赖就绪后立即执行）

| # | 项 | 卡点 | 影响面 | 状态 |
|---|-----|------|--------|------|
| V1 | **0379-World 真连验证** | API Key 未就位（生产 `/v1/models` 实测 401，sk-admin 待 yyc3-22 运维签发；签发工具=`core/scripts/api_key_manager.py`）| 三处待激活：H0 第四预设探活双断言（X-YYC3-Upstream 头 + models 含 deepseek-v4-flash）、GatewayKeysPanel 虚拟密钥真实增删改查、ai-assistant RAG 云端 embedding 升级位实测（十文档基准从词法哈希升级真语义）| ⏳ |
| V2 | **十应用链式终验** | — | ✅ **已完成（2026-10-07 本会话）**：十应用串行 tsc+vitest+build+dev 冒烟全过——**家族红线正式刷新：25,242 测试 / 0 失败 / 1,373 测试文件**，10×tsc 0 · 10×build OK · 10×dev 200（3220-3229 标题品牌全正确）。music 链中发现 tsc=6（subsonic .mjs 声明缺失 + 事件契约漂移）已当场修复并全量复绿 | ✅ |
| V3 | Playwright 四步冒烟 + Electron 真机 | 家族共性遗留（七应用时代即挂）| 合格线第 5 条未完全闭环 | ⏳ |

## 二、清理类（低成本，建议归档批次前做掉）

| # | 项 | 实况核验 |
|---|-----|---------|
| C1 | **digital-human 音乐死资产 ~134MB** | ✅ **已清理（2026-10-07 本会话）**：资产 134MB + 沫言 5 文件删除；深度三分类连带清死簇（音乐组件 8 + lib 9 + hooks 3 + 孤儿测试 20）→ 331/0 · tsc 0 · build 618ms · dev 3228=200 |
| C2 | **comic-drama 音乐域孤儿测试** | ✅ **已清理（同轮）**：死簇判定升级（音乐+语音系 FamilyVoiceSystem/FamilyAnnouncer/ThemeSwitcher 路由不可达全灭）——组件 17 + lib 9 + hooks 3 + 测试 22 删除 → **2624/0 · tsc 0 · build 481ms · dev 3229=200**（vite 注释端口 3220→3229 顺修正）|
| C3 | **gateway 沫言残留 3 文件 + dmusic 死链** | ✅ **已清理（同轮）**：沫言 3 文件 + dmusic-resources.ts + 其测试（网关域无音乐消费）→ **3291/0 · tsc 0 · build 457ms · dev 3227=200** |

## 三、演进类（按三份闭环规划 E1-E4 序）

| 应用 | 待做 | 优先建议 |
|------|------|---------|
| yyc3-gateway | ~~E1 Registry 管控~~ ✅ **2026-10-07 已落地**（registry-api 六通道三级降级 + 管控台三必显/纳管/启停/注销二次确认/版本回滚，+21 测试，全量 3312/0，[E1 方案](E1-Gateway-Registry管控-实施方案.md)）；Playground chat 通道；EmbeddingLab/KnowledgeBase 正身页；E2 Canary ✅（2026-10-07：状态卡/步进切换/摘除三动作高危确认，+14 测试）/ E4 MCP 市场；KeysPanel usage 视图 | Playground chat ✅（+7）/ **EmbeddingLab·KnowledgeBase 正身 ✅（2026-10-07：rag 七件回移 yyc3-gateway-rag + 双通道向量实验室 + RAG 知识库入库检索链，+6 测试）** / **KeysPanel usage ✅（单 Key 用量抽屉：今日 tokens/调用 + 近7日条形 + 样例降级，+3 测试）** / **E4 MCP 市场 ✅（2026-10-07：底座十件（dev 工具层六件回移）+ 市场页（内置注册/远端 url-guard/调用演示/审计环），+5 测试 · 全量 3347/0）** |
| yyc3-digital-human | E1 manifest **真连数据桥**（现内置 12 批次样例，DH_MANIFEST_URL 待指向 yyc3-22 产线同盘路径）→ E2 精评闭环 → E3 批次自动化（ai-family E3 触发器范式现成）| **E1 真连桥**（产线已活跃，打通即见真批次）|
| yyc3-comic-drama | E2 编排 SSE 回放（A2A 事件投影，现样例态）→ E3 成本/北极星量化 → E4 交付物库与 S5→S1 反哺弧；门禁自动化接线（family-automation-engine 随宿主保留）| E2 优先（漫剧旗舰叙事）|
| 家族级 | provider-registry 声明式目录（24 家）仅落 gateway，七应用仍 4 预设——**建议经网关统一消费**而非逐应用铺开；zod 运行时校验未随回移（TS 类型替代），如需运行时校验在 gateway E1 引入 | 经网关消费（架构最优）|

## 四、归档类（回移已完成，动作待执行）

| # | 项 | 状态 |
|---|-----|------|
| A1 | Token-Console 归档 | ✅ **已归档（2026-10-07 本会话）**：前置核验（回移件在 gateway · 零 import 引用 · archive-backport 7/7 绿）→ mv 至 `_archive/仓-YYC3-AI-API-Token-Console`（165M，_archive 总量 3.4G）|
| A2 | 源项目四副本归档 | ✅ **已执行**（本席，3.3GB 入 `_archive/`，README 索引就位）|
| A3 | 漫剧四子仓（Comic-0379-world/agent-archive/manju-studio/minimax-h3）脚手架占位 | 远端侧实做后 comic-drama 状态卡自动转真连 |

## 五、既有会话余项（七应用时代延续，非三新应用引入）

1. 覆盖率：admin 61.99 / ai-family 69.52 → 80 专项；music 79.34 差 17 行（useAudioEngine WebAudio 分支）；monitor/ops/dev/assistant 已 ≥80 锁门槛；
2. **6 处源码缺陷登记未修**（cte running 残留、400 分支遮蔽、slice getStorageStats 解析、VCP 参数提取、FamilyMusic 删当前上传曲未判空崩溃等，见覆盖率80专项报告）；
3. 演进深化：dev·E2 LLM 真接入（AgentRunner `llm` 口现 null，可接 api.0379.world 或 Ollama）、assistant·E2 跨设备、WebContainers 真集成 POC（wasm-probe 探针已就位）；
4. RBAC 跨设备策略同步演练（JSON 导出/导入已备）+ UI 级粒度细化。

## 六、执行序（P1/P2/V2 已完成，2026-10-07 本会话）

- ✅ **P1 清理批**：C1-C3 全清（三应用死簇，回归全绿）
- ✅ **P2 归档批**：A1 Token-Console 已归档（A2 四副本此前已归档）
- ✅ **V2 十应用链式终验**：**25,242/0 · 10×tsc 0 · 10×build · 10×dev 200**（红线正式落定）
- ⏳ **P0（Key 就位当天）**：V1 三处真连一次验证（浮窗/虚拟密钥/embedding）——唯一外部阻塞项
- ✅ **P3 首项（2026-10-07）**：gateway E1 Registry 管控已落地（+21 测试 · 全量 3312/0 · tsc 0 · build 444ms · dev 3227=200）
- ✅ **P3 次项（2026-10-07）**：gateway E2 Canary 切换台已落地（canary-api 三通道三级降级 + 步进 5→10→30→50→100 + 高危二次确认，+14 测试 · 全量 3326/0 · build 438ms · dev 3227=200；方案=E2-Gateway-Canary切换台-实施方案.md）
- ✅ **P3 三项（2026-10-07）**：gateway Playground chat 通道已落地（playground-chat.ts 契约头捕获+样例回声降级 + Playground v2 消息流/模型联动；+7 测试 · 全量 3333/0 · build 460ms · dev 3227=200；记录见 E2 方案文档附录）
- ✅ **P3 四批（2026-10-07）**：EmbeddingLab/KnowledgeBase 正身 + KeysPanel usage 三件已落地（+9 测试 · 全量 3342/0 · build 486ms · dev 3227=200）
- ✅ **P3 收官（2026-10-07）**：gateway E4 MCP 市场落地——**gateway 演进 E1-E4 全序列完成**（累计 +51 测试，全量 3347/0 · build 425ms · dev 3227=200）
- ✅ **P3 余项双闭环（2026-10-09）**：
  ① **DH E1 manifest 真连桥完成**——server.mjs 增 `DH_MANIFEST_UPSTREAM`/`DH_ENGINE_UPSTREAM` 环境驱动反代（镜像 Ollama 代理范式，http/https 自适应 + 6s 超时，未配置回 503 由前端接管降级）；浏览器侧 `VITE_DH_MANIFEST_URL`/`VITE_DH_ENGINE_URL` 跨域直连优先（`resolveDhManifestUrl/EngineUrl` 可测解析器）；产线路径就位后**仅需 plist 配 env 即真连**，代码零改动。+4 测试（URL 解析双态 + 真连/降级双态）→ **DH 新基线 399/0**（tsc 0）。
  ② **三新应用覆盖率锁门槛复验通过**（8G 堆单独跑无 OOM）——gateway 78.36/64.13/79.66/80.07（锁 78/64/79/80 ✓）；DH 77.46/69.38/70.83/80.57（锁 77/70/68/80 ✓）；CD 71.03/60.97/71.6/72.05（锁 71/60/71/72 ✓，行余量 0.05 登记薄利差）。顺带清理 gateway 死码 `xss-protection.ts`（186 行零引用模板件，rolldown 插桩 PARSE_ERROR 元凶，删除后插桩清零 + 分母净化）。
- ⏳ 三新应用覆盖率实测锁门槛（8G 堆单独跑）

## 六点五、并行会话战报登记（2026-10-07 · sess 会话）

> 另一会话在 ai-family/music 完成运维修复+缺陷修复+品牌清理，与本席 gateway 施工**共存全绿**：

- **launchd 失守已修**：3620/3628 孤儿进程清除，十端口 3620-3629 全 200 且全由 launchd 托管；
- **五缺陷已修**（ai-family + music 同源副本）：FamilyMusic 删曲崩溃（audioTrack 回退+索引钳制）/ cte running 残留（finalizeStep 按 label 替换，「智能诊断」同名 9 次追加例外）/ cte 400 分支遮蔽 / getStorageStats persist 信封 .state / VCP 参数提取（set_volume 全链闭环：命令+事件 params+双执行层）；
- **品牌清理（范围校正）**：`@cloudpivot.ai` 样例数据 32 处→`@yanyucloud.com`；**有意保留** `@cloudpivot.local`（家族级 Mock 凭据，monitor 同留）与 GitHub 真实仓库名；
- **ai-family 2988/0**（175 文件，含该会话新增 12 测试）/ **music 715/0**；生产 3620 已吐新构建（yanyucloud.com×3 / cloudpivot.ai×0）；
- ✅ **家族级三缺陷同源推广完成（2026-10-07 本会话，md5 同源判定 + 整体移植）**：
  ① **cte → 9 应用**（music/monitor/ops/dev/admin/gateway/ai-assistant/DH/CD——含 music 遗漏副本）：finalizeStep 按 label 替换 + 400 分支换序 + 修版测试 44 例随发（7 同步 + music/admin/DH 新增）；
  ② **slice 信封解包 → music/DH/CD 3 应用**（persist .state 解包，钉旧行为断言同步更新为"items 正确命中"）；
  ③ **VCP → music 全链四件移植**（VoiceCommandParser 参数推断+set_volume / MusicEventBus 事件 params+emitVoiceCommand 第 5 参 / useMusicPlayer set_volume 分支+voice 通道 params / FamilyMusic executeCommand params+0-100→0-1 音量换算）+ 独立测试 6 例；**admin/ai-assistant 的 VCP 死码删除**（0 生产引用）。
  终验：九应用全绿——music 765/0（1 flake 复跑绿）· monitor 3714 · ops 3548 · dev 4053 · admin 3724 · gateway 3348 · assistant 382 · DH 375 · CD 2625；tsc 全 0、build 全过。

## 七、实况核验附注（2026-10-07）

- apps 十应用齐：7 拆分 + gateway/digital-human/comic-drama（三新应用 package.json 1.0.0 · dev=vite）；
- H0 分发实锤：`YYC³ Gateway (0379-World)` 预设 × 10 应用 provider-slice，baseUrl `https://api.0379.world/v1`，authType bearer；
- gateway 即时快照：modules/gateway 8 页 + GatewayKeysPanel 在位；174→175 测试文件；生产 :8000 为本机样例服务（非生产，生产=api.0379.world 401 鉴权开启）；
- 并行施工提示：gateway 结构存在会话间微变动（lib 路径一次性解析失败后自愈）——三新应用施工窗口期，跨会话接手前必做范式 29 即时快照。
- **P1 清理批执行记录（2026-10-07 本会话）**：三应用死簇清理后回归全绿——DH 331/0（-音乐簇）/ CD 2624/0（-音乐语音簇，故 2907→2624 属测试伴生删除净减）/ Gateway 3291/0；三应用 tsc 全 0、build 全过、dev 3228/3229/3227 全 200 标题正确。家族红线待 V2 链式终验正式刷新。**发现：CD vite 注释端口曾残留 3220（实际 port:3229 正确），已修正注释；端口冒烟须以 vite 实起端口为准（曾被占用递增至 3231 造成一次误读）。**

## 八、全量同步包（2026-10-07 · yyc3-77 → yyc3-22）

> 远程 github.com/YYC-Cube/YYC3-CloudPivot-Intelli-Matrix-apps 已由用户手动关闭（`git ls-remote` 返回 Repository not found），本地 a1942ca 成为**唯一完整副本**；按用户指令打成 zip 走 Tailscale 同步至主开发机 yyc3-22。

- **包**：`/Users/my/YYC3-APPS-sync-20261007.zip`（959 MB · 9,325 文件 · zip 完整性 `unzip -t` 零错误）
- **SHA256**：`4bd2dc6528f64399e5d247935dc3acd8284123961936218c8ea9e5fbe31f61bc`（同目录 `.sha256` 伴随文件）
- **包含**：十应用源码 + docs 全量（总纲附录 E/E-1~E-8、审核认证报告、本活清单）+ YYC3/public + **`.git` 完整历史（a1942ca）** + SYNC-MANIFEST-20261007.md 随包说明
- **排除**：node_modules / dist / coverage（可重建）、`_archive/`（3.4G 源四副本按约定仅存 yyc3-77）、`.env*` / `*.log` / `.DS_Store`
- **yyc3-22 端拉取**：`rsync -avzP my@100.98.206.18:"/Users/my/YYC3-APPS-sync-20261007.zip*" ~/Downloads/`
- **关键件抽验在包内已核对**：.git/HEAD=main、gateway registry-api/canary-api/playground-chat、music 与 ai-family 的 VoiceCommandParser 均在包内
- **补记（同日）**：yyc3-22 已直接从 GitHub 克隆成功（`git clone git@github.com:YYC-Cube/YYC3-CloudPivot-Intelli-Matrix-apps.git`，主开发机 SSH 通道仍可访问已转私有的仓库）——克隆所得 a1942ca 与本机唯一副本**同代码**（推送时工作树干净，gateway E1-E4 / music VCP / cte 推广等全部成果均含在 a1942ca 内）；959MB 大 zip 对 yyc3-22 无增量，仅作 yyc3-77 本地备份冗余。**真正需要同步的只有 launchd 适配脚本**：`deploy/launchd/setup-yyc3-launchd.sh`（生成自 yyc3-77 实况十 plist，路径自适配 ~/YYC3-APPS，node 自动探测，默认先构建十应用再装载+冒烟 3620-3629）。`deploy/server.mjs` ×10 已随 a1942ca 入库，克隆自含。mlx-server（com.yyc3.mlx-server :8081）属 yyc3-77 本机模型栈，不在迁移范围。本提交（67a8433）后本地领先已关闭 origin 1 个提交，属预期。
- **追记（同日晚）**：私库对本机恢复授权（`ls-remote` 复通）；开发者文档矩阵已推送——`452d6b4` = YYC3 根 `DEVELOPERS.md` 总览（十应用↔上游仓库矩阵/端口对 322X↔362X/文档地图）+ 十应用 `apps/<app>/DEVELOPERS.md`（源码仓库/上游来源/说明文档/快速开始）+ [衔接文档](./YYC3-十应用家族-衔接文档.md)（yyc3-22 落地三步/P0-P3/设备拓扑/衔接纪律）。远程 main=452d6b4 与本地同步；launchd 脚本已随 `3f2c09a` 入库，**yyc3-22 端 `git pull` 即得，无需 rsync**。

## 九、面板风格整改批（2026-10-08 · 用户令：三新应用面板差异化审核）

- **审核**：样式五件套/GlassCard 四应用 md5 同源——差异在页面面板词汇层与信息架构层（gateway 丢失「AI 智能」分类、Token-Console AI 三页未复用、Overview 缺家族动效/快捷阵）；报告=`YYC3-三新应用面板风格审核报告.md`（trace YYC3-PANEL-AUDIT-20261008-001）
- **gateway 整改完成**：aiconsole 30 件整体移植（API 矩阵/AI 辅助决策/AI 诊断三页 + RBAC 注册 + Sidebar 三分类）+ FadeIn/QuickActionGrid 家族面板接入 Overview；**gateway 新基线 3,373/0**（tsc 0 · build 514ms · dev 3227=200）
- ⏳ ~~**DH/CD 面板整改列后续批**~~ → **✅ 已闭环（2026-10-09）**：DH FadeIn+快捷阵接入产线首页（395/0 · 3228=200）；CD 判定家族原生免接入（2,625/0 · 3229=200）；附带 RBAC 日期断言家族缺陷双应用推广修复。三新应用面板整改全序列收官，详见审核报告第六节。

---

<div align="center">**YanYuCloudCube · YYC³ Family** —— 云枢矩阵，智联万物 · YYC³® / YanYuCloudCube® 注册商标 · © 2026</div>
