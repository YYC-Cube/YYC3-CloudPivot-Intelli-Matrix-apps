# YYC³ 十应用家族 · 后续衔接文档

> 生成：2026-10-07（yyc3-77 副开发机）· 面向下一开发者 / 下一会话 · 配套阅读：[未执行项活清单](./YYC3-十应用家族-未执行项及建议汇总.md)、[开发者总览](../../DEVELOPERS.md)

## 一、当前状态快照

| 维度 | 状态 |
|---|---|
| 代码基线 | monorepo `main`：`a1942ca`（十应用家族现状快照）→ `3f2c09a`（同步档案+launchd 脚本）→ 本文档提交 |
| 远程仓库 | `git@github.com:YYC-Cube/YYC3-CloudPivot-Intelli-Matrix-apps.git`（**私有**；yyc3-77 / yyc3-22 双机 SSH 已授权；本机 HTTPS 通道不通，统一 SSH） |
| 测试基线 | 家族级三缺陷推广后 ≈**26,034 用例 / 0 失败**（九应用全绿 + ai-family 2988） |
| 生产（yyc3-77） | launchd 常驻 3620-3629 十端口全 200；`com.yyc3.mlx-server` :8081 本机模型栈（不迁移） |
| 生产（yyc3-22） | 已克隆 `~/YYC3-APPS` + 逐应用依赖装好；**launchd 待装载**（见下三步） |
| gateway 演进 | E1-E4 全序列完成（Registry / Canary / Playground / EmbeddingLab+KnowledgeBase / MCP 市场） |

## 二、yyc3-22 端落地三步（新机器接手）

```bash
# ① 生产常驻（脚本自动：构建十应用→生成十 plist→launchctl load→冒烟 3620-3629 全 200）
rsync -avz my@100.98.206.18:"/Users/my/YYC3-CloudPivot-Intelli-Matrix/deploy/launchd/setup-yyc3-launchd.sh" ~/Downloads/
bash ~/Downloads/setup-yyc3-launchd.sh        # 克隆不在 ~/YYC3-APPS 时: YYC3_APPS_ROOT=/路径 bash ...

# ② 还原 zip 排除规则误伤的 11 个 .env.example（若用的是同步包解压而非 git 克隆）
cd ~/YYC3-CloudPivot-Intelli-Matrix && git restore .

# ③ （可选）同步十应用本地 .env——无密钥、缺它不影响运行，仅求两机构建环境逐字节一致
```

> `.env` 定性（已实测入档）：可选覆盖层，仅 `VITE_YYC3_*` 被消费且与代码默认值同值；生产路径（launchd+server.mjs）不读 .env。

## 三、未执行项（按优先序，详见活清单）

| 优先级 | 事项 | 阻塞点 |
|---|---|---|
| **P0** | V1 真连验证：0379-World API Key（sk-admin）签发后，gateway/十应用 provider 真连冒烟 | 待 yyc3-22 运维签发；**Key 到手填控制台 UI 即可（provider-slice bearer 直连 api.0379.world），不走 .env** |
| P3 | digital-human E1 manifest 真连桥（`DH_MANIFEST_URL` 待产线路径） | 产线部署后配 |
| P3 | 三新应用覆盖率实测锁门槛（8G 堆单独跑防 OOM） | 无 |
| 长期 | Playwright 冒烟进 CI；`_archive/` 归档观察期 1-2 个月后清理 | 无 |

## 四、设备拓扑（Tailscale：tailnet `geep-ladon.ts.net`，全设备单用户）

| 设备 | 角色 | Tailscale IP | SSH |
|---|---|---|---|
| yyc3-22 | **主开发机**（生产目标） | 100.87.159.21 | yanyu@22（⏳ 待开远程登录 + ssh-copy-id） |
| yyc3-77 | 副开发机（当前生产所在） | 100.98.206.18 | my@22 ✅ |
| yyc3-45 | NAS | 100.65.172.88 | **YYC3@9557** ✅ 免密 |
| yyc3-33 | 阿里云 ECS 主控 | 100.126.132.112 | root@22 ✅ 免密（公网 39.97.53.176 备用） |
| yyc3-101/102 | DGX Spark 双节点 | 100.65.64.49 / 100.76.167.103 | yyc3@22 |

yyc3-77 的 `~/.ssh/config` 已配好 `ssh yyc3-22 / yyc3-45 / yyc3-33` 别名（Tailscale IP，备份 `config.bak-20261007`）。

## 五、衔接纪律（每会话开工先读）

1. **范式 29 即时快照**：接手先实测现状（git status / 端口实况 / 测试抽样），勿信陈旧描述——本文档亦然
2. **范式 30 真实数据冒烟先行**：改动前先跑一轮目标应用测试，确认基线绿
3. **范式 31 双铁律**：Node 直跑 TS 无参数属性 + 显式 `.ts` 扩展名
4. **品牌**：视觉统一 **YanYuCloud**（勿引入 CP-IM / 裸 "AI Family"）；注册商标声明保留；AI 浮窗每应用必带
5. **零密钥红线**：`.env`/密钥永不入库；远端样例态 ≠ 生产态（生产=api.0379.world 401 鉴权）

---
<div align="center">**YanYuCloudCube · YYC³ Family** —— 云枢矩阵，智联万物 · YYC³® / YanYuCloudCube® 注册商标 · © 2026</div>
