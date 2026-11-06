/**
 * @file: routes.ts
 * @description: YYC³ AI Assistant · 智能助理 路由表 — React.lazy 按需加载（浮窗正身化）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-06
 * @updated: 2026-10-06
 * @status: active
 * @tags: [ai-assistant], [routes]
 * @trace_id: YYC3-ai-assistant-routes-20261006-001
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

// ── AI Assistant 域（浮窗正身化五页）──
const ChatMainPage = lazy(() =>
  import("./modules/assistant/ChatMainPage").then((m) => ({ default: m.ChatMainPage })),
);
const CommandCenterPage = lazy(() =>
  import("./modules/assistant/CommandCenterPage").then((m) => ({ default: m.CommandCenterPage })),
);
const PromptLibraryPage = lazy(() =>
  import("./modules/assistant/PromptLibraryPage").then((m) => ({ default: m.PromptLibraryPage })),
);
const SDKChatPanel = lazy(() =>
  import("./modules/chat/SDKChatPanel").then((m) => ({ default: m.SDKChatPanel })),
);
const ModelProviderPanel = lazy(() =>
  import("./modules/ai/ModelProviderPanel").then((m) => ({ default: m.ModelProviderPanel })),
);
const AIDiagnostics = lazy(() =>
  import("./modules/ai/AIDiagnostics").then((m) => ({ default: m.AIDiagnostics })),
);

// ── 系统管理组（最小集 + 设置含模型默认值）──
const SystemSettings = lazy(() =>
  import("./modules/admin/SystemSettings").then((m) => ({ default: m.SystemSettings })),
);
const UserManagement = lazy(() =>
  import("./modules/admin/UserManagement").then((m) => ({ default: m.UserManagement })),
);
const ThemeCustomizer = lazy(() =>
  import("./modules/dev/ThemeCustomizer").then((m) => ({ default: m.ThemeCustomizer })),
);
const RbacPolicyPage = lazy(() =>
  import("./modules/admin/RbacPolicyPage").then((m) => ({ default: m.RbacPolicyPage })),
);

// RBAC 门卫包裹的页面组件（withSuspense 产物，一处定义复用于路由表）
const ChatMainPageEntry = withSuspense(ChatMainPage, "ChatMainPage");
const SDKChatPanelPage = withSuspense(SDKChatPanel, "SDKChatPanel");
const CommandCenterPageEntry = withSuspense(CommandCenterPage, "CommandCenterPage");
const PromptLibraryPageEntry = withSuspense(PromptLibraryPage, "PromptLibraryPage");
const ModelProviderPanelPage = withSuspense(ModelProviderPanel, "ModelProviderPanel");
const AIDiagnosticsPage = withSuspense(AIDiagnostics, "AIDiagnostics");
const SystemSettingsPage = withSuspense(SystemSettings, "SystemSettings");
const UserManagementPage = withSuspense(UserManagement, "UserManagement");
const ThemeCustomizerPage = withSuspense(ThemeCustomizer, "ThemeCustomizer");
const RbacPolicyPageView = withSuspense(RbacPolicyPage, "RbacPolicyPage");

// ============================================================
//  路由表
// ============================================================

export const router = createHashRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, element: <RequirePermission><ChatMainPageEntry /></RequirePermission> },
      { path: "chat", element: <RequirePermission><ChatMainPageEntry /></RequirePermission> },
      { path: "sdk-chat", element: <RequirePermission><SDKChatPanelPage /></RequirePermission> },
      { path: "commands", element: <RequirePermission><CommandCenterPageEntry /></RequirePermission> },
      { path: "prompts", element: <RequirePermission><PromptLibraryPageEntry /></RequirePermission> },
      { path: "models", element: <RequirePermission><ModelProviderPanelPage /></RequirePermission> },
      { path: "ai-diagnosis", element: <RequirePermission><AIDiagnosticsPage /></RequirePermission> },
      { path: "settings", element: <RequirePermission><SystemSettingsPage /></RequirePermission> },
      { path: "users", element: <RequirePermission><UserManagementPage /></RequirePermission> },
      { path: "theme", element: <RequirePermission><ThemeCustomizerPage /></RequirePermission> },
      { path: "rbac", element: <RequirePermission><RbacPolicyPageView /></RequirePermission> },
      { path: "*", Component: NotFound },
    ],
  },
]);
