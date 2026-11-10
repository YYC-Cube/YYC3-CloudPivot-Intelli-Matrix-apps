---
file: YYC3-OpsPanel-metrics聚合层-部署同步-20261109.md
description: P0 落地件 —— OpsPanel v2 /api/metrics 聚合层 + monitor 真源适配的部署同步与验收手册
author: YanYuCloudCube Team <admin@0379.email>
version: v1.0.0
created: 2026-11-09
updated: 2026-11-09
status: active
tags: [部署, OpsPanel, metrics, 真源换源, P0]
category: 开发文档
language: zh-CN
---

# OpsPanel /api/metrics 聚合层 · 部署同步与验收（2026-11-09）

## 一、本次交付物

### 1.1 OpsPanel 侧（聚合层，工作区副本 `vendor/YYC3-OpsPanel/`）

| 文件 | 说明 |
|---|---|
| `metrics.py`（新增 268 行） | 算力聚合模块：vLLM+DCGM 拉取解析、计数器差分求速率、TTL 5s 缓存、60 点环形历史、单源失败降级 |
| `config/metrics.json`（新增） | 三源端点配置（vllm=100.65.64.49:8888、dcgm=n1/n2:9400），改端点不动代码 |
| `app.py`（+10 行） | 挂载 `GET /api/metrics`（复用 Host 白名单中间件，无需额外防线） |
| `tests/test_metrics.py`（新增 12 例） | 解析/差分/重置/降级/缓存/历史/端点形状/Host 防线 |

### 1.2 monitor 侧（`apps/yyc3-monitor/`，本仓直接生效）

| 文件 | 说明 |
|---|---|
| `src/app/lib/opspanel-adapter.ts`（新增） | 纯映射：/api/metrics → NodeData + KPI + 健康分级（real/degraded/down） |
| `src/app/hooks/useOpsPanelMetrics.ts`（新增） | 5s 轮询 Hook，真实 GPU 节点经 DataBus 注入 node-slice（smartMerge 保护用户编辑） |
| `src/app/__tests__/opspanel-adapter.test.ts`（新增 12 例） | 映射口径/降级/分级全覆盖 |
| `.env.example` / `vite-env.d.ts` | `VITE_YYC3_OPSPANEL_URL` 端点外置（§10.5 纪律） |

## 二、验证证据（2026-11-09 实跑）

| 验证 | 结果 |
|---|---|
| OpsPanel pytest | **83 passed**（原 71 + 新 12），0 失败 |
| 真源实测（7865 临时实例） | vLLM/DCGM 三源 ok=true；模型实名 `nemotron-3.5-super-vl`；GPU 实名 `NVIDIA GB10`×2（n1 43℃/2398MHz，n2 42℃/2405MHz）；collect_ms=40；二抓 rates_ready=true |
| monitor tsc | 0 错误 |
| monitor vitest | **200 文件 / 3726 用例全绿**（原 3714 + 新 12） |
| monitor build | ✓ 589ms |

## 三、部署同步（一条命令序列）

工作区副本 → 现役目录 `/Users/yanyu/models/OPS/YYC3-OpsPanel`，再重启 launchd 服务：

```bash
# 1. 同步（只推本次新增/修改的 4 个文件，其余现役文件不动）
cd /Users/yanyu/YYC-Cube/personal/YYC3-CloudPivot-Intelli-Matrix-apps/vendor/YYC3-OpsPanel
rsync -av metrics.py config/metrics.json app.py /Users/yanyu/models/OPS/YYC3-OpsPanel/
rsync -av tests/test_metrics.py /Users/yanyu/models/OPS/YYC3-OpsPanel/tests/

# 2. 现役目录内跑门禁（保持 83 绿再重启）
cd /Users/yanyu/models/OPS/YYC3-OpsPanel && /opt/miniconda3/bin/python3 -m pytest tests/ -q

# 3. 重启面板（launchd 托管，标签 com.yyc3.panelv2）
launchctl kickstart -k gui/$(id -u)/com.yyc3.panelv2

# 4. 冒烟（应见 rates_ready / inference.model / gpus 实名数据）
curl -s http://127.0.0.1:7864/api/metrics | python3 -m json.tool | head -30
sleep 5 && curl -s "http://127.0.0.1:7864/api/metrics?force=1" | python3 -c \
  "import json,sys; d=json.load(sys.stdin); print('rates_ready:', d['rates_ready'], '| model:', d['inference']['model'], '| gpus:', len(d['gpus']))"
```

桌面 App（YYC3-OpsPanel.app）内嵌的是同一目录的 app.py 还是打包副本需确认；若 App 为打包副本，重启 App 进程同样生效（plist `application.com.yyc3.panelv2.app.*` 随 launchd 重启拉起）。

## 四、回滚

```bash
cd /Users/yanyu/models/OPS/YYC3-OpsPanel
git checkout app.py 2>/dev/null || true   # 若该目录受 git 管理
rm -f metrics.py config/metrics.json tests/test_metrics.py
launchctl kickstart -k gui/$(id -u)/com.yyc3.panelv2
```
（聚合层为纯新增只读端点，不触既有写接口与审计链，回滚即删文件重启。）

## 五、monitor 侧接入（**已完成**，2026-11-10）

接线已实现，非待办：
- `Layout.tsx`：`useOpsPanelMetrics(true)` 优先启动；`useWebSocketData({ simulationEnabled })` 在聚合层 real/degraded 时自动关闭模拟器（防假数据污染真实节点）；
- `lib/real-data-merge.ts`：真实 KPI 覆盖 WS 通道字段（QPS/延迟/Token 吞吐/趋势/连接徽标），ops down 时原样回落模拟（三级降级纪律）；
- `useOpsPanelMetrics`：真源首次接通时一次性清除 9 个 mock 种子节点（GPU-A100-*），替换为真实 GPU 节点（yyc3-n1-gpu0 等）；此后 5s 轮询经 DataBus smartMerge 合并且不覆盖用户编辑；
- 连接徽标：real → 顶栏显示「已连接」且模拟徽标消失；速率窗未就绪的字段显「采样中」不伪造。

### 已验证（2026-11-10）
- monitor：tsc 0 · **202 文件 / 3741 用例全绿**（+27 新用例）· build ✓
- OpsPanel：pytest 83 passed
- 代理链路：经 monitor 服务器访问现役面板 `/api/health` 真实应答（uptime 63754s）

CORS 处置（**已实现**，非待决项）：OpsPanel 无 CORS 头，浏览器跨端口直连会被拦。已在 monitor 双端实现同源代理 `/api/opspanel/* → 127.0.0.1:7864/api/*`（Host 重写过其回环白名单）：
- 开发态：`vite.config.ts` proxy（与 ollama 代理同模式）；
- 生产态：`deploy/server.mjs` 新增 `proxyToOpsPanel`（环境变量 `OPSPANEL_HOST/PORT`）；
- Hook 默认 `OPSPANEL_METRICS_URL = "/api/opspanel/metrics"`，`VITE_YYC3_OPSPANEL_URL` 仅 Electron 直连场景显式设置。
- **端到端已验证**：经 monitor 服务器代理访问现役面板 `/api/health` 返回 `{"ok":true,"uptime_s":63754,...}`。

## 六、口径声明（防误导）

- `mem` 字段 = DCGM 显存拷贝引擎利用率（GB10 统一内存架构无 FB_* 帧缓冲计数器），大屏展示建议标注「MEM 引擎利用率」；
- QPS/Token 速率为 5s 差分窗速率，首抓或 vLLM 重启窗为 null（UI 显示「—」）；
- 历史曲线为面板内存 60 点（5 分钟窗口），长历史归 NAS Prometheus（P3 二期）。
