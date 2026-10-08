# YYC³ 0379-World 生产闭环终极完善指导（非商自用版）

> 版本 v1.0.0 ｜ 2026-10-07 ｜ 审计对象 `YYC-Cube/YYC3-0379-World`（本地克隆 `~/YYC3-GitHub/YYC-Cube/YYC3-0379-World`，HEAD `76533d6`）
> 审计方法：四路并行深探（请求链路 / 治理脚本 / 部署观测 / 文档测试），全部结论带 `文件:行号` 证据；关键指控已二次人工复核。
> 定位口径：**非商业自用**——目标不是企业级大而全，而是"个人基础设施级别的可靠、可恢复、可自证"。凡与此无关的重活一律裁剪（见 §5）。

---

## 1. 结论先行

**三能力（chat / embeddings / rerank）+ Registry + Canary 机制面是真闭环，且工程完成度远超个人项目平均水准**；但整体生产闭环尚未终极完善，卡点分三层：

1. **终审"有条件通过"未转正**（文档已自认）：GitHub `PROD_API_KEY` 未更新（CI 冒烟 401）、Alertmanager webhook 占位（告警触达不了人）、PG15 零备份（上次灾难靠 TOS 快照救命）。
2. **10-05 PG 数据灾难失真窗口未关闭**：实际 Registry 15 条 / ready=2，SSOT 与 README 仍宣称 46 条 / ready=5；`health-full.sh` 16/17（唯一 FAIL 即 ready 2<4）。
3. **本次代码审计新发现一批"机制存在但失效"的暗缺陷**（文档未自认）：Canary 自动回退死信号、Shadow 采样三重 bug 必然异常、心跳防伪造默认关闭、限流 429 疑似变 500、NAS Dockerfile 未回填 10-06 权限修复等。

另有一项**必须当天处理的安全问题**：新生产 API Key `sk-d632e9…` 全文明文写在两份已提交文档里且当前有效（§3 P0-1）。

**一句话行动**：先止血（吊销泄漏 Key、接通告警出口、建 PG 备份 cron），再转正（Registry 数据面回补到 ready≥4），然后按 §4 阶段二清单把"机制失效"逐个修复——完成这三层，生产闭环即达非商自用意义的"终极完善"。

---

## 2. 生产实况基线（2026-10-05 治理日后）

### 2.1 现役架构链路

```
公网 https://api.0379.world
  └─ ECS yyc3-33 Traefik v3（边缘，配置出仓 ←缺口）
       └─ NAS yyc3-45 网关 :8000（单实例 compose 栈：gateway + agent-worker + PG15 + Redis7）
            ├─ 上游池（env 通道 + Registry DB 通道双通道合并，事件驱动免重启入池）
            └─ DGX 双机推理池：N1(head)+N2(worker) vLLM nightly + Ray TP=2 deepseek-v4-flash :8001
                 N2 另驻：embedding-8B :8103 / rerank-8B :8104 / ASR :8004 / OCR :8005（UMA 显存账 0.90 死线）
观测栈（NAS 同机）：Prometheus 15d + Grafana + Loki 31d + Alertmanager（webhook 占位）
```

关键事实：
- 生产栈 compose 为 `deploy/nas/docker-compose.nas.yml`；端口已收紧到 127.0.0.1/LAN/Tailscale 三绑（`docker-compose.nas.yml:92-96`）✅
- Registry 六表 + 心跳 TTL 三级阶梯（90/180/300s 读时判定）+ Phase B 事件合并，机制设计优秀 ✅
- CI 六 job、safety/bandit HIGH 阻塞化、importlinter 架构契约正式门禁、release 版本三方一致性门禁 ✅
- pytest 静态盘点 386 个测试函数、零 skip/xfail；"四层冒烟"（pytest 分层 / CI / NAS smoke / 公网冒烟）真实存在 ✅

### 2.2 真相 vs 宣称（失真窗口）

| 维度 | 文档/README 宣称 | 实测/实勘 |
|---|---|---|
| Registry 条目 | 46 条、ready=5（闭环文档 §十二） | 15 条、ready=2（10-05 快照回退后，`04-移动端交接:23`） |
| health-full | 17/17 全绿 | 16/17，FAIL=ready 2<4 |
| 心跳认证 | "生产启用" | 代码默认**未配置即跳过校验**（`model_registry.py:278-279`）；生产 .env 已配置属"碰巧安全" |
| Canary 自动回退 | 2min 失败≥5 次自动回退 | 机制在、**信号死**（§3 P0-6） |
| Shadow 采样 | "最小采样已上线" | **三重 bug 必然 AttributeError，静默失效**（§3 P0-7） |
| 8 Agent+治理中枢 N2 :25600-07/:25700 | README:14 宣称 | 仓内无任何部署定义，不可重建 |
| 端点数 52/12/16 | 三处数字互相打架 | 实际 registry 19 路由、全应用 ~113 端点 |
| tests 400 passing | 徽章 | 静态 386 函数（+parametrize 才可能 400），默认只跑快速层 |

失真根源：10-05 12:14-12:33 PG 数据灾难（sed 吞参写空密码 → `git clean -fd` 误删 pgdata），19min 恢复，**损失 09-25→10-05 约 10 天 PG 写入**；治理日 46 条靠 Agent 自动重注册恢复，云通道 11 条 + 归档条目至今未补录。

---

## 3. 缺陷与缺口总登记簿

标注：【自认】=官方文档已列入待办；【新发现】=本次代码审计首次指认。所有行号以 HEAD `76533d6` 为准。

### P0 — 止血级（当天～本周）

| # | 事项 | 证据 | 状态 |
|---|---|---|---|
| 1 | **新生产 Key 明文入库且有效**：`sk-d632e9fec3…` 全文写在两份已提交文档 | `docs/0379-world-yyc3-expert-20261005a/03-总结文档与状态同步.md:58`、`04-移动端交接-终审整改与探测修复全程.md:55`（已二次复核） | 新发现 |
| 2 | GitHub `PROD_API_KEY` secret 未更新 → CI deploy 公网冒烟 401 | `03-总结:58`；CHANGELOG:37 | 自认·用户待办 |
| 3 | ECS PG 公网弱凭据硬编码（47.97.236.224 / yyc3_33 / yyc3_33） | `core/scripts/yyc3_db_backup.sh:38-41` | 新发现 |
| 4 | Alertmanager webhook 占位 `http://127.0.0.1:5001/yyc3-alerts`，P0 告警（回滚触发/错误率>10%）**无任何真人触达** | `deploy/nas/alertmanager.yml:26`（TODO(O-1)） | 自认 |
| 5 | **现役 PG15 零备份**：`yyc3_db_backup.sh` NAS 函数已拆成空转（:28-32），备份对象仍指退役 ECS PG；全 NAS 无 cron（OPS-RECOVERY.md:41）——备份既不覆盖也不定时 | `core/scripts/yyc3_db_backup.sh`；`deploy/nas/OPS-RECOVERY.md:39-43` | 自认（终审改判 P1） |
| 6 | **Canary 自动回退死信号**：`canary_report_failure` 唯一调用点在 backend_selection 异常分支（`chat.py:334`）；真正的推理失败（降级链全断/流式 error chunk/5xx）不上报 → canary 坏了但选路成功时**永不自动回退** | `core/api/api/chat.py:332-334`；`core/api/services/model_registry_svc.py:1296-1307` | 新发现 |
| 7 | **Shadow 采样三重 bug 必然异常**：① `upstream_registry.select()` 模块无此函数（是 `registry` 实例方法，`upstream_registry.py:180/368`）② `select` 返回单对象非列表，`upstreams[0]` 必 TypeError（:190 返回型）③ `u.api_key` 是方法非属性，f-string 渲染成 `Bearer <bound method>`（`upstream_registry.py:76` 无 @property）。fire-and-forget 吞异常 → 整体静默失效 | `core/api/services/model_registry_svc.py:1310-1339`（已逐行复核） | 新发现 |
| 8 | **心跳防伪造 fail-open**：`REGISTRY_HEARTBEAT_TOKEN` 未配置即 return 跳过校验；`.env.example` 全文无此变量——新节点部署默认裸奔，任何认证身份可伪造心跳把 offline 恶意模型推回 ready 池 | `core/api/api/model_registry.py:272-286`；compose 模板 `docker-compose.nas.yml:88-90` 有、example 无 | 新发现 |
| 9 | **限流 429 疑似变 500**：RateLimit 中间件（BaseHTTPMiddleware）内 `raise HTTPException` 位于 ExceptionMiddleware 作用域外，限流触发可能以 500 形态出现（重试风暴放大器） | `core/api/middleware/rate_limit.py:207,221` | 新发现·需实测确认 |
| 10 | **NAS 生产 Dockerfile 未回填 10-06 权限修复**：`deploy/nas/Dockerfile:29` 仍 `COPY --from=builder /root/.local /root/.local`（无 `--chown`）+ `:37 USER appuser`，正是根 Dockerfile `76533d6` 刚修的崩溃环；而 `deploy-nas-gateway.sh:52-53` 证明 NAS 构建用的就是此副本 → **下次 NAS 全量重建极可能复现 Permission denied 循环** | `deploy/nas/Dockerfile:29,37`；`scripts/deploy-nas-gateway.sh:52-53` | 新发现 |

### P1 — 可靠性/安全加固（两周内）

| # | 事项 | 证据 |
|---|---|---|
| 11 | **零 SSRF 防护 + 宽配置面**：admin 上游 CRUD/Registry 注册接受任意 `base_url`，网关向其发送带 Bearer Key 的 POST；上游池主动验活可被当内网探针 | `core/api/api/admin_upstreams.py:91-100`；全仓无 scheme/私网拦截 |
| 12 | `/metrics`、`/health`、`/docs`、`/openapi.json` 免认证：暴露上游拓扑、EWMA、CIDR 扫描结果、完整 API 面 | `core/api/middleware/auth.py:53-62` |
| 13 | 无请求 trace-id / 访问日志中间件：多上游降级链排障无关联 ID | `core/api/main.py:221-231` 仅 4 中间件 |
| 14 | `embedding.py` 硬编码 bigmodel URL 且 **httpx 无超时**——RAG 向量化可无限挂起占满 4 worker | `core/api/services/embedding.py:40,47,73` |
| 15 | asr/ocr 上传 `await file.read()` 全内存、无大小上限（messages 已有 1M 校验、文件路径没有） | `core/api/api/proxy.py:343,372` |
| 16 | NAS compose 六服务**零资源上限**；构建期（--build OOM 风险自述）与运行期均无护栏 | `deploy/nas/docker-compose.nas.yml` |
| 17 | Redis healthcheck `redis-cli incr ping` 未带 `-a $REDIS_PASSWORD`：NOAUTH 但退出码 0 → **永远 healthy**，且往 db 写 key | `deploy/nas/docker-compose.nas.yml:40` |
| 18 | 部署链仓外单点：真部署=Mac `~/yyc3-deploy/watch.sh`（*/2min，脚本未版本化）+ NAS 无 cron；Mac 关机即断供，CI sleep 240 后对旧版本做检查"假绿" | `.github/workflows/ci.yml:271-319`；`OPS-RECOVERY.md:39-43` |
| 19 | 迁移机制空转：无版本表，`db-migrate.sh` 指向旧容器名+引用不存在的 `schema_migrations` 表；真实建表=ORM create_all+手工幂等 SQL，schema 漂移无检测 | `scripts/db-migrate.sh:24,64` |
| 20 | Makefile 运维入口指错目标：`ops-db-*`/`ops-lb-*` 调 RETIRED 脚本必失败；`db-backup` 指旧端口 5433；core/config 七成配置属退役架构但无 RETIRED 标注 | `Makefile:134-145,224-248` |
| 21 | "8 Agent+治理中枢 N2 :25600-07/:25700" 无部署即代码（systemd/fix-n2.sh 未入库）→ 不可重建、README 宣称漂移 | README:14 vs `deploy/dgx/docker-compose-n2.yml` |
| 22 | Traefik 边缘 dynamic.yml（唯一公网入口路由真相）不在仓内 | 全仓无 traefik 配置 |
| 23 | 弱默认凭据散点：根 compose Grafana admin/admin（:110-111）、ha.yml admin123/yyc3_password 系列、`My151001` 旧密码仍在两份文档明文（`docs/操作指南/统一配置管理指南.md:319,396`） | 各处 |
| 24 | 内网拓扑全量入库（Tailscale/LAN/QSFP IP 矩阵）+ P0-1 Key 泄漏 = 公开内网路线图 | `.env.example:20-24` 及大量 docs |
| 25 | 双 Key 过渡未收敛：旧 key 24h 观察后移除待执行 | `03-总结:60` |
| 26 | NAS PG 无 pgvector 扩展 → 002 RAG 四表建表失败，RAG DB 链路降级 | `03-总结:68` |
| 27 | 流式路径缺口：429 换 Key 后旧 `agen` 未 `aclose`（生成器泄漏）；流式无 Ollama→智谱兜底（同步有） | `core/api/api/chat.py:165-186,486-510` |
| 28 | Registry Agent 尾态：reranker/minicpm offline（须 sudo systemctl restart，裸 systemctl 被 polkit 静默拒绝）；yyc3-22 需 launchctl、yyc3-77 疑防火墙、yyc3-66 未在案 | `04-移动端交接:47-52,60` |
| 29 | dsv4-recover.sh "50s 后 worker 二次 restart 对准 PG 注册窗口"属经验参数，无注册中心就绪信号联动 | `deploy/dgx/dsv4-recover.sh:58-61` |
| 30 | 观测数据自身无备份/单点：Prometheus 15d、Loki 31d 单机 named volume；seed-monitoring.sh 曾整文件覆盖 prometheus.yml 丢 rule_files 段（配置漂移实例） | `docker-compose.monitoring.yml`；`deploy/nas/prometheus.yml:14` 注释 |

### P2 — 质量与文档收敛（一个月内）

| # | 事项 | 证据 |
|---|---|---|
| 31 | 覆盖率无门槛（`--cov-fail-under=0`，历史 ~55%） | `pytest.ini:26` |
| 32 | mypy 恒 advisory（`|| true`） | `ci.yml:47-48` |
| 33 | e2e（Playwright 7 projects + Cypress）在库从未进 CI | `tests/e2e/`；`ci.yml:58-64` 仅 lockfile 门禁 |
| 34 | `requirements.lock` 2026-08-29 过期失真且无任何流程消费（osv_scan 读 /tmp 路径） | `requirements.lock`；`scripts/osv_scan.py` |
| 35 | README 数字债：52/12/16 端点三处打架（实际 registry 19 路由、全应用 ~113）、tests-400、CI 五段徽章 vs 六 job、Redis 6379 描述、asr/ocr 同页矛盾、status-stable 徽章 vs "有条件通过" | README:55,58,244-246,388,445-449,492 |
| 36 | SSOT 漂移：闭环文档 canary-manage 子命令清单过期（get/fail/clear/help vs 实际 status/set/promote/rollback/finalize/delete）；Registry README :52"规划"与 :66"已上线"同表矛盾；衔接文档正文停在 09-03；设备全量文档 DeepSeek-V4-Flash 标"未部署 P0" | `API全链路闭环文档.md:471` 等 |
| 37 | CHANGELOG [Unreleased] 压 09-24~10-05 全部增量未定版；路线图 v1.1/v1.2/v2.0 全部过期未清理 | `CHANGELOG.md:31,359-380` |
| 38 | 死代码/闲置件：`errors/handler.py:187` handle_errors 装饰器无路由使用；`utils/http_client.py` 连接池单例无人用；compose `REDIS_URL` 代码不读；`on_event` 废弃 API（13 处） | 各处 |
| 39 | VK 预算闸门 est_cost=0（并发窗口可超预算）；TPM 仅对 vk 生效、静态 Key 无配额；同步响应缓存键不含认证身份 | `core/api/api/chat.py:374` 等 |
| 40 | 变量清单与 .env.example 漂移（OLLAMA_HOST=yyc3-22 vs 新 CIDR 方案）；`.video_agent/` 工具链遗留 | `docs/核心参考/变量清单.md:277` |

---

## 4. 终极完善路线图（五阶段）

> 每项给：做什么 → 改哪里 → 验收标准。按"先止血、再转正、后加固"排序；【自认】项与【新发现】项已合并编排。

### 阶段〇 · 止血（当天，≤2 小时）

**O-1 吊销并轮换泄漏 Key（P0-1/2/25 联动，一次做完）**
1. 在网关侧立即作废 `sk-d632e9…`（`ADMIN_API_KEYS`/`API_KEYS` 双 Key 过渡收敛为单新 Key）。
2. 生成新 Key 时**不走任何文档/聊天记录**，直接写进 NAS `.env` 与 GitHub `PROD_API_KEY` secret。
3. git 历史清洗：`git filter-repo`（或 BFG）抹除两份文档中的 Key 字符串 → force push；不改历史的最底线是确认旧 Key 已吊销、泄漏物失效即可接受。
4. 同步清洗 `My151001`（`统一配置管理指南.md:319,396`）与 ECS 弱凭据（P0-3：`yyc3_db_backup.sh:38-41` 改 env 注入，ECS 侧改密）。
5. **家族联动**：十应用家族（gateway :3627 等）消费 api.0379.world 的 Key 同步更新（yyc3-45/yyc3-22 的 `YYC3-APPS` .env），避免轮换后全家 401。
- 验收：旧 Key 请求 401；CI deploy job 冒烟 200；`grep -r "sk-d632e9\|My151001" docs/` 零命中；家族应用健康检查全绿。

**O-2 告警出口接通（P0-4）**
- Alertmanager receiver 从占位换成真实通道。非商自用推荐序：①自托管 **ntfy**（NAS 一行容器，手机装 app 订阅，零依赖第三方）②Bark（iOS）③企业微信群机器人 webhook。
- `deploy/nas/alertmanager.yml:26` 替换 + `seed-monitoring.sh` 重播种（注意：seed 是整文件覆盖，改完必须重新 seed 并核对 rule_files 段仍在——P1-30 的教训）。
- 验收：`amtool alert add` 注入一条测试告警 → 手机 1 分钟内收到。

**O-3 PG15 备份链重建（P0-5）**
- 新写 `backup_gateway_pg.sh`：`docker exec 0379-world-postgres-1 pg_dump -U yanyu -d yanyu | gzip` → 落 `/Volume2/.../backups/`，保留 14 份；**挂 NAS systemd timer 每日 04:00**（NAS 常开是既定事实，systemd timer 比 cron 更可观测）。
- 加一步 `pg_restore --list` 校验备份可读（备份不可验=没备份）；每周 rsync 一份到 yyc3-22 或云端（异机副本）。
- 验收：连续 3 天备份文件存在且 `pg_restore --list` 通过；手动删库演练一次恢复（在测试库）。

### 阶段一 · 转正（本周，关闭终审三卡点）

**T-1 Registry 数据面回补（A5/A6）**
- 按 `docs/YYC3-设备-模型全量信息文档.md` + 资产清单把云通道 11 条 + 归档 26 条补录（批量注册脚本在案）；reranker/minicpm 用 `sudo systemctl restart 'yyc3-registry-agent@*'` 拉起（P1-28）。
- 达标线：`/registry/v1/models` ready≥4（health-full 第 3 项转绿，恢复 17/17）。
- 补录完成前，**SSOT 与 README 的"46 条/ready=5"改为实况值**——先让文档诚实，再让数字回来。

**T-2 PROD_API_KEY + webhook 收尾确认**（与 O-1/O-2 合并验收，终审表 L1086-1100 九项全 ✅ 后正式转"通过"）。

**T-3 CHANGELOG 定版（P2-37）**：把 Unreleased 定为 v2.4.0，README 版本徽章同步——终结"宣称 10-05 增量但版本停在 v2.3.0"的漂移。

### 阶段二 · 代码级 P0 修复（1-2 周，本次审计新发现）

**C-1 Canary 失败信号接线（P0-6）** —— 核心修复，改动最小收益最大：
- `core/api/api/chat.py`：在 `_handle_sync` 的上游降级链全断 RuntimeError 分支、`_handle_stream`/`sse_wrapper` 的异常分支、以及上游 5xx 判定处，调用 `canary_report_failure(alias)`（仅当本次 alias 处于灰度且选中的是 canary 时计数）。
- 顺带修复流式 429 换 Key 后旧 `agen` 未 `aclose`（P1-27，同文件）。
- 验收：单测模拟 canary 上游连续 5 次失败 → 120s 窗口内 `yyc3:canary:{alias}` weight 自动归 0 + 审计事件 `canary.auto_rollback`。

**C-2 Shadow 采样修复或降级（P0-7）**：
- 三处修法：① `registry.select(shadow_model, "chat")`（用实例）② 返回值直接 `if not u: return`（不是列表）③ `f"Bearer {u.api_key()}"`（方法调用）。
- 修好后加一条单测锁行为（当前 400 测试竟无一覆盖 shadow_fire，属测试盲区）；若暂不需要 Shadow，先 `REGISTRY_ENABLED` 外加 feature flag 关停并删 README"已上线"表述——**带病上线比不上线更糟**。
- 验收：Grafana 出现 `shadow_request` 非零序列，无 "Task exception was never retrieved" 日志。

**C-3 心跳认证 fail-closed（P0-8）**：
- `model_registry.py:278-279`：token 未配置时拒绝（401/503）而非跳过；`.env.example` 与 `gateway.env.example` 补 `REGISTRY_HEARTBEAT_TOKEN` 条目并注明"必填"。
- 验收：清空该 env 后本地起服，心跳上报必须 401。

**C-4 限流中间件修正（P0-9）**：`rate_limit.py:207,221` 的 `raise HTTPException` 改 `return JSONResponse(status_code=429, ...)`（保留 `X-RateLimit-*` 头）。先写一个压限流测试确认当前真实行为（500 还是 429），修复后锁测试。
- 顺带修：用户维度限流键取自可伪造的 `X-User-ID` 头（`rate_limit.py:201`）——改为认证身份（JWT sub / vk id），未认证时仅 IP 维度。

**C-5 NAS Dockerfile 回填（P0-10）**：把根 Dockerfile `76533d6` 的 production 阶段修复（`--chown=1000:1000` + 家目录 PATH）同步到 `deploy/nas/Dockerfile:29`；根治方案是删掉副本、`deploy-nas-gateway.sh` 直接引用根 Dockerfile（消灭双源）。
- 验收：NAS 空目录全量重建一遍成功（这也是对 O-3 备份链的实战检验）。

### 阶段三 · 可靠性与安全加固（第 3-4 周）

**R-1 定时任务落地（P1-18/5）**：NAS 建 3 个 systemd timer：每日备份（O-3）、每日 `auto-deploy.sh`（git 跟随，Mac 桥降级为手动备份通道）、每周 `health-full.sh` + 结果推送（复用 O-2 通道）。Mac 部署桥脚本 `~/yyc3-deploy/watch.sh` 收编入仓（`deploy/mac/`）。
**R-2 SSRF 最小防线（P1-11）**：`admin_upstreams` 与 Registry 注册入口加 URL 校验函数——仅 http/https；host 解析后拒绝 loopback/私网/链路本地/保留段（`ipaddress.is_private/is_loopback/is_link_local/is_reserved`；`ollama.py` 里已有同类 ipaddress 用法可复用）。Registry base_url 需内网场景（DGX 节点），可按部署形态配置"允许私网"开关，默认关。
**R-3 观测面收敛（P1-12）**：`/metrics`、`/health` 从 `SKIP_AUTH_PATHS` 移除，改为仅 Tailscale/LAN 绑定或内部 token；`/docs`、`/openapi.json` 生产关闭（`ENVIRONMENT=production` 时）。
**R-4 可观测性补件（P1-13/14/15/17）**：①加 request-id 中间件（`X-Request-ID` 透传+生成）+ 结构化访问日志（含 backend/degraded/cost 字段，进 Loki）；②`embedding.py` 配置化 URL + 全 client 加超时；③asr/ocr 加上传上限（读 `MAX_REQUEST_SIZE`）；④Redis healthcheck 改 `redis-cli -a "$REDIS_PASSWORD" ping`。
**R-5 资源限额 + 镜像收敛（P1-16）**：NAS compose 六服务补 `mem_limit/cpu_limit`（gateway 4G/2C、postgres 2G/1C、redis 512M/0.5C 起步，观测栈另计）；postgres/redis 浮动 tag 换 digest 锁定（DGX 侧已有此实践）。
**R-6 schema 迁移最小化（P1-19/26）**：不引入 Alembic 全家桶（非商自用不值），建 `schema_migrations` 单表 + init SQL 全部改造为 `INSERT ON CONFLICT DO NOTHING` 注册制脚本，`db-migrate.sh` 修容器名后启用；NAS PG 镜像换 `pgvector/pgvector:pg15`（CI 已在用同镜像，002 四表复活，RAG DB 链路回归）。
**R-7 入口真源收敛（P1-20/21/22/23）**：Makefile `ops-db-*` 改指现役（backup→O-3 脚本、其余目标删除）；core/config 退役配置目录顶层加 `RETIRED-README.md`；"8 Agent N2" 要么把 systemd 单元入库要么从 README 删除；Traefik dynamic.yml 脱敏后入仓（域名路由真相必须可重建）。

### 阶段四 · 质量门禁与文档收敛（第 4-6 周）

**Q-1 质量门禁三连（P2-31/32/34）**：`--cov-fail-under=50` 起步（每季 +5）；mypy 改为"新增文件必须通过"（`mypy --follow-imports=skip` 增量名单制）；`requirements.lock` 重新 uv compile 并让 CI test job 与 osv_scan 真正消费它。
**Q-2 e2e 定位（P2-33）**：Playwright smoke 一个 project 进 CI deploy job（公网冒烟后跑），Cypress 目录归档删除——二选一，不留双框架。
**Q-3 文档对齐（P2-35/36/40）**：README 数字全部重写为实测值（端点数用脚本从 FastAPI app routes 生成，杜绝再漂移）；SSOT canary-manage 子命令表更新；Registry README L52/L66 矛盾行修正；衔接文档、设备全量信息文档加"以 SSOT 为准"指针；`.video_agent/` 加 .gitignore。
**Q-4 死代码清扫（P2-38/39）**：删 `handle_errors` 装饰器、`utils/http_client.py`（或接线）、compose `REDIS_URL`；`on_event`→lifespan（13 处一次改完）；VK 预算 est_cost 按模型价目表预填（`model_prices` 表已在）。

---

## 5. 非商自用裁剪原则（明确不做什么）

| 不做 | 理由 | 替代 |
|---|---|---|
| K8s / 微服务重构 / 多租户 | 路线图 v1.1/v2.0 过期项，个人场景纯负债 | 单 NAS compose + systemd timer |
| 内部 mTLS 全网状 | 文档自评 P2 纵深项；Tailscale 已提供设备身份层 | 保持 Token 认证 + Tailscale 边界 |
| 网关双活/第二副本 | NAS 整机故障概率低、重建剧本已有 | OPS-RECOVERY 演练每年一次 + 备份异地 |
| 模型权重第三副本 | 数十 GB 级，成本失衡 | 双端就位 + sha256 + 可再下载清单 |
| 蓝绿部署全自动 | Canary + drain 已覆盖个人场景 | 保持半自动 canary-manage |
| Alembic 全量迁移框架 | 一人维护成本>收益 | schema_migrations 注册制幂等 SQL（R-6） |
| 观测数据异地备份 | 15d/31d 丢失可容忍 | 靠告警补偿（O-2 后成立） |

**裁剪后的"终极完善"定义**：公网三能力 + Registry + Canary（信号真通）+ 备份可恢复 + 告警可达人 + 部署链不依赖任何一台"可能关机的 Mac" + 密钥零明文 + 文档宣称=实况。满足即封版。

---

## 6. 验收总清单

```text
止血（当天）
[ ] 旧 Key sk-d632e9… 已吊销，请求返回 401
[ ] 新 Key 仅存于 NAS .env / GitHub secret，docs/ 与 git 历史 grep 零命中
[ ] My151001 与 ECS yyc3_33/yyc3_33 凭据已清洗、ECS 已改密
[ ] 家族十应用 .env 的 0379 Key 已同步，全家健康检查绿
[ ] Alertmanager 真实通道，测试告警 1 分钟内到手机
[ ] PG15 每日备份 timer 运行，pg_restore --list 校验通过，异机副本存在
转正（本周）
[ ] Registry ready≥4，health-full.sh 17/17
[ ] SSOT/README 状态数字=实况
[ ] CHANGELOG 定版 v2.4.0，README 徽章同步
代码级 P0（1-2 周）
[ ] canary 推理失败→2min/5 次→自动回退，单测锁定
[ ] shadow_fire 修复（或显式关停），Grafana 有 shadow 序列
[ ] REGISTRY_HEARTBEAT_TOKEN 缺省即拒绝，example 已补
[ ] 限流返回 429（实测+测试锁定）；X-User-ID 键改认证身份
[ ] NAS Dockerfile 双源消灭，空目录全量重建成功
加固（3-4 周）
[ ] NAS 三个 systemd timer：备份/部署跟随/周检
[ ] 上游 base_url 校验：http/https only + 私网拦截（可配开关）
[ ] /metrics /health /docs 不再公网裸奔
[ ] request-id + 访问日志进 Loki；embedding 有超时；上传有上限
[ ] 六服务资源限额就位；redis healthcheck 修真
[ ] schema_migrations 注册制 + NAS PG 换 pgvector 镜像，002 四表复活
[ ] Makefile/退役配置全部指向正确或标注 RETIRED；Traefik 配置入仓
收敛（4-6 周）
[ ] coverage≥50 / mypy 增量制 / lock 被消费
[ ] e2e 单框架进 CI，另一框架归档
[ ] README/SSOT/变量清单全部对齐实测
[ ] 死代码四件清零；on_event→lifespan
```

---

## 附录 A · 与十应用家族的联动

- 家族侧记忆基线"唯一阻塞=0379-World API Key"：**本指导 O-1 轮换 Key 时必须与家族同步**（yyc3-45/yyc3-22 的 `~/YYC3-APPS` 各应用 .env、以及 E1/E2 实施方案中的 Registry 管控/Canary 切换台对 `/registry/v1/*` 的消费凭据）。
- 家族 gateway(:3627) 与本仓上游池共享"上游健康"语义：本指导 R-2 的 SSRF 防线建议作为家族侧同款范式推广（对齐生成前安全约束：仅 http/https + host 校验拒绝 loopback/私有/保留地址）。
- `health-full.sh` ready≥4 铁门槛是家族"0379 真源可用"的判据源——T-1 未完成前，家族侧应把 0379 通道视作降级态（ready=2 仅核心可用）。

## 附录 B · 关键文件索引（修复时直取）

| 主题 | 文件 |
|---|---|
| 请求链路/降级/Canary 接线点 | `core/api/api/chat.py`（:315 canary_route、:334 唯一失败上报、:440 sync、:664 stream、:725 sse） |
| 上游池/熔断/多 Key | `core/api/services/upstream_registry.py`（:180 select、:76 api_key、:368 registry） |
| Shadow（待修） | `core/api/services/model_registry_svc.py:1310-1339` |
| 心跳认证（fail-open 待改） | `core/api/api/model_registry.py:272-286` |
| 限流 | `core/api/middleware/rate_limit.py:184-244` |
| 生产栈 | `deploy/nas/docker-compose.nas.yml`、`deploy/nas/Dockerfile`（待回填）、`deploy/nas/auto-deploy.sh`、`deploy/nas/OPS-RECOVERY.md` |
| 告警 | `deploy/nas/alertmanager.yml:26`、`deploy/nas/prometheus-rules/*.yml`、`deploy/nas/seed-monitoring.sh` |
| 备份（待建） | 新 `core/scripts/backup_gateway_pg.sh`；旧 `core/scripts/yyc3_db_backup.sh`（凭据清洗） |
| 自检/灰度工具 | `scripts/health-full.sh`、`scripts/canary-manage.sh`、`deploy/nas/smoke-test.sh` |
| 终审事实源 | `docs/架构与部署/API全链路闭环文档.md` §十二、`docs/0379-world-yyc3-expert-20261005a/03·04` |
