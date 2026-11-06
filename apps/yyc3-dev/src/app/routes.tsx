/**
 * @file: routes.ts
 * @description: YYC³ IDE · 开发者工作站 路由表 — React.lazy 按需加载
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @updated: 2026-10-06
 * @status: active
 * @tags: [dev], [routes]
 * @trace_id: YYC3-dev-routes-20261006-001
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
//  首屏路由 — 静态导入（立即需要）
// ============================================================

// Layout, NotFound — 已在顶部静态导入

// ============================================================
//  按需加载路由 — React.lazy()
// ============================================================

const IDEPanel = lazy(() =>
  import("./modules/dev/IDEPanel").then((m) => ({ default: m.IDEPanel })),
);
const CLITerminal = lazy(() =>
  import("./modules/dev/CLITerminal").then((m) => ({ default: m.CLITerminal })),
);
const ThemeCustomizer = lazy(() =>
  import("./modules/dev/ThemeCustomizer").then((m) => ({ default: m.ThemeCustomizer })),
);
const DesignSystemPage = lazy(() =>
  import("./modules/dev/design-system/DesignSystemPage").then((m) => ({ default: m.DesignSystemPage })),
);
const DevGuidePage = lazy(() =>
  import("./modules/dev/DevGuidePage").then((m) => ({ default: m.DevGuidePage })),
);
const ArchitectureAudit = lazy(() =>
  import("./modules/dev/ArchitectureAudit").then((m) => ({ default: m.ArchitectureAudit })),
);
const RefactoringReport = lazy(() =>
  import("./modules/dev/RefactoringReport").then((m) => ({ default: m.RefactoringReport })),
);
const AgentPanel = lazy(() =>
  import("./modules/dev/agent/AgentPanel").then((m) => ({ default: m.AgentPanel })),
);

// ── 系统管理组（最小集 + 开发者增强项）──
const SystemSettings = lazy(() =>
  import("./modules/admin/SystemSettings").then((m) => ({ default: m.SystemSettings })),
);
const UserManagement = lazy(() =>
  import("./modules/admin/UserManagement").then((m) => ({ default: m.UserManagement })),
);
const ConfigCenter = lazy(() =>
  import("./modules/admin/ConfigCenter").then((m) => ({ default: m.ConfigCenter })),
);
const VariableCenter = lazy(() =>
  import("./modules/admin/VariableCenter").then((m) => ({ default: m.VariableCenter })),
);
const RbacPolicyPage = lazy(() =>
  import("./modules/admin/RbacPolicyPage").then((m) => ({ default: m.RbacPolicyPage })),
);

// RBAC 门卫包裹的页面组件（withSuspense 产物，一处定义复用于路由表）
const IDEPanelPage = withSuspense(IDEPanel, "IDEPanel");
const CLITerminalPage = withSuspense(CLITerminal, "CLITerminal");
const ThemeCustomizerPage = withSuspense(ThemeCustomizer, "ThemeCustomizer");
const DesignSystemPageEntry = withSuspense(DesignSystemPage, "DesignSystemPage");
const DevGuidePageEntry = withSuspense(DevGuidePage, "DevGuidePage");
const ArchitectureAuditPage = withSuspense(ArchitectureAudit, "ArchitectureAudit");
const RefactoringReportPage = withSuspense(RefactoringReport, "RefactoringReport");
const AgentPanelPage = withSuspense(AgentPanel, "AgentPanel");
const SystemSettingsPage = withSuspense(SystemSettings, "SystemSettings");
const UserManagementPage = withSuspense(UserManagement, "UserManagement");
const ConfigCenterPage = withSuspense(ConfigCenter, "ConfigCenter");
const VariableCenterPage = withSuspense(VariableCenter, "VariableCenter");
const RbacPolicyPageView = withSuspense(RbacPolicyPage, "RbacPolicyPage");

// ============================================================
//  路由表
// ============================================================

export const router = createHashRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, element: <RequirePermission><IDEPanelPage /></RequirePermission> },
      { path: "ide", element: <RequirePermission><IDEPanelPage /></RequirePermission> },
      { path: "terminal", element: <RequirePermission><CLITerminalPage /></RequirePermission> },
      { path: "theme", element: <RequirePermission><ThemeCustomizerPage /></RequirePermission> },
      { path: "design-system", element: <RequirePermission><DesignSystemPageEntry /></RequirePermission> },
      { path: "dev-guide", element: <RequirePermission><DevGuidePageEntry /></RequirePermission> },
      { path: "architecture", element: <RequirePermission><ArchitectureAuditPage /></RequirePermission> },
      { path: "refactoring", element: <RequirePermission><RefactoringReportPage /></RequirePermission> },
      { path: "agent", element: <RequirePermission><AgentPanelPage /></RequirePermission> },
      { path: "settings", element: <RequirePermission><SystemSettingsPage /></RequirePermission> },
      { path: "users", element: <RequirePermission><UserManagementPage /></RequirePermission> },
      { path: "config-center", element: <RequirePermission><ConfigCenterPage /></RequirePermission> },
      { path: "variables", element: <RequirePermission><VariableCenterPage /></RequirePermission> },
      { path: "rbac", element: <RequirePermission><RbacPolicyPageView /></RequirePermission> },
      { path: "*", Component: NotFound },
    ],
  },
]);
