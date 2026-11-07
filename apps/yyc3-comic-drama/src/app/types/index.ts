/**
 * @file: index.ts
 * @description: YYC³ 全局类型 barrel re-export — 所有消费者从此文件导入
 * @author: YanYuCloudCube Team
 * @version: v2.1.0
 * @created: 2026-02-26
 * @updated: 2026-11-07
 * @status: active
 * @tags: [types],[barrel],[re-export]
 *
 * @brief: 纯 barrel 文件，所有类型定义已拆分至领域独立文件
 * @note: P2 Stage-B 起源文件切至 @yyc3/shared 与 @yyc3/database 包；ai-family 本地类型块与 ui-types / sdk-types 裁决篮件留本地
 */

// ── AI Family (已迁移至独立模块) ──
export type {
  MemberPresenceStatus,
  MemberPersonality,
  MemberStats,
  MemberModelBinding,
  MemberVoiceProfile,
  FamilyMemberId,
  UnifiedFamilyMember,
  MessageContentType,
  MessagePriority,
  MessageDeliveryStatus,
  UnifiedFamilyMessage,
  FamilyConversation,
} from "../modules/ai-family/types";

// ── Foundation ──
export type { BaseSeverity } from "@yyc3/shared/types/common-types";

// ── Auth ──
export type { UserRole, AppUser, AppSession, AuthContextValue } from "@yyc3/shared/types/auth-types";

// ── Node & Cluster ──
export type { NodeStatusType, NodeData, NodeStatusRecord } from "@yyc3/shared/types/node-types";
export { toNodeData } from "@yyc3/shared/types/node-types";

// ── Model & Agent ──
export type {
  ModelTier, Model, Agent,
  InferenceStatus, InferenceLog, ModelStats,
} from "@yyc3/shared/types/model-agent-types";

// ── WebSocket ──
export type {
  ConnectionState, AlertLevel, AlertData,
  ThroughputPoint, SystemStats, WSMessage, WebSocketDataState,
} from "@yyc3/shared/types/websocket-types";

// ── Network & API ──
export type {
  NetworkInterface, NetworkMode, NetworkConfig,
  TestStatus, ConnectionTestResult, NetworkConfigState,
  APIEndpoints,
} from "@yyc3/shared/types/network-types";

// ── Sync ──
export type {
  SyncItemType, SyncItem, SyncQueueStats, SyncProcessResult,
} from "@yyc3/shared/types/sync-types";

// ── Error ──
export type {
  ErrorCategory, ErrorSeverity, AppError, ErrorStats,
} from "@yyc3/shared/types/error-types";

// ── Layout ──
export type {
  Breakpoint, ViewState, ErrorBoundaryLevel,
} from "@yyc3/shared/types/layout-types";

// ── UI Components ──
export type {
  ChatMessage, CommandCategory, BeforeInstallPromptEvent,
  KeyboardShortcut, CommandPaletteItem, RegisteredShortcut,
  TerminalHistoryEntry, IDEPanelTab,
  SWStatus, CacheEntry, PWAState,
} from "./ui-types";

// ── Follow-up ──
export type {
  FollowUpSeverity, FollowUpStatus,
  ChainEventType, ChainEvent,
  FollowUpItem, QuickAction,
} from "@yyc3/shared/types/followup-types";

// ── Operation Center ──
export type {
  OperationCategoryType, OperationCategoryMeta, OperationStatus,
  OperationItem, OperationTemplateItem, OperationLogEntry, LogFilterType,
} from "@yyc3/shared/types/operation-types";

// ── File System & Logs ──
export type {
  FileItemType, FileItem, LogLevel, LogEntry,
  ReportType, ReportFormat, ReportConfig, ReportResult,
  RecentFile,
} from "@yyc3/shared/types/filesystem-types";

// ── Service Loop ──
export type {
  LoopStage, StageStatus, StageResult, LoopRun,
  DataFlowNodeType, DataFlowEdge,
  StageMeta, DataFlowNode,
} from "@yyc3/shared/types/service-loop-types";

// ── AI Analysis ──
export type {
  AnomalyPatternType, PatternSeverity,
  DetectedPattern, AIRecommendation, AIAnalysisResult,
} from "@yyc3/shared/types/ai-analysis-types";

// ── i18n ──
export type { Locale, LocaleInfo, I18nContextValue } from "@yyc3/shared/types/i18n-types";

// ── Model Provider ──
export type {
  ModelProviderId, ModelProviderDef, ConfiguredModel,
  OllamaModel, OllamaTagsResponse,
} from "@yyc3/shared/types/model-provider-types";

// ── SDK ──
export type {
  SDKConnectionStatus, ChatRole, ChatSession,
  SDKCapability, SDKUsageStats, SDKProviderCapabilities,
  SDKChatRequest, SDKChatResponse,
} from "./sdk-types";

// ── Inference ──
export type {
  InferenceBackendType, ModelLoadProgress, InferenceConfig,
  InferenceBackendStatus, GPUDeviceInfo, WebGPUPreset,
} from "@yyc3/shared/types/inference-types";

// ── Host File System ──
export type { HostFileEntry, FileVersion, HostFSState } from "@yyc3/shared/types/host-fs-types";

// ── Database ──
export type {
  DatabaseType, DBConnectionStatus, DBConnection,
  DBTable, DBColumn, QueryResult, DBBackup,
  SQLTemplate,
  ChangeType, EditableCellChange, CommittedChange,
} from "@yyc3/database/database-types";
export { toConnectionInfo, toDBConnection } from "@yyc3/database/database-types";

// ── Patrol ──
export type {
  PatrolStatus, CheckStatus, PatrolInterval,
  PatrolCheckItem, PatrolResult, PatrolSchedule,
} from "@yyc3/shared/types/patrol-types";

// ── Security Monitor ──
export type {
  SecurityTab, ScanStatus, RiskLevel, VitalRating,
  CSPResult, CookieResult, SensitiveDataResult,
  ResourceEntry, PerformanceResult, MemoryResult,
  WebVital, DeviceInfo, NetworkInfo,
  BrowserFeature, BrowserInfo,
  StorageUsage, DataManagementState, SecurityMonitorState,
} from "@yyc3/shared/types/security-types";

// ── Alert Rules ──
export type {
  AlertSeverity, AlertMetric, AlertCondition, EscalationLevel,
  AlertThreshold, EscalationPolicy, AlertRule, AlertEvent,
  AlertRulesOptions,
} from "@yyc3/shared/types/alert-rules-types";

// ── Report Export ──
export type {
  ExportReportType, ExportFormat, TimeRange,
  ReportMetric, PerformanceSnapshot, SecuritySnapshot,
  ReportData, ReportHistoryEntry,
} from "@yyc3/shared/types/report-export-types";

// ── AI Diagnostic ──
export type {
  DiagnosticStatus, PatternType, ConfidenceLevel, ActionPriority,
  DiagnosticPattern, AnomalyRecord, SuggestedAction, PredictiveForecast,
  DiagnosticSession, WsNodeSnapshot, DiagnosticsOptions,
  DiagnosticHistoryEntry, DiagnosticView,
} from "@yyc3/shared/types/diagnostic-types";

// ── Storage Infrastructure ──
export type {
  StorageType, StorageConfig, StorageStatus,
  OfflineQueueItem, SyncData, StorageEvent,
  StoreName, StorageChangeEvent,
} from "@yyc3/database/storage";

// ── Design System ──
export type {
  ColorToken, TypographyToken, SpacingToken, ShadowToken, AnimationToken,
  StatusDef, ComponentEntry, InteractionSpec,
  ChapterStatus, ChapterReview, ProjectStats, AcceptanceItem,
} from "@yyc3/shared/types/design-system-types";

// ── Dashboard ──
export type {
  ModelPerfEntry, ModelDistEntry, RecentOpEntry, RadarEntry,
  StoredLogEntry, DeployedModel, WifiNetwork, UserRecord,
  WifiAutoReconnectSettings, FollowUpRecord,
} from "@yyc3/shared/types/dashboard-types";
