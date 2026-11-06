/**
 * @file: routes.ts
 * @description: yyc3-ai-family 路由表 — AI 家庭域 + 系统管理组（React.lazy 按需加载）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @updated: 2026-10-06
 * @status: active
 * @tags: [ai-family], [routes]
 * @trace_id: YYC3-ai-family-routes-20261006-001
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
//  懒加载页面 — AI 家庭域
// ============================================================
const AIFamilyPage = lazy(() =>
  import("./modules/ai-family/AIFamilyPage").then((m) => ({ default: m.AIFamilyPage })),
);
const AIFamilyRouter = lazy(() =>
  import("./modules/ai-family/components/AIFamilyRouter").then((m) => ({ default: m.AIFamilyRouter })),
);

// ============================================================
//  懒加载页面 — 系统管理组（最小集 + 家庭增强项）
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
const StorageManager = lazy(() =>
  import("./modules/admin/StorageManager").then((m) => ({ default: m.StorageManager })),
);
const DataEditorPanel = lazy(() =>
  import("./modules/admin/DataEditorPanel").then((m) => ({ default: m.DataEditorPanel })),
);
const RbacPolicyPage = lazy(() =>
  import("./modules/admin/RbacPolicyPage").then((m) => ({ default: m.RbacPolicyPage })),
);

// RBAC 门卫包裹的页面组件（withSuspense 产物，一处定义复用于路由表）
const AIFamilyHomePage = withSuspense(AIFamilyPage, "AIFamilyPage");
const AIFamilySubpageRouter = withSuspense(AIFamilyRouter, "AIFamilyRouter");
const SystemSettingsPage = withSuspense(SystemSettings, "SystemSettings");
const UserManagementPage = withSuspense(UserManagement, "UserManagement");
const ThemeCustomizerPage = withSuspense(ThemeCustomizer, "ThemeCustomizer");
const StorageManagerPage = withSuspense(StorageManager, "StorageManager");
const DataEditorPanelPage = withSuspense(DataEditorPanel, "DataEditorPanel");
const RbacPolicyPageView = withSuspense(RbacPolicyPage, "RbacPolicyPage");

// ============================================================
//  路由表 — 默认路由重定向至 AI 家庭首页
// ============================================================

export const router = createHashRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, element: <Navigate to="/ai-family" replace /> },
      { path: "ai-family", element: <RequirePermission><AIFamilyHomePage /></RequirePermission> },
      { path: "ai-family/:subpage", element: <RequirePermission><AIFamilySubpageRouter /></RequirePermission> },
      { path: "settings", element: <RequirePermission><SystemSettingsPage /></RequirePermission> },
      { path: "users", element: <RequirePermission><UserManagementPage /></RequirePermission> },
      { path: "theme", element: <RequirePermission><ThemeCustomizerPage /></RequirePermission> },
      { path: "storage", element: <RequirePermission><StorageManagerPage /></RequirePermission> },
      { path: "data-editor", element: <RequirePermission><DataEditorPanelPage /></RequirePermission> },
      { path: "rbac", element: <RequirePermission><RbacPolicyPageView /></RequirePermission> },
      { path: "*", Component: NotFound },
    ],
  },
]);
