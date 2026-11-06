/**
 * @file: RequirePermission.tsx
 * @description: YYC³ Music · RBAC 路由门卫 —— 按当前会话角色判定路由可达，越权重定向家庭音乐首页
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [music], [rbac], [guard]
 * @trace_id: YYC3-music-rbac-20261007-005
 */

import { useContext, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router";
import { AuthContext } from "../../lib/authContext";
import { useRbacSlice } from "../../store/slices/rbac-slice";
import { canAccessRoute, mapAuthRoleToRbacRole } from "../../lib/rbac/engine";

/** 兜底路由指向首页级路由（所有角色默认可达）；"/" 仅是到 /music 的重定向，直接回 "/" 会形成循环 */
const FALLBACK_PATH = "/music";

export function RequirePermission({ path, children }: { path?: string; children: ReactNode }) {
  const auth = useContext(AuthContext);
  const location = useLocation();
  const policy = useRbacSlice((s) => s.policy);
  const routePath = path ?? location.pathname;
  const roleId = mapAuthRoleToRbacRole(auth.userRole || "ghost");

  if (!canAccessRoute(policy, roleId, routePath)) {
    return <Navigate to={FALLBACK_PATH} replace />;
  }
  return <>{children}</>;
}
