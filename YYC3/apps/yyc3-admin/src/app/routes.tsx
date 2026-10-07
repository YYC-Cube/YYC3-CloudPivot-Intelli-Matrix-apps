/**
 * @file: routes.ts
 * @description: YYC³ Admin · 系统管理 路由表 — React.lazy 按需加载（全量管理后台）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @updated: 2026-10-06
 * @status: active
 * @tags: [admin], [routes]
 * @trace_id: YYC3-admin-routes-20261006-001
 */

import { lazy, Suspense, type ComponentType } from "react";
import { Navigate, createHashRouter } from "react-router";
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
//  首屏路由 — 静态导入（立即需要）
// ============================================================

// Layout, NotFound — 已在顶部静态导入

// ============================================================
//  按需加载路由 — React.lazy()
// ============================================================

const UserManagement = lazy(() =>
  import("./modules/admin/UserManagement").then((m) => ({ default: m.UserManagement })),
);
const SystemSettings = lazy(() =>
  import("./modules/admin/SystemSettings").then((m) => ({ default: m.SystemSettings })),
);
const UnifiedSettingsPanel = lazy(() =>
  import("./modules/admin/UnifiedSettingsPanel").then((m) => ({ default: m.UnifiedSettingsPanel })),
);
const OperationAudit = lazy(() =>
  import("./modules/admin/OperationAudit").then((m) => ({ default: m.OperationAudit })),
);
const SecurityMonitor = lazy(() =>
  import("./modules/admin/SecurityMonitor").then((m) => ({ default: m.SecurityMonitor })),
);
const ConfigCenter = lazy(() =>
  import("./modules/admin/ConfigCenter").then((m) => ({ default: m.ConfigCenter })),
);
const VariableCenter = lazy(() =>
  import("./modules/admin/VariableCenter").then((m) => ({ default: m.VariableCenter })),
);
const EnvConfigEditor = lazy(() =>
  import("./modules/admin/EnvConfigEditor").then((m) => ({ default: m.EnvConfigEditor })),
);
const DataEditorPanel = lazy(() =>
  import("./modules/admin/DataEditorPanel").then((m) => ({ default: m.DataEditorPanel })),
);
const PerformanceMonitor = lazy(() =>
  import("./modules/admin/PerformanceMonitor").then((m) => ({ default: m.PerformanceMonitor })),
);
const PWAStatusPanel = lazy(() =>
  import("./modules/admin/PWAStatusPanel").then((m) => ({ default: m.PWAStatusPanel })),
);
const StorageManager = lazy(() =>
  import("./modules/admin/StorageManager").then((m) => ({ default: m.StorageManager })),
);
const ThemeCustomizer = lazy(() =>
  import("./modules/dev/ThemeCustomizer").then((m) => ({ default: m.ThemeCustomizer })),
);
const RbacCenter = lazy(() =>
  import("./modules/admin/RbacCenter").then((m) => ({ default: m.RbacCenter })),
);

//RBAC 门卫包裹的页面组件（withSuspense 产物，一处定义复用于路由表）
const UnifiedSettingsPage = withSuspense(UnifiedSettingsPanel, "UnifiedSettingsPanel");
const UserManagementPage = withSuspense(UserManagement, "UserManagement");
const SystemSettingsPage = withSuspense(SystemSettings, "SystemSettings");
const OperationAuditPage = withSuspense(OperationAudit, "OperationAudit");
const SecurityMonitorPage = withSuspense(SecurityMonitor, "SecurityMonitor");
const ConfigCenterPage = withSuspense(ConfigCenter, "ConfigCenter");
const VariableCenterPage = withSuspense(VariableCenter, "VariableCenter");
const EnvConfigEditorPage = withSuspense(EnvConfigEditor, "EnvConfigEditor");
const DataEditorPanelPage = withSuspense(DataEditorPanel, "DataEditorPanel");
const PerformanceMonitorPage = withSuspense(PerformanceMonitor, "PerformanceMonitor");
const PWAStatusPanelPage = withSuspense(PWAStatusPanel, "PWAStatusPanel");
const StorageManagerPage = withSuspense(StorageManager, "StorageManager");
const ThemeCustomizerPage = withSuspense(ThemeCustomizer, "ThemeCustomizer");
const RbacCenterPage = withSuspense(RbacCenter, "RbacCenter");

// ============================================================
//  路由表
// ============================================================

export const router = createHashRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, element: <Navigate to="/unified-settings" replace /> },
      { path: "unified-settings", element: <RequirePermission><UnifiedSettingsPage /></RequirePermission> },
      { path: "users", element: <RequirePermission><UserManagementPage /></RequirePermission> },
      { path: "settings", element: <RequirePermission><SystemSettingsPage /></RequirePermission> },
      { path: "audit", element: <RequirePermission><OperationAuditPage /></RequirePermission> },
      { path: "security", element: <RequirePermission><SecurityMonitorPage /></RequirePermission> },
      { path: "config-center", element: <RequirePermission><ConfigCenterPage /></RequirePermission> },
      { path: "variables", element: <RequirePermission><VariableCenterPage /></RequirePermission> },
      { path: "env-config", element: <RequirePermission><EnvConfigEditorPage /></RequirePermission> },
      { path: "data-editor", element: <RequirePermission><DataEditorPanelPage /></RequirePermission> },
      { path: "performance", element: <RequirePermission><PerformanceMonitorPage /></RequirePermission> },
      { path: "pwa", element: <RequirePermission><PWAStatusPanelPage /></RequirePermission> },
      { path: "storage", element: <RequirePermission><StorageManagerPage /></RequirePermission> },
      { path: "theme", element: <RequirePermission><ThemeCustomizerPage /></RequirePermission> },
      { path: "rbac", element: <RequirePermission><RbacCenterPage /></RequirePermission> },
      { path: "*", Component: NotFound },
    ],
  },
]);
