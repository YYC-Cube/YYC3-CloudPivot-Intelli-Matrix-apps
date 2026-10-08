/**
 * useWebSocketData.ts — Token-Console 移植件 · WebSocket 数据桩
 * =========================================================
 * 原件经 WebSocket 管线取实时指标；gateway 无 WS 服务，
 * 以家族三级降级的「样例态」提供同形静态数据（接口 WebSocketDataState 1:1）。
 * P0（0379-World Key）到位后可在此切换真连。
 */
import type { WebSocketDataState, NodeData, AlertData, ThroughputPoint } from "../tc-types";

const SAMPLE_NODES: NodeData[] = [
  { id: "gw-node-1", status: "active", gpu: 32, mem: 58, temp: 46, model: "glm-4-flash", tasks: 12, uptime: "216h" },
  { id: "gw-node-2", status: "active", gpu: 18, mem: 41, temp: 41, model: "qwen3:8b", tasks: 5, uptime: "72h" },
  { id: "gw-node-3", status: "warning", gpu: 12, mem: 27, temp: 52, model: "minimax-h3", tasks: 2, uptime: "9h" },
];

const SAMPLE_HISTORY: ThroughputPoint[] = Array.from({ length: 24 }, (_, i) => ({
  time: `${String(i).padStart(2, "0")}:00`,
  qps: Math.round(40 + 25 * Math.sin(i / 3.8) + i),
  latency: Math.round(120 + 40 * Math.cos(i / 4.2)),
  tokens: Math.round(900 + 500 * Math.sin(i / 3.8) + i * 14),
}));

export function useWebSocketData(): WebSocketDataState {
  return {
    connectionState: "connected",
    reconnectCount: 0,
    lastSyncTime: new Date().toISOString(),
    liveQPS: 42,
    qpsTrend: "+8%",
    liveLatency: 128,
    latencyTrend: "-5%",
    activeNodes: "2/3",
    gpuUtil: "—",
    tokenThroughput: "1.2k tokens/s",
    storageUsed: "36%",
    nodes: SAMPLE_NODES,
    throughputHistory: SAMPLE_HISTORY,
    alerts: [] as AlertData[],
    manualReconnect: () => undefined,
    clearAlerts: () => undefined,
    pushLocalAlert: () => undefined,
  };
}
