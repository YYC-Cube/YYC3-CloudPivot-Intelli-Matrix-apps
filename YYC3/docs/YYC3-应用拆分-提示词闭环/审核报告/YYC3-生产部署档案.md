---
@file: YYC3-生产部署档案.md
@description: YYC³ 七应用 生产部署运行档案 —— 3620-3626 端口上线记录与运维手册
@author: YanYuCloudCube Team
@version: v1.0.0
@created: 2026-10-06
@updated: 2026-10-06
@status: active
@tags: [部署], [生产], [运维]
@trace_id: YYC3-deploy-record-20261006-001
---

# YYC³ 七应用 · 生产部署运行档案

> 上线时间：2026-10-06 · 部署方式：`pnpm build && PORT=<port> node deploy/server.mjs`（零依赖静态服务器：dist 托管 + SPA 回退 + Ollama 反代 + Gzip + CORS）

## 一、生产实例清单（本轮验收快照）

| 应用 | 地址 | HTTP | 标题（YanYuCloud 线） | dist |
|------|------|------|----------------------|------|
| yyc3-ai-family | http://localhost:3620 | 200 | YYC³ AI Family · 八魂归一 | 180M |
| yyc3-monitor | http://localhost:3621 | 200 | YYC³ CloudPivot Intelli-Matrix · 监控中心 | 158M |
| yyc3-ops | http://localhost:3622 | 200 | YYC³ Ops · 运维管理 | 32M |
| yyc3-dev | http://localhost:3623 | 200 | YYC³ IDE · 开发者工作站 | 25M |
| yyc3-admin | http://localhost:3624 | 200 | YYC³ Admin · 系统管理 | 32M |
| yyc3-music | http://localhost:3625 | 200 | YYC³ Music · 音乐空间 | 156M |
| yyc3-ai-assistant | http://localhost:3626 | 200 | YYC³ AI Assistant · 智能助理 | 24M |

**附加验证**：SPA 深路由回退（/patrol → 200）· 静态资源 MIME（application/javascript, 225KB 样例）· **Ollama 反代端到端真连**（/api/v1/llm/ollama/tags 返回本机真实模型 qwen3-coder-30b）。

## 二、启动 / 停止 / 开机自启

**✅ 当前生产形态（2026-10-06 起）：launchd 常驻**——七应用 LaunchAgent 已安装
（`~/Library/LaunchAgents/com.yyc3.app.<name>.server.plist`，KeepAlive 崩溃自愈 + RunAtLoad 开机自启，
日志 `YYC3/logs/<app>-launchd.log`）：

```bash
# 启动/停止（launchd 托管）
launchctl load   ~/Library/LaunchAgents/com.yyc3.app.<name>.server.plist
launchctl unload ~/Library/LaunchAgents/com.yyc3.app.<name>.server.plist
# 手动临时运行（调试用）
cd YYC3/apps/<app> && PORT=<362x> node deploy/server.mjs
```

> 运维注：会话型后台任务（nohup/终端后台）会被系统会话回收——生产必须走 launchd（本轮已验证：
> 会话回收后 launchd 七端口全部自动拉起）。

## 三、本次上线排障记录（范式 27 实例）

1. **现象**：六应用 server.mjs 启动即退（exit 0、零输出），仅 ai-family 存活；
2. **根因**：拆分期的端口替换脚本误用 `open(fn,'w').write(open(fn).read()...)` —— Python 先执行 `'w'` 截断、后读取，30 个 deploy 文件（6 应用 × 5 文件）被清成 0 字节；ai-family 用的是安全两步写法而幸免；
3. **修复**：从基线恢复 30 文件 → 安全两步写法重打端口补丁（3621-3626）+ 品牌横幅 → 逐一冒烟 → 七端口 200；
4. **防范（范式 27）**：禁止「同语句 open('w') 与 open() 混用」；批量写文件后必须 `find -size 0` 零字节扫描作为固定尾步。

## 三点五、Subsonic 兼容端点（yyc3-music :3625 特有）

E2 落地：`/rest/ping|getLicense|getMusicFolders|getIndexes|getArtists|getMusicDirectory|search2|search3|stream|download|getCoverArt`。
移动客户端（Subtracks/play:Sub/Substreamer 等）服务器地址填 `http://<host>:3625`，用户名任意非空，格式选 JSON。
流媒体支持 Range 206；目录穿越防护（id 白名单锁 Music-Mp3/D-Music）；`f=json`（XML 未实现）。

## 四、已知边界

- 服务器监听 0.0.0.0（局域网可访问），生产暴露前建议加反代认证（nginx basic auth）；
- Mock 认证（admin2026/dev2026/Ghost）为演示身份，接真实后端时替换 `lib/supabaseClientReal.ts`；
- Ollama 反代指向 `127.0.0.1:11434`（OLLAMA_HOST/OLLAMA_PORT 可调）。

---

<div align="center">**YanYuCloudCube · YYC³ Family** —— YYC³® / YanYuCloudCube® 注册商标 · © 2026</div>
