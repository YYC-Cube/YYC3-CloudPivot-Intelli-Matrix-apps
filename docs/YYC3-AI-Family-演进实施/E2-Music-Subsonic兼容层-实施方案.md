---
@file: E2-Music-Subsonic兼容层-实施方案.md
@description: yyc3-music E2 演进项落地实施方案 —— Subsonic API 兼容层（/rest 最小集，零依赖，移动客户端生态接入）
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [music], [E2], [subsonic], [演进]
@trace_id: YYC3-music-e2-subsonic-20261006-001
---

# yyc3-music · E2 Subsonic 兼容层 · 落地实施方案

> **衔接链**：[终审审核报告](../YYC3-应用拆分-提示词闭环/审核报告/YYC3-审核报告-music.md)演进建议 E2 → 本方案 → 代码落地 → 闭环验证 → 审核报告标记。
> 前置：E1 曲库扫描器 ✅（文件名解析语义在本层服务端复刻）。
> 对标溯源：[Navidrome（Subsonic 协议专用服务器，移动生态强项）](https://jellywatch.app/blog/jellyfin-vs-navidrome-best-self-hosted-music-server-2026)、
> [Subsonic API 生态](https://www.bigiron.cc/guides/navidrome-vs-airsonic-vs-funkwhale-vs-jellyfin-for-self-hosted-music)。

---

## 一、八要素规划

### ① 角色定位
你是资深流媒体服务工程师，精通 Subsonic 协议与零依赖 Node 服务端开发。

### ② 背景注入
- 载体：yyc3-music（3225/3625）；部署服务器 `deploy/server.mjs`（零依赖 Node：dist 托管 + Ollama 反代 + SPA 回退）；
- 曲库：`public/Music-Mp3`（Music-A~D/FAmily-AI 分目录，29 文件）+ `public/D-Music`（D-98 等，39 文件）；文件名约定 `歌手-标题.mp3`；
- 协议要点：Subsonic 端点 `/rest/<method>`，鉴权参数 `u`(用户)/`p`(密码) 或 `t`(md5 token)+`s`(salt)，响应包 `{ "subsonic-response": { status, version, ... } }`（`f=json` 现代客户端均支持）。

### ③ 任务目标
server.mjs 挂载 `/rest/` 最小端点集，使 Subsonic 生态移动客户端（Subtracks/play:Sub/Substreamer 等）可直接指向 `http://<host>:3625` 使用家庭曲库：
`ping · getLicense · getMusicFolders · getIndexes · getMusicDirectory · search2 · stream（含 Range）`。

### ④ 范围约束
- **做**：`deploy/subsonic-library.mjs`（零依赖：极简 ID3v2.3/2.4 标签解析 TIT2/TPE1/TALB、目录递归扫描、艺术家/专辑/曲目三级构建、搜索过滤、id 编解码）+ server.mjs `/rest` 路由（鉴权/JSON 包/Range 流媒体/防目录穿越）+ vitest 单测（临时 fixture）；
- **不做**：XML 响应（仅 `f=json`，现代客户端均支持）；转码；播放列表端点（getPlaylists 后续项）；写操作；ID3v2.2 与 v1 尾部标签。
- **禁**：引入任何 npm 依赖（保持 server 零依赖铁律）；缓存穿透到私有目录（根路径白名单锁定 Music-Mp3/D-Music）。

### ⑤ 执行步骤
P1 subsonic-library.mjs（parseId3Tags/buildLibrary/searchLibrary/id 编解码/响应包）→ P2 server.mjs 挂 /rest（鉴权+七端点+Range 流）→ P3 vitest（ID3 字节 fixture + mkdtemp 临时曲库）→ P4 server 冒烟（curl 七端点 + Range）→ P5 全量回归 → P6 回写。

### ⑥ 输出契约
`deploy/subsonic-library.mjs` · server.mjs 增量 · `src/app/__tests__/subsonic-library.test.ts` · 本文档。

### ⑦ 验收标准
✅ ID3v2.3 字节 fixture 解析出 TIT2/TPE1/TALB；无标签文件回退文件名解析；
✅ 临时目录扫描 → 艺术家/专辑/曲目三级分组正确，id 可解码回路径；
✅ server 冒烟：/rest/ping、getMusicFolders、getIndexes、getMusicDirectory、search2、getLicense 全 ok；stream 返回 200/206 且 Content-Type 正确；
✅ 无 `u` 参数 → error code 10；穿越路径 → 拒绝；
✅ tsc 0 / 全量 vitest 绿 / build OK；生产 3625 重启后移动客户端可接入。

### ⑧ 反馈迭代
不过 → 修复 → 复测 → §四记录。

---

## 二、技术设计

```
Subsonic 客户端 ──/rest/ping|getIndexes|getMusicDirectory|search2|stream──► server.mjs
                                                                        ├─ 鉴权（u 必填）
                                                                        ├─ subsonic-library.mjs
                                                                        │   ├─ 扫描 Music-Mp3 + D-Music（递归）
                                                                        │   ├─ ID3v2.3/2.4 标签 → artist/title/album
                                                                        │   └─ ar-/al-/tr- id 编解码（base64url 路径）
                                                                        └─ stream：Range → 206 流式（audio/mpeg）
响应包：{ "subsonic-response": { status: "ok"|"failed", version: "1.16.1", ... } }
```

---

## 三、工作量

库模块 1 天 · server 路由 0.5 天 · 测试 0.5 天 · 冒烟与回写 0.5 天。

## 四、落地记录 ✅（2026-10-06）

| 项 | 结果 |
|----|------|
| 交付物 | ✅ `deploy/subsonic-library.mjs`（零依赖：ID3v2.3/2.4 解析 TIT2/TPE1/TALB、目录递归扫描、三级分组、searchLibrary、tr-/al-/ar- id 编解码、响应包）+ server.mjs `/rest` 路由（鉴权 u 必填/ping/getLicense/getMusicFolders/getIndexes/getArtists/getMusicDirectory/search2/search3/stream+download（Range 206）/getCoverArt）|
| 验收 ①ID3 | ✅ v2.3 字节 fixture 解析三帧；非 ID3 回退文件名解析（并**放宽无空格连字符**——真实曲库 `沫言-往事如风.mp3` 语义命中，与 E1 scanner 同语义升级）|
| 验收 ②三级分组 | ✅ 临时 fixture：艺术家 songCount/专辑 albumCount/id 可解码回路径（单测 8/8）|
| 验收 ③server 冒烟 | ✅ ping/getMusicFolders/getIndexes/getMusicDirectory/search2 全 ok（真实曲库：沫言 2 专辑、沫语、董小姐三艺术家；search2「沫言」命中 5 曲）|
| 验收 ④stream | ✅ 全量 200 audio/mpeg 4.2MB · **Range 206 + Content-Range** · **目录穿越 404 拒绝** |
| 验收 ⑤鉴权 | ✅ 无 `u` → error code 10 |
| 回归影响 | 全量 vitest/build 结果见审核报告回填 |
| 生产 | 3625 launchd 重启后 Subsonic 端点即上线（移动客户端服务器地址 `http://<host>:3625`，用户名任意非空，f=json）|

---

<div align="center">**YanYuCloudCube · YYC³ Family** —— YYC³® / YanYuCloudCube® 注册商标 · © 2026</div>
