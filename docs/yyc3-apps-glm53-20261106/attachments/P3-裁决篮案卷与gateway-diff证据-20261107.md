# YYC³ Packages P3 · 裁决篮案卷与 gateway shared 漂移证据（2026-11-07）

> P3 前置闸门材料 · 所有者已裁决「工厂注入全量入包」（AskUserQuestion 实裁决）
> 前置：P2 Stage-B 十应用迁移完成（48de4d2，CI 12/12 run 42338048697）

## 一、裁决篮六件实测真相（P0「漂移」结论修正）

| 文件 | P0 估计 | 实测 | 真实差异 |
| ---- | ---- | ---- | ---- |
| env-config | 8 组漂移 | 8 组 | **仅 IDB_NAME 默认值 1 行**（且 gateway 组沿用 monitor 的 yyc3_monitor——历史复制错误实证） |
| api-config | 10 组漂移 | 10 组 | **仅 STORAGE_KEY 1 行**（yyc3:<app>:api_endpoints） |
| ui-types | 5 组漂移 | 5 组 | **仅 CommandCategory 联合类型 1 行**（命令面板类目 = UI 域配置） |
| validators | （未估） | **10/10 同源** | 无漂移；阻塞=ModelProviderDef 领域类型依赖（已在包内，内部相对导入即解） |
| ollama-url | （未估） | **10/10 同源** | 无漂移；阻塞=env-config 依赖 |
| sdk-types | （未估） | **10/10 同源** | 无漂移；阻塞=ui-types（ChatMessage）依赖 |

**结论修正**：P0 时代「漂移」实质 = 单值应用配置差异，非代码漂移。P0 报告审计口径按字节 md5 判组，未区分「值差异」与「逻辑差异」——后续审核（M1）应记取：md5 分组需辅以语义差异分析。

## 二、批准的处置方案（工厂注入 + 拆分）

1. **env-config 工厂**：`createEnvConfig({ idbName })` 返回全套公开 API（env/getEnvConfig/setEnvConfig/resetEnvConfig/exportEnvConfig/importEnvConfig/onEnvConfigChange）；ENV_STORAGE_KEY 维持 yyc3_env_config（各应用独立 origin 无碰撞）
2. **api-config 工厂**：`createApiConfig({ storageKey, getSharedChannel, captureError })`——DI 注入 broadcast-channel/error-handler（两者各 6 组真漂移 + 链式依赖 yyc3-storage/figma-error-filter，不入包），包零漂移依赖
3. **ui-types 拆分**：除 CommandCategory 外全部入包（sdk-types 的 ChatMessage 依赖随解）；CommandCategory 属 UI 域配置留应用侧
4. **validators/ollama-url/sdk-types**：同源直入包（validators 领域类型改内部相对导入；ollama-url 依赖新 env-config 工厂）
5. **应用侧**：env-config/api-config 各留 1 行配置壳（createEnvConfig({idbName:'yyc3_<app>'})），消费者 import 零变更；ui-types 留 re-export + CommandCategory 本地定义

## 三、gateway shared 19 文件 diff 证据（P0 闸门件）

| 文件 | vs admin 行差异 | 性质 |
| ---- | ---- | ---- |
| GlassCard / ErrorBoundary | **0 行（已同源）** | 历史收敛完成件 |
| Layout | 7 行 | 轻微 |
| CommandPalette | 26 行 | 轻微 |
| Sidebar | 64 行 | 中 |
| TopBar | 105 行 |  |
| AIAssistant | 96 行 |  |
| BottomNav | 102 行 | 重 |
| gateway 独有 | FadeIn.tsx / ai-assistant-config.ts | P0 已证 gateway 专属 |

裁决基线（P0 延后至此）：以 7 应用同源组为基准，gateway 适配差异逐文件裁决（专属逻辑 props 注入/通用增强入包）——**@yyc3/ui 启动时执行**。

## 四、sharp 受控升级（窗口已执行）

- sharp 0.34.5 → **0.35.5**（ai-family/comic-drama workspace overrides，传递依赖链 onnxruntime-node→transformers）
- 复验：双应用 3004+2630 用例全绿；commit 91cd998
- 遗留：真实图像工作流运行时验证随下次业务操作留档

## 五、实施排期（下一会话起）

1. 包侧实现：双工厂 + validators/ollama-url/sdk-types/ui-types(拆) 入包 + exports 更新（≈admin 试点规模）
2. admin 试点迁移（壳改造 + 删件 + 全绿）
3. 九应用复制（配方成熟）
4. 完成后裁决篮归零，drift 巡检清单同步缩减

---

## 变更记录

| 版本 | 日期 | 说明 | 作者 |
| ---- | ---- | ---- | ---- |
| v1.0.0 | 2026-11-07 | 初版：六件实测真相（P0 漂移结论修正）、工厂注入方案（所有者裁决）、gateway diff 证据、sharp 窗口执行、实施排期 | AI Tutor <GLM-5.3>（sess_f72ee779 会话组） |
