/**
 * @file: routes.ts
 * @description: YYC³ CloudPivot Intelli-Matrix · 监控中心 路由表 — React.lazy 按需加载 + RBAC 门卫
 * @author: YanYuCloudCube Team
 * @version: v1.1.0
 * @created: 2026-10-06
 * @updated: 2026-10-07
 * @status: active
 * @tags: [monitor], [routes]
 * @trace_id: YYC3-monitor-routes-20261006-001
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
//  懒加载页面 — 监控中心域
// ============================================================
const DataMonitoring = lazy(() =>
  import("./modules/monitor/DataMonitoring").then((m) => ({ default: m.DataMonitoring })),
);
const PatrolDashboard = lazy(() =>
  import("./modules/monitor/PatrolDashboard").then((m) => ({ default: m.PatrolDashboard })),
);
const AlertRulesPanel = lazy(() =>
  import("./modules/monitor/AlertRulesPanel").then((m) => ({ default: m.AlertRulesPanel })),
);
const FollowUpPanel = lazy(() =>
  import("./modules/monitor/FollowUpPanel").then((m) => ({ default: m.FollowUpPanel })),
);
const FollowUpManager = lazy(() =>
  import("./modules/monitor/FollowUpManager").then((m) => ({ default: m.FollowUpManager })),
);
const AISuggestionPanel = lazy(() =>
  import("./modules/monitor/AISuggestionPanel").then((m) => ({ default: m.AISuggestionPanel })),
);
const SDKChatPanel = lazy(() =>
  import("./modules/monitor/SDKChatPanel").then((m) => ({ default: m.SDKChatPanel })),
);
const ConnectionMonitorPanel = lazy(() =>
  import("./modules/ops/ConnectionMonitorPanel").then((m) => ({ default: m.ConnectionMonitorPanel })),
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
const DataMonitoringPage = withSuspense(DataMonitoring, "DataMonitoring");
const PatrolDashboardPage = withSuspense(PatrolDashboard, "PatrolDashboard");
const AlertRulesPanelPage = withSuspense(AlertRulesPanel, "AlertRulesPanel");
const FollowUpPanelPage = withSuspense(FollowUpPanel, "FollowUpPanel");
const FollowUpManagerPage = withSuspense(FollowUpManager, "FollowUpManager");
const AISuggestionPanelPage = withSuspense(AISuggestionPanel, "AISuggestionPanel");
const SDKChatPanelPage = withSuspense(SDKChatPanel, "SDKChatPanel");
const ConnectionMonitorPanelPage = withSuspense(ConnectionMonitorPanel, "ConnectionMonitorPanel");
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
      { index: true, element: <RequirePermission><DataMonitoringPage /></RequirePermission> },
      { path: "patrol", element: <RequirePermission><PatrolDashboardPage /></RequirePermission> },
      { path: "alerts", element: <RequirePermission><AlertRulesPanelPage /></RequirePermission> },
      { path: "follow-up", element: <RequirePermission><FollowUpPanelPage /></RequirePermission> },
      { path: "follow-up-manager", element: <RequirePermission><FollowUpManagerPage /></RequirePermission> },
      { path: "ai", element: <RequirePermission><AISuggestionPanelPage /></RequirePermission> },
      { path: "sdk-chat", element: <RequirePermission><SDKChatPanelPage /></RequirePermission> },
      { path: "connection-monitor", element: <RequirePermission><ConnectionMonitorPanelPage /></RequirePermission> },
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
