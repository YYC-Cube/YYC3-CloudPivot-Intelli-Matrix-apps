/**
 * @file: orchestration-tool-gateway.test.ts
 * @description: 工具网关测试 · 白名单鉴权、高危二次鉴权、全量审计（框架 §7）
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test],[orchestration],[gateway]
 */

import { describe, expect, it } from "vitest";
import { ToolGateway, BUILTIN_TOOLS } from "../../lib/agent/orchestration/tool-gateway";

describe("ToolGateway 鉴权（§7.1/§7.2/§7.3）", () => {
  it("内置工具目录齐备且分类正确", () => {
    const gateway = new ToolGateway();
    const names = gateway.listTools().map((t) => t.name);
    expect(names).toContain("metrics_query");
    expect(names).toContain("scale_execute");
    expect(gateway.getToolSpec("scale_execute")?.highRisk).toBe(true);
    expect(gateway.getToolSpec("metrics_query")?.highRisk).toBe(false);
    expect(BUILTIN_TOOLS.length).toBeGreaterThanOrEqual(15);
  });

  it("白名单鉴权：thinker 可查日志、不可执行；navigator 仅通知", () => {
    const gateway = new ToolGateway();
    expect(gateway.authorize("thinker", "log_search").authorized).toBe(true);
    expect(gateway.authorize("thinker", "scale_execute").authorized).toBe(false);
    expect(gateway.authorize("navigator", "notify_push").authorized).toBe(true);
    expect(gateway.authorize("navigator", "log_search").authorized).toBe(false);
  });

  it("执行类仅 bolero：meta-oracle 有调度权但无执行权", () => {
    const gateway = new ToolGateway();
    expect(gateway.authorize("bolero", "traffic_switch", "token-1").authorized).toBe(true);
    expect(gateway.authorize("meta-oracle", "traffic_switch", "token-1").authorized).toBe(false);
  });

  it("高危工具缺令牌即拒，带令牌放行", () => {
    const gateway = new ToolGateway();
    const denied = gateway.authorize("bolero", "scale_execute");
    expect(denied.authorized).toBe(false);
    expect(denied.denialReason).toContain("approval token");
    expect(gateway.authorize("bolero", "scale_execute", "tok").authorized).toBe(true);
  });

  it("未知工具拒绝", () => {
    const gateway = new ToolGateway();
    expect(gateway.authorize("thinker", "no_such_tool").authorized).toBe(false);
  });

  it("调用留审计：成功、拒绝、失败均全量记录", async () => {
    const gateway = new ToolGateway();
    await gateway.call("thinker", "log_search", { q: "pool exhausted" }, {
      executor: async () => ({ lines: 3 }),
    });
    await expect(gateway.call("thinker", "scale_execute", {})).rejects.toThrow(/denied/);
    await expect(gateway.call("bolero", "config_rollback", {}, {
      approvalToken: "tok",
      executor: async () => {throw new Error("rollback failed");},
    })).rejects.toThrow("rollback failed");

    const log = gateway.getAuditLog();
    expect(log).toHaveLength(3);
    expect(log[0].authorized).toBe(true);
    expect(log[1].authorized).toBe(false);
    expect(log[2].authorized).toBe(true);
    expect(gateway.getAuditLogFor("bolero")).toHaveLength(1);
  });

  it("支持注册自定义工具", () => {
    const gateway = new ToolGateway();
    gateway.registerTool({ name: "custom_scan", category: "monitoring", highRisk: false, description: "自定义扫描" });
    expect(gateway.authorize("sentinel", "custom_scan").authorized).toBe(true);
  });
});
