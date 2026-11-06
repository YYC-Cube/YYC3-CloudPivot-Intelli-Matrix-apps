# 0379-World 控制台 · 开发者文档

> 本文件为开发者接入指引；产品说明见同目录 [README.md](./README.md)。

## 源码仓库

- **远程仓库**：git@github.com:YYC-Cube/YYC3-CloudPivot-Intelli-Matrix-apps.git（**私有** · monorepo · 十应用同仓）
- **本应用路径**：`YYC3/apps/yyc3-gateway/`
- **当前基线**：`main @ 3f2c09a`
- 认证：SSH key（各开发机各自持钥并被授权；HTTPS 通道在部分网络不可用，统一走 SSH）

## 上游与来源

按 YYC-Cube/YYC3-0379-World（FastAPI 网关，生产 https://api.0379.world）设计的本地 Web 控制台；E1-E4 全序列（Registry/Canary/Playground/EmbeddingLab+KnowledgeBase/MCP 市场）

- **设计源头仓**：`YYC-Cube/YYC3-0379-World`（蓝本参考；本应用源码以本 monorepo 为唯一上游）

## 说明文档

| 文档 | 位置 |
|---|---|
| 产品说明 | [README.md](./README.md)（同目录） |
| 家族总纲（八要素方法论 · 附录 E 范式 1-31） | `YYC3/docs/YYC3-应用拆分-提示词闭环/YYC3-应用拆分-提示词核心闭环.md` |
| 全家族演进认证报告 | `YYC3/docs/YYC3-应用拆分-提示词闭环/审核报告/YYC3-全家族演进认证报告.md` |
| 未执行项活清单（接手必读） | `YYC3/docs/YYC3-远程三仓-独立应用建议/YYC3-十应用家族-未执行项及建议汇总.md` |
| 衔接文档（后续工作入口） | `YYC3/docs/YYC3-远程三仓-独立应用建议/YYC3-十应用家族-衔接文档.md` |

## 端口与常驻

| 环境 | 端口 | 方式 |
|---|---|---|
| 开发 | :3227 | `pnpm dev`（vite；端口被占自动递增避让，**冒烟以实起端口为准**） |
| 生产 | :3627 | launchd `com.yyc3.app.gateway.server` → `deploy/server.mjs` 托管 `dist/`（KeepAlive+RunAtLoad） |

## 快速开始

```bash
cd YYC3/apps/yyc3-gateway
pnpm install
pnpm dev        # 开发
pnpm test       # 测试（vitest）
pnpm build      # 生产构建 → dist/
```

## 家族约定

- 三级降级链：真连 → 样例（degraded 徽标）→ Mock；任何配置缺失回落默认值不报错
- `.env` 为可选覆盖层（仅 `VITE_YYC3_*` 被消费），缺失不影响运行；真实密钥不入库
- AI 浮窗助手为本应用必带项；品牌视觉统一 **YanYuCloud**；YYC³® / YanYuCloudCube® 为 YanYuCloudCube Team 注册商标

---
<div align="center">YYC³ Family · © 2026 YanYuCloudCube Team</div>
