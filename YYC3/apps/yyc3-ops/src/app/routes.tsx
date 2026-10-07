/**
 * @file: routes.ts
 * @description: YYC³ Ops · 运维管理 路由表 — React.lazy 按需加载 + RBAC 门卫
 * @author: YanYuCloudCube Team
 * @version: v1.1.0
 * @created: 2026-10-06
 * @updated: 2026-10-07
 * @status: active
 * @tags: [ops], [routes]
 * @trace_id: YYC3-ops-routes-20261006-001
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
//  懒加载页面 — 运维管理域
// ============================================================
const OperationCenter = lazy(() =>
  import("./modules/ops/OperationCenter").then((m) => ({ default: m.OperationCenter })),
);
const LocalFileManager = lazy(() =>
  import("./modules/ops/LocalFileManager").then((m) => ({ default: m.LocalFileManager })),
);
const HostFileManager = lazy(() =>
  import("./modules/ops/HostFileManager").then((m) => ({ default: m.HostFileManager })),
);
const DatabaseManager = lazy(() =>
  import("./modules/ops/DatabaseManager").then((m) => ({ default: m.DatabaseManager })),
);
const DatabaseConnectionPanel = lazy(() =>
  import("./modules/ops/DatabaseConnectionPanel").then((m) => ({ default: m.DatabaseConnectionPanel })),
);
const ServiceLoopPanel = lazy(() =>
  import("./modules/ops/ServiceLoopPanel").then((m) => ({ default: m.ServiceLoopPanel })),
);
const ReportExporter = lazy(() =>
  import("./modules/ops/ReportExporter").then((m) => ({ default: m.ReportExporter })),
);
const ConfigExportCenter = lazy(() =>
  import("./modules/ops/ConfigExportCenter").then((m) => ({ default: m.ConfigExportCenter })),
);
const ServiceConnectionTest = lazy(() =>
  import("./modules/ops/ServiceConnectionTest").then((m) => ({ default: m.ServiceConnectionTest })),
);
const ConnectionMonitorPanel = lazy(() =>
  import("./modules/ops/ConnectionMonitorPanel").then((m) => ({ default: m.ConnectionMonitorPanel })),
);
const DockerPanel = lazy(() =>
  import("./modules/ops/DockerPanel").then((m) => ({ default: m.DockerPanel })),
);

// ============================================================
//  懒加载页面 — 系统管理组（最小集 + 运维增强项）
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
const OperationAudit = lazy(() =>
  import("./modules/admin/OperationAudit").then((m) => ({ default: m.OperationAudit })),
);
const StorageManager = lazy(() =>
  import("./modules/admin/StorageManager").then((m) => ({ default: m.StorageManager })),
);
const EnvConfigEditor = lazy(() =>
  import("./modules/admin/EnvConfigEditor").then((m) => ({ default: m.EnvConfigEditor })),
);
const RbacPolicyPage = lazy(() =>
  import("./modules/admin/RbacPolicyPage").then((m) => ({ default: m.RbacPolicyPage })),
);

//RBAC 门卫包裹的页面组件（withSuspense 产物，一处定义复用于路由表）
const OperationCenterPage = withSuspense(OperationCenter, "OperationCenter");
const LocalFileManagerPage = withSuspense(LocalFileManager, "LocalFileManager");
const HostFileManagerPage = withSuspense(HostFileManager, "HostFileManager");
const DatabaseManagerPage = withSuspense(DatabaseManager, "DatabaseManager");
const DatabaseConnectionPanelPage = withSuspense(DatabaseConnectionPanel, "DatabaseConnectionPanel");
const ServiceLoopPanelPage = withSuspense(ServiceLoopPanel, "ServiceLoopPanel");
const ReportExporterPage = withSuspense(ReportExporter, "ReportExporter");
const ConfigExportCenterPage = withSuspense(ConfigExportCenter, "ConfigExportCenter");
const ServiceConnectionTestPage = withSuspense(ServiceConnectionTest, "ServiceConnectionTest");
const ConnectionMonitorPanelPage = withSuspense(ConnectionMonitorPanel, "ConnectionMonitorPanel");
const DockerPanelPage = withSuspense(DockerPanel, "DockerPanel");
const SystemSettingsPage = withSuspense(SystemSettings, "SystemSettings");
const UserManagementPage = withSuspense(UserManagement, "UserManagement");
const ThemeCustomizerPage = withSuspense(ThemeCustomizer, "ThemeCustomizer");
const OperationAuditPage = withSuspense(OperationAudit, "OperationAudit");
const StorageManagerPage = withSuspense(StorageManager, "StorageManager");
const EnvConfigEditorPage = withSuspense(EnvConfigEditor, "EnvConfigEditor");
const RbacPolicyPageRouted = withSuspense(RbacPolicyPage, "RbacPolicyPage");

// ============================================================
//  路由表 — 默认路由即操作中心（全部业务路由挂 RBAC 门卫）
// ============================================================

export const router = createHashRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, element: <RequirePermission><OperationCenterPage /></RequirePermission> },
      { path: "operations", element: <RequirePermission><OperationCenterPage /></RequirePermission> },
      { path: "files", element: <RequirePermission><LocalFileManagerPage /></RequirePermission> },
      { path: "host-files", element: <RequirePermission><HostFileManagerPage /></RequirePermission> },
      { path: "database", element: <RequirePermission><DatabaseManagerPage /></RequirePermission> },
      { path: "db-connections", element: <RequirePermission><DatabaseConnectionPanelPage /></RequirePermission> },
      { path: "loop", element: <RequirePermission><ServiceLoopPanelPage /></RequirePermission> },
      { path: "reports", element: <RequirePermission><ReportExporterPage /></RequirePermission> },
      { path: "export-center", element: <RequirePermission><ConfigExportCenterPage /></RequirePermission> },
      { path: "connection-test", element: <RequirePermission><ServiceConnectionTestPage /></RequirePermission> },
      { path: "connection-monitor", element: <RequirePermission><ConnectionMonitorPanelPage /></RequirePermission> },
      { path: "docker", element: <RequirePermission><DockerPanelPage /></RequirePermission> },
      { path: "settings", element: <RequirePermission><SystemSettingsPage /></RequirePermission> },
      { path: "users", element: <RequirePermission><UserManagementPage /></RequirePermission> },
      { path: "theme", element: <RequirePermission><ThemeCustomizerPage /></RequirePermission> },
      { path: "audit", element: <RequirePermission><OperationAuditPage /></RequirePermission> },
      { path: "storage", element: <RequirePermission><StorageManagerPage /></RequirePermission> },
      { path: "env-config", element: <RequirePermission><EnvConfigEditorPage /></RequirePermission> },
      { path: "rbac", element: <RequirePermission><RbacPolicyPageRouted /></RequirePermission> },
      { path: "*", Component: NotFound },
    ],
  },
]);
