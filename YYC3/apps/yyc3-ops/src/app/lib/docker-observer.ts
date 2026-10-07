/**
 * @file: docker-observer.ts
 * @description: YYC³ Ops · E1 Docker 只读观测面 —— 只读命令构造白名单 + ps/inspect 输出解析 + 快照归一
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [ops], [docker], [observer], [security]
 * @trace_id: YYC3-ops-docker-20261007-001
 *
 * @brief: 本应用 Docker 面为**只读观测**：命令构造器仅产出 docker ps/images/stats/inspect/logs 类只读命令
 *         （写操作命令直接拒绝），真实执行走 Electron SHELL 桥（浏览器模式用样例快照演示）。
 */

// ============================================================
//  只读命令构造（白名单闸）
// ============================================================

export type DockerReadAction =
  | { op: "ps"; all?: boolean }
  | { op: "images" }
  | { op: "inspect"; target: string }
  | { op: "stats"; noStream?: boolean }
  | { op: "logs"; target: string; tail?: number };

const TARGET_SAFE_RE = /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}$/;
const WRITE_OPS = new Set(["run", "exec", "rm", "rmi", "stop", "start", "restart", "kill", "build", "push", "pull", "prune", "system"]);

export interface DockerCommandPlan {
  cmd: string;
  args: string[];
  readonly: true;
}

/** 构造只读 docker 命令；目标名不合法/疑似写操作时抛错 */
export function buildDockerCommand(action: DockerReadAction): DockerCommandPlan {
  switch (action.op) {
    case "ps":
      return { cmd: "docker", args: ["ps", "--format", "{{.ID}}\t{{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}", ...(action.all ? ["-a"] : [])], readonly: true };
    case "images":
      return { cmd: "docker", args: ["images", "--format", "{{.Repository}}\t{{.Tag}}\t{{.Size}}"], readonly: true };
    case "inspect":
      assertSafeTarget(action.target);
      return { cmd: "docker", args: ["inspect", action.target], readonly: true };
    case "stats":
      return { cmd: "docker", args: ["stats", ...(action.noStream === false ? [] : ["--no-stream"])], readonly: true };
    case "logs":
      assertSafeTarget(action.target);
      return { cmd: "docker", args: ["logs", "--tail", String(action.tail ?? 100), action.target], readonly: true };
    default: {
      const unknown = action as { op?: string };
      if (unknown.op && WRITE_OPS.has(unknown.op)) {
        throw new Error(`拒绝写操作: docker ${unknown.op}（观测面只读）`);
      }
      throw new Error(`未知操作: ${String(unknown.op)}`);
    }
  }
}

function assertSafeTarget(target: string): void {
  if (!TARGET_SAFE_RE.test(target)) {
    throw new Error(`目标名不合法: ${target}`);
  }
}

// ============================================================
//  docker ps 表格输出解析
// ============================================================

export interface DockerContainerView {
  id: string;
  name: string;
  image: string;
  status: string;
  running: boolean;
  ports: string;
}

/** 解析 `docker ps --format $'\t'` 制表符分隔输出 */
export function parseDockerPs(output: string): DockerContainerView[] {
  const out: DockerContainerView[] = [];
  for (const line of output.split("\n")) {
    if (!line.trim()) { continue; }
    const [id, name, image, status, ports] = line.split("\t");
    if (!id || !name) { continue; }
    out.push({
      id: id.slice(0, 12),
      name,
      image: image ?? "",
      status: status ?? "",
      running: /^Up/i.test(status ?? ""),
      ports: ports ?? "",
    });
  }
  return out;
}

// ============================================================
//  docker inspect JSON 归一（健康/资源摘要）
// ============================================================

export interface DockerInspectSummary {
  id: string;
  name: string;
  image: string;
  state: string;
  running: boolean;
  restartPolicy: string;
  cpus?: number;
  memoryMb?: number;
  mounts: string[];
}

export function parseDockerInspect(jsonText: string): DockerInspectSummary | null {
  try {
    const arr: unknown = JSON.parse(jsonText);
    if (!Array.isArray(arr) || arr.length === 0) { return null; }
    const c = arr[0] as Record<string, unknown>;
    const state = (c.State ?? {}) as Record<string, unknown>;
    const hostConfig = (c.HostConfig ?? {}) as Record<string, unknown>;
    const name = typeof c.Name === "string" ? c.Name.replace(/^\//, "") : "";
    const mounts = Array.isArray(c.Mounts)
      ? (c.Mounts as Record<string, unknown>[]).map((m) => String(m.Source ?? m.Destination ?? "")).filter(Boolean)
      : [];
    return {
      id: String(c.Id ?? "").slice(0, 12),
      name,
      image: String(((c.Config as Record<string, unknown> | undefined)?.Image) ?? ""),
      state: String(state.Status ?? "unknown"),
      running: state.Running === true,
      restartPolicy: String((hostConfig.RestartPolicy as Record<string, unknown> | undefined)?.Name ?? "no"),
      mounts,
    };
  } catch {
    return null;
  }
}

// ============================================================
//  样例快照（浏览器模式演示 / 测试基线）
// ============================================================

export const SAMPLE_PS_OUTPUT = [
  "a1b2c3d4e5f6\tyyc3-admin\tYYC3/yyc3-admin:latest\tUp 3 hours (healthy)\t0.0.0.0:3224->80/tcp",
  "b2c3d4e5f6a1\tyyc3-dev\tYYC3/yyc3-dev:latest\tUp 3 hours\t0.0.0.0:3223->80/tcp",
  "c3d4e5f6a1b2\tredis-cache\tredis:7-alpine\tExited (0) 2 days ago\t",
].join("\n");

export const SAMPLE_INSPECT_JSON = JSON.stringify([
  {
    Id: "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2",
    Name: "/yyc3-admin",
    State: { Status: "running", Running: true },
    HostConfig: { RestartPolicy: { Name: "unless-stopped" } },
    Config: { Image: "YYC3/yyc3-admin:latest" },
    Mounts: [{ Source: "/srv/yyc3/admin", Destination: "/usr/share/nginx/html" }],
  },
]);
