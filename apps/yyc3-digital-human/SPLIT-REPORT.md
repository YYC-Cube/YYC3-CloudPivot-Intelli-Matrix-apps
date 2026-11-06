<!--
@file: SPLIT-REPORT.md
@description: yyc3-digital-human 构建（克隆裁剪）验收报告 —— 按《YYC3-应用拆分-提示词核心闭环》7.3 模板
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-07
@updated: 2026-10-07
@status: accepted
@tags: [digital-human], [split-report]
@trace_id: YYC3-dh-splitreport-20261007-001
-->

# YYC³ 应用构建验收报告 — yyc3-digital-human

- **构建日期 / 执行者 / 克隆源**：2026-10-07 / 远程三仓工程（gateway 后第 2 应用）/ `yyc3-music`（宿主保留策略，范式 24）
- **应用定位**：YYC3-MiniMax-H3（M4 Max MPS 数字人/视频生成产线）的**控制面**——产线时钟、批次闭环、口型评分、Seed 库。
- **身份五件套**：name=`yyc3-digital-human` / appId=`com.yyc3.app.digital-human` / dev 3228 / 生产 3628 / 存储 `yyc3:digital-human:*`（14 文件键全量命名空间化）

## 保留/裁剪/新增

| 类别 | 明细 |
|------|------|
| 保留路由 | `/`（产线时钟）`/batches` `/scores` `/review` `/seeds` `/prompts` `/engine` `/deliverables` + admin 组 `/settings` `/users` `/theme` `/storage` `/rbac` |
| 保留（宿主） | ai-family/components 全闭包（FamilyMusic/CoverFlow/VinylPhotoPlayer/CreationStudio——E4 播放器复用件）；library-scanner（扫描范式源）；subsonic-library.mjs（server.mjs 依赖，E4 可裁） |
| 裁剪 | music 五路由页面挂载（FamilyMusic/Playlist/Lyrics/VoiceControl/LibraryScan 页面级）+ subsonic 测试（并行会话在途件）+ 2 处克隆源在途类型错 |
| 新增 | modules/digitalhuman/ 八正身页 + lib/manifest-bridge.ts（三级降级）+ prodline 时钟核心页 |

## 三大能力适配

- **登录**：「YYC³ YanYuCloud」+「MiniMax-H3 · 数字人产线工作台」副标题；
- **AI 浮窗（有脑必备）**：「DH 工友」人设，10 命令 + 5 预设产线域全量替换，Mock 词表产线域，分类标签产线化（产线/批次/评分/精评/引擎/数据），CommandCategory 键复用零类型扰动，data-testid 全保留；
- **系统管理**：RBAC 域化（13 路由 × 14 命令，八角色矩阵不变量，dh:seed:writeback/dh:batch:dispatch 归 high）。

## 量化指标实测（总纲 §7.2）

| 指标 | 实测 | 判定 |
|------|------|------|
| tsc --noEmit | 0 错误（含代修克隆源在途错 2 处） | ✅ |
| vitest run | **702 通过 / 0 失败**（40 文件） | ✅ |
| pnpm build | 成功（800ms） | ✅ |
| dev 引导 | 3228 = 200 + 标题「YYC³ Digital Human · MiniMax-H3 工作台」 | ✅ |
| 生产引导 | 3628 = 200 + 深路由 200 + launchd 常驻 | ✅ |
| 隔离 | modules/digitalhuman 自含；宿主保留件为白名单（范式 24） | ✅ |
| 残留 | CP-IM=0；yyc3:music=0；用户面 YYC³ Music/音乐空间=0（保留组件内音乐域词为宿主白名单豁免，E4 复用件） | ✅ |
| 零字节扫描 | deploy = 0 | ✅ |
| 标准件 | 徽章/顶图/插图/五端 Logo/四件套 4-4 | ✅ |
| 降级链 | manifest-bridge 样例降级（UI 模拟徽标断言于页面 testid） | ✅ |

## 问题与修复

| 问题 | 根因 | 修复 |
|------|------|------|
| server.mjs 启动崩 ERR_MODULE_NOT_FOUND | 克隆时裁了 subsonic-library.mjs 但 server.mjs 依赖它 | 宿主遗产回移（Read+Write，报告注明 E4 可裁） |
| useMusicPlayer-ext 2 处 tsc 错 | 克隆源在途错误 | 代修（payload timestamp/source 类型对齐） |
| subsonic 测试引用已删库文件 | 并行会话在途件跨克隆 | 测试与库同裁 |
| Sidebar/CommandPalette/AIAssistant/RBAC 断言旧结构 | P1-P3 有意变更 | 范式 11/12 全量改写 |

## 遗留与建议

1. 覆盖率过渡门槛锁定（家族专项口径）；
2. E1 manifest 真连数据桥（DH_MANIFEST_URL 指向远端产线同盘路径）；
3. Playwright 四步冒烟 / Electron 真机（家族共性遗留）。

## 结论

✅ **通过验收** —— 独立运营闭环八条全过，生产 3628 launchd 上线。
