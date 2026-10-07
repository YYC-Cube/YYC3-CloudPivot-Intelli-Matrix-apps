---
@file: YYC3-远程三仓-实施执行指令书.md
@description: 远程三仓三应用（gateway / digital-human / comic-drama）实施执行指令书 —— 对齐总纲 §7.1 七阶段的命令级 playbook 与闸门纪律
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-07
@updated: 2026-10-07
@status: ready-to-execute
@tags: [远程三仓, 实施执行, 七阶段, playbook, 闸门]
@trace_id: YYC3-REMOTE-EXEC-20261007-001
---

# YYC³ 远程三仓 · 实施执行指令书

> 本指令书是三份闭环规划文档（gateway / digital-human / comic-drama）的**统一执行入口**。
> 一切阶段命名、范式编号、验收口径以总纲《YYC3-应用拆分-提示词核心闭环》为唯一权威；
> 本文只做一件事：把三份规划翻译成可逐条打勾的执行指令。
> 声明：YYC³® 与 YanYuCloudCube® 为 YanYuCloudCube Team 注册商标。

---

## 一、执行律与执行序

**三条执行律**（总纲 §3.3 + 附录 E 沉淀，违者停线）：

1. **验收即闸门**：每应用 ⑦ 验收全 ✅ 才可进入下一应用（总纲三定律 2）；
2. **反馈必沉淀**：每应用 P6 完成 24h 内回写总纲附录 E（三定律 3，本轮含范式 30「控制面/真源分离」的正式化）；
3. **执行前实况勘察**（范式 29）：每应用 P0 动手前，先勘察克隆源应用当前绿灯基线（`tsc 0 + vitest 全绿 + dev 200`）与目标对接件实存路径——规划文档中的路径已于 2026-10-07 核验，但执行日必须复核。

**执行序**：`H0 全局先行 → gateway（3227/3627）→ digital-human（3228/3628）→ comic-drama（3229/3629）`。串行为主（闸门约束）；唯一并行位=H0 与 gateway P0 可同日交错。

---

## 二、全局先行项 H0：provider 第四预设（半天，家族红利）

**目标**：provider-slice 增设第四预设「YYC³ Gateway」（OpenAI 兼容，baseUrl 指向网关，模型默认 `deepseek-v4-flash`），七应用同步分发——三新应用自 P3 起浮窗即可真连，同时验证网关连通性（P3 最大风险前置消化）。

- [ ] 在 `yyc3-monitor`（或任一应用）`store/slices/provider-slice.ts` 增预设对象（对齐既有智谱/DeepSeek/Ollama 三预设结构）；
- [ ] `connection-test-engine.ts` 增网关探针（GET `{baseUrl}/models` 或 chat 冒烟）；
- [ ] 同构分发六应用（**Mimosa hook 下必须 Read+Write，禁 cp**）+ 测试断言同步；
- [ ] 家族回归：改动应用全量绿 + 其余抽测；
- [ ] 若网关当刻不可达：预设照常落地（探针失败仅显示离线态，不阻塞——降级链精神）。

---

## 三、通用七阶段 playbook（每应用逐条执行）

> 以 gateway 为例写实（digital-human / comic-drama 换差异矩阵 §四 对应项）。
> 工作目录约定：`YYC3/apps/`；克隆源=`yyc3-monitor`；目标=`yyc3-gateway`。

### P0 复制（总纲 §7.1；范式 1/3/4/6/27）

- [ ] **实况勘察**（范式 29）：克隆源五命令基线绿 + 本轮要回移的文件路径逐一 `ls` 复核；
- [ ] 整仓复制（rsync 排除**必须锚定根路径**，范式 1）：`node_modules/ dist/ dist-electron/ coverage/ tsconfig.tsbuildinfo` 及源应用专属大资产（monitor 无曲库类资产，music 为克隆源时必须排除 `public/Music-Mp3` 等，范式 8 教训）；
- [ ] 身份五件套改造（范式 4 清单逐项）：package.json `name=com.yyc3-gateway / appId=com.yyc3.app.gateway`、vite 端口 **3227**、electron:dev wait-on 端口、index.html 三元信息、Electron main title；
- [ ] 命名空间化（范式 6）：localStorage 全部键 + IndexedDB 库名 + BroadcastChannel 通道 → `yyc3:gateway:*`（含测试断言同步）；
- [ ] 复制 `pnpm-workspace.yaml`（approve-builds/onlyBuiltDependencies 固化，范式 3）；
- [ ] deploy 五文件端口+品牌+plist bundleid 改造（**安全两步写**，禁单行读写混用）；
- [ ] **零字节扫描**：`find deploy -type f -size 0` 必须=0（范式 27 铁律）；
- [ ] `pnpm i && pnpm dev` → HTTP 200 + 标题品牌正确。

### P1 裁剪（范式 2/10/14/19）

- [ ] 按规划文档路由表列**保留清单**；五层联动删除：routes.tsx → Sidebar/CommandPalette → 模块目录 → slices/lib → 测试；
- [ ] 死代码三分类（范式 10）：生产在用/仅测试引用（文件+测试同删）/零引用（删）；
- [ ] **删除循环仅允许作用于 `__tests__`**；生产文件引用修复逐个手判（范式 19）；
- [ ] 跨域最小回移（范式 14）：按规划文档回移件清单逐文件复制+修 import+带类型依赖；
- [ ] 隔离验证（范式 2 双模式）：`modules/<domain>` 与 `../<domain>/` 相对导入两种形态 grep 均=0；
- [ ] 闸门：`tsc --noEmit`=0 + 保留测试全绿。

### P2 重构（范式 4/11/16/26）

- [ ] 品牌替换清单（范式 4 全项）：Login 文案、useYYC3Head、bridge-client 窗口名、i18n 404、TopBar 品牌、PWA 文案、推送标题前缀、README/CHANGELOG/四件套——品牌视觉统一 **YanYuCloud**；
- [ ] 改动前先 grep 测试旧文案断言次数（范式 16 断言先行），品牌 13 类断言清单（范式 11）逐项同步；
- [ ] gateway 特有：无功能键涟漪；comic-drama 特有：人格正名属功能键级涟漪（范式 26 三类清单）；
- [ ] 闸门：品牌残留 grep=0（CP-IM/cpim/CPIM/旧应用名）+ 测试绿。

### P3 适配（总纲 §5.1/5.2/5.3 + 本轮对接层；范式 7/25/29）

- [ ] **登录**（§5.1）：品牌标题 + Ghost 模式保留 + 命名空间 `yyc3:gateway:*`；
- [ ] **AI 浮窗**（§5.2 → 各规划文档 §4.5 对照表逐项打勾）：配置抽离 `shared/ai-assistant-config.ts`、10 命令+5 预设领域化、Mock 词表替换、人设 i18n、`aiFloatPosition` 命名空间化、**CommandCategory 类型同步**（范式 7）、四交互测试迁移；
- [ ] **系统管理**（§5.3）：精简 9 分区/5 页 + RBAC 注册（routes/commands/GRANTS 三处同改，**数量断言同步**——漏注册 developer 角色不可达）+ `/rbac` 导入页；
- [ ] **对接层**（本轮扩展）：反代/数据桥/SSE 按各规划文档 §4 对接设计落地；三级降级链（真连→样例→Mock）+ 契约测试（快照 schema/响应头）；
- [ ] 写盘后立即 grep 断言关键内容已存在（范式 17 写后即验）；
- [ ] 闸门：命令逐字断言过 + 降级链三级测试绿。

### P4 测试（范式 9/18/21/23）

- [ ] 测试迁移+补测：按各规划文档"专属验收"清单逐条写用例；
- [ ] mock 路径逐字核对（范式 21）；异步断言用 `findByText`（范式 18）；
- [ ] 覆盖率：单独跑 + `NODE_OPTIONS=--max-old-space-size=8192`（多应用并发必 OOM 教训），实测值向下取整写入 vitest.config 锁底线（范式 9），分母=本应用运行面（范式 23）；
- [ ] 闸门：vitest 全绿 + 门槛锁定。

### P5 验证（总纲 §7.2）

- [ ] 五命令：`pnpm i && pnpm dev && pnpm build && pnpm test && pnpm electron:dev`；
- [ ] Playwright 四步冒烟：登录→首页→**浮窗**→系统管理（4/4）；
- [ ] 首屏 <2s；品牌残留终检 grep=0；标准件 6/6 检查单（第九章）。

### P6 验收（§7.3 + 范式 27/28/29/30）

- [ ] `SPLIT-REPORT.md` 按 §7.3 模板撰写 → 归档 `docs/YYC3-应用拆分-提示词闭环/验收报告/YYC3-验收报告-<app>.md`；
- [ ] launchd 常驻上线：`~/Library/LaunchAgents/com.yyc3.app.<name>.server.plist`（KeepAlive+RunAtLoad），生产端口 362x 复验 200 + 深路由回退；
- [ ] 总纲附录 E 回写（含范式 30 正式化）+ 三份规划文档"落地记录"回填（范式 28 双向回填）+ 记忆更新。

---

## 四、三应用差异矩阵

| 项 | yyc3-gateway | yyc3-digital-human | yyc3-comic-drama |
|----|--------------|--------------------|--------------------|
| 克隆源 | yyc3-monitor | yyc3-music（**排除 134MB 曲库**，范式 8） | yyc3-ai-family |
| 端口 | 3227 / 3627 | 3228 / 3628 | 3229 / 3629 |
| 回移件 | admin ConfigGitCard、ai-assistant lib/rag | ops lib/docker-observer、PromptLibrary 范式 | music 播放器、monitor 看板范式 |
| 对接层 | `/api/gw/*` 反代 + X-YYC3-Upstream 契约 | manifest 数据桥 + schema 快照 | A2A SSE + 四子仓占位态 |
| 浮窗人设（建议） | 枢机 | 工友 | 家人（沿用） |
| P2 特有 | — | — | 人格正名（千里·伯乐→知遇·伯乐） |
| 专属验收 | 详见 gateway 规划 §九 | 详见 digital-human 规划 §九 | 详见 comic-drama 规划 §九 |
| 规划文档 | [gateway](YYC3-gateway-五高五标五化五维闭环规划.md) | [digital-human](YYC3-digital-human-五高五标五化五维闭环规划.md) | [comic-drama](YYC3-comic-drama-五高五标五化五维闭环规划.md) |

---

## 五、AI 浮窗必备核对单（每应用 P3 出口逐项打勾，缺一即退回）

- [ ] 悬浮球显示/隐藏/拖拽/最大化正常（源码零重写，仅配置化）
- [ ] 五 Tab 可切换，命令点击有反馈
- [ ] 10 命令 + 5 预设全部为本应用领域内容（无克隆源残留命令）
- [ ] Mock 回复命中本应用业务关键词，Markdown 报表格式保留
- [ ] `shared/ai-assistant-config.ts` 抽离完成
- [ ] `aiFloatPosition` 等键命名空间化，刷新后位置保持
- [ ] `data-testid` 全量保留（E2E 依赖）
- [ ] CommandCategory 类型与 types.test.ts 断言同步（范式 7）
- [ ] settings Tab Provider 配置+连接测试可用（第四预设「YYC³ Gateway」可探活）
- [ ] AIAssistant.test 四交互全绿 + Playwright 冒烟浮窗步通过

---

## 六、闸门红线与回写

- **红线**：①验收未过进入下一应用；②跳过实况勘察直接动手；③程序化补丁无"写后即验"；④deploy 批量写后无零字节扫描；⑤浮窗核对单未全勾即 P4。
- **回写链**（范式 28 元闭环）：规划文档（本文+三规划）→ 代码 → 验证 → SPLIT-REPORT → 总纲附录 E → 记忆。
- **完成判定**：十应用家族（7+3）全绿 = 既有 18,914 + 三应用新增测试，0 失败；生产 3620-3629 十端口 launchd 全 200。

**建议立即从 H0 开始执行。**
