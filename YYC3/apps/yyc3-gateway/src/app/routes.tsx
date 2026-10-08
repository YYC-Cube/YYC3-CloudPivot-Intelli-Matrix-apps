/**
 * @file: routes.ts
 * @description: YYC³ Gateway · 0379-World 控制台 路由表 — React.lazy 按需加载 + RBAC 门卫
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @updated: 2026-10-07
 * @status: active
 * @tags: [gateway], [routes]
 * @trace_id: YYC3-gateway-routes-20261007-001
 */

import { lazy, Suspense, type ComponentType } from "react";
import { createHashRouter } from "react-router";
import { ErrorBoundary } from "./modules/shared/ErrorBoundary";
import { Layout } from "./modules/shared/Layout";
import { RequirePermission } from "./modules/shared/RequirePermission";
import { NotFound } from "./modules/shared/NotFound";

// ============================================================
//  Loading 占位组件
// ============================================================

function RouteLoadingFallback() {
  return (
    <div className="flex items-center justify-center h-[60vh]">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 border-2 border-[#00ff88] border-t-transparent rounded-full animate-spin" />
        <span className="text-[#00ff88]/60 text-sm">加载中...</span>
      </div>
    </div>
  );
}

function withSuspense<T extends object>(
  LazyComponent: ComponentType<T>,
  source?: string,
): ComponentType<T> {
  return function Suspensed(props: T) {
    return (
      <ErrorBoundary level="module" source={source || LazyComponent.displayName || "Route"}>
        <Suspense fallback={<RouteLoadingFallback />}>
          <LazyComponent {...props} />
        </Suspense>
      </ErrorBoundary>
    );
  };
}

// ============================================================
//  懒加载页面 — Gateway 网关控制台域
// ============================================================
const GatewayOverview = lazy(() =>
  import("./modules/gateway/GatewayOverview").then((m) => ({ default: m.GatewayOverview })),
);
const ModelRegistry = lazy(() =>
  import("./modules/gateway/ModelRegistry").then((m) => ({ default: m.ModelRegistry })),
);
const TrafficMetrics = lazy(() =>
  import("./modules/gateway/TrafficMetrics").then((m) => ({ default: m.TrafficMetrics })),
);
const Playground = lazy(() =>
  import("./modules/gateway/Playground").then((m) => ({ default: m.Playground })),
);
const EmbeddingLab = lazy(() =>
  import("./modules/gateway/EmbeddingLab").then((m) => ({ default: m.EmbeddingLab })),
);
const KnowledgeBase = lazy(() =>
  import("./modules/gateway/KnowledgeBase").then((m) => ({ default: m.KnowledgeBase })),
);
const CanaryBoard = lazy(() =>
  import("./modules/gateway/CanaryBoard").then((m) => ({ default: m.CanaryBoard })),
);
const GatewayKeysPanel = lazy(() =>
  import("./modules/gateway/GatewayKeysPanel").then((m) => ({ default: m.GatewayKeysPanel })),
);
const PrometheusPage = lazy(() =>
  import("./modules/monitor/PrometheusPage").then((m) => ({ default: m.PrometheusPage })),
);

// ============================================================
//  懒加载页面 — 系统管理组（最小集 + 监控增强项）
// ============================================================
const SystemSettings = lazy(() =>
  import("./modules/admin/SystemSettings").then((m) => ({ default: m.SystemSettings })),
);
const UserManagement = lazy(() =>
  import("./modules/admin/UserManagement").then((m) => ({ default: m.UserManagement })),
);
const ThemeCustomizer = lazy(() =>
  import("./modules/dev/ThemeCustomizer").then((m) => ({ default: m.ThemeCustomizer })),
);
const PerformanceMonitor = lazy(() =>
  import("./modules/admin/PerformanceMonitor").then((m) => ({ default: m.PerformanceMonitor })),
);
const RbacPolicyPage = lazy(() =>
  import("./modules/admin/RbacPolicyPage").then((m) => ({ default: m.RbacPolicyPage })),
);

//RBAC 门卫包裹的页面组件（withSuspense 产物，一处定义复用于路由表）
const GatewayOverviewPage = withSuspense(GatewayOverview, "GatewayOverview");
const ModelRegistryPage = withSuspense(ModelRegistry, "ModelRegistry");
const TrafficMetricsPage = withSuspense(TrafficMetrics, "TrafficMetrics");
const AiMatrixPage = lazy(() =>
  import("./modules/aiconsole/ModelProviderPanel").then((m) => ({ default: m.ModelProviderPanel }))
);
const AiAssistPage = lazy(() =>
  import("./modules/aiconsole/AISuggestionPanel").then((m) => ({ default: m.AISuggestionPanel }))
);
const AiDiagnosisPage = lazy(() =>
  import("./modules/aiconsole/AIDiagnostics").then((m) => ({ default: m.AIDiagnostics }))
);
const McpMarketPage = lazy(() =>
  import("./modules/gateway/McpMarketPage").then((m) => ({ default: m.McpMarketPage })),
);
const PlaygroundPage = withSuspense(Playground, "Playground");
const EmbeddingLabPage = withSuspense(EmbeddingLab, "EmbeddingLab");
const KnowledgeBasePage = withSuspense(KnowledgeBase, "KnowledgeBase");
const CanaryBoardPage = withSuspense(CanaryBoard, "CanaryBoard");
const GatewayKeysPage = withSuspense(GatewayKeysPanel, "GatewayKeysPanel");
const PrometheusPageRouted = withSuspense(PrometheusPage, "PrometheusPage");
const SystemSettingsPage = withSuspense(SystemSettings, "SystemSettings");
const UserManagementPage = withSuspense(UserManagement, "UserManagement");
const ThemeCustomizerPage = withSuspense(ThemeCustomizer, "ThemeCustomizer");
const PerformanceMonitorPage = withSuspense(PerformanceMonitor, "PerformanceMonitor");
const RbacPolicyPageRouted = withSuspense(RbacPolicyPage, "RbacPolicyPage");

// ============================================================
//  路由表 — 默认路由即数据监控首页（全部业务路由挂 RBAC 门卫）
// ============================================================

export const router = createHashRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, element: <RequirePermission><GatewayOverviewPage /></RequirePermission> },
      { path: "models", element: <RequirePermission><ModelRegistryPage /></RequirePermission> },
      { path: "traffic", element: <RequirePermission><TrafficMetricsPage /></RequirePermission> },
      { path: "mcp", element: <RequirePermission><McpMarketPage /></RequirePermission> },
      { path: "matrix", element: <RequirePermission><AiMatrixPage /></RequirePermission> },
      { path: "ai", element: <RequirePermission><AiAssistPage /></RequirePermission> },
      { path: "ai-diagnosis", element: <RequirePermission><AiDiagnosisPage /></RequirePermission> },
      { path: "playground", element: <RequirePermission><PlaygroundPage /></RequirePermission> },
      { path: "embeddings", element: <RequirePermission><EmbeddingLabPage /></RequirePermission> },
      { path: "knowledge", element: <RequirePermission><KnowledgeBasePage /></RequirePermission> },
      { path: "canary", element: <RequirePermission><CanaryBoardPage /></RequirePermission> },
      { path: "keys", element: <RequirePermission><GatewayKeysPage /></RequirePermission> },
      { path: "prometheus", element: <RequirePermission><PrometheusPageRouted /></RequirePermission> },
      { path: "settings", element: <RequirePermission><SystemSettingsPage /></RequirePermission> },
      { path: "users", element: <RequirePermission><UserManagementPage /></RequirePermission> },
      { path: "rbac", element: <RequirePermission><RbacPolicyPageRouted /></RequirePermission> },
      { path: "theme", element: <RequirePermission><ThemeCustomizerPage /></RequirePermission> },
      { path: "performance", element: <RequirePermission><PerformanceMonitorPage /></RequirePermission> },
      { path: "*", Component: NotFound },
    ],
  },
]);
