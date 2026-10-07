/**
 * @file: routes.ts
 * @description: YYC³ Music · 音乐空间 路由表 — React.lazy 按需加载 + RBAC 门卫
 * @author: YanYuCloudCube Team
 * @version: v1.1.0
 * @created: 2026-10-06
 * @updated: 2026-10-07
 * @status: active
 * @tags: [music], [routes]
 * @trace_id: YYC3-music-routes-20261006-001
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
//  按需加载路由 — React.lazy()
// ============================================================

const FamilyMusic = lazy(() =>
  import("./modules/ai-family/components/FamilyMusic").then((m) => ({ default: m.FamilyMusic })),
);
const LyricsGeneratorPanel = lazy(() =>
  import("./modules/ai-family/components/LyricsGeneratorPanel").then((m) => ({ default: m.LyricsGeneratorPanel })),
);
const VoiceMusicControlPanel = lazy(() =>
  import("./modules/ai-family/components/VoiceMusicControlPanel").then((m) => ({ default: m.VoiceMusicControlPanel })),
);
const LibraryScanPage = lazy(() =>
  import("./modules/ai-family/components/LibraryScanPage").then((m) => ({ default: m.LibraryScanPage })),
);

// ── 系统管理组（最小集 + 音乐增强项 storage）──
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
const RbacPolicyPage = lazy(() =>
  import("./modules/admin/RbacPolicyPage").then((m) => ({ default: m.RbacPolicyPage })),
);

//RBAC 门卫包裹的页面组件（withSuspense 产物，一处定义复用于路由表）
const FamilyMusicPage = withSuspense(FamilyMusic, "FamilyMusic");
const PlaylistPage = withSuspense(FamilyMusic, "FamilyMusic(playlist)");
const LyricsGeneratorPanelPage = withSuspense(LyricsGeneratorPanel, "LyricsGeneratorPanel");
const VoiceMusicControlPanelPage = withSuspense(VoiceMusicControlPanel, "VoiceMusicControlPanel");
const LibraryScanPagePage = withSuspense(LibraryScanPage, "LibraryScanPage");
const SystemSettingsPage = withSuspense(SystemSettings, "SystemSettings");
const UserManagementPage = withSuspense(UserManagement, "UserManagement");
const ThemeCustomizerPage = withSuspense(ThemeCustomizer, "ThemeCustomizer");
const StorageManagerPage = withSuspense(StorageManager, "StorageManager");
const RbacPolicyPageRouted = withSuspense(RbacPolicyPage, "RbacPolicyPage");

// ============================================================
//  路由表（"/" 仅重定向到 /music，业务路由全部挂 RBAC 门卫）
// ============================================================

export const router = createHashRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      { index: true, element: <Navigate to="/music" replace /> },
      { path: "music", element: <RequirePermission><FamilyMusicPage /></RequirePermission> },
      { path: "playlist", element: <RequirePermission><PlaylistPage /></RequirePermission> },
      { path: "lyrics", element: <RequirePermission><LyricsGeneratorPanelPage /></RequirePermission> },
      { path: "voice-control", element: <RequirePermission><VoiceMusicControlPanelPage /></RequirePermission> },
      { path: "library-scan", element: <RequirePermission><LibraryScanPagePage /></RequirePermission> },
      { path: "settings", element: <RequirePermission><SystemSettingsPage /></RequirePermission> },
      { path: "users", element: <RequirePermission><UserManagementPage /></RequirePermission> },
      { path: "theme", element: <RequirePermission><ThemeCustomizerPage /></RequirePermission> },
      { path: "storage", element: <RequirePermission><StorageManagerPage /></RequirePermission> },
      { path: "rbac", element: <RequirePermission><RbacPolicyPageRouted /></RequirePermission> },
      { path: "*", Component: NotFound },
    ],
  },
]);
