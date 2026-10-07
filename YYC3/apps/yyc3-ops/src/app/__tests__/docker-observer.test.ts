/**
 * @file: docker-observer.test.ts
 * @description: E1 Docker 只读观测面测试 —— 只读命令白名单/写操作拒绝/ps 与 inspect 解析
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [docker], [ops]
 * @trace_id: YYC3-ops-docker-test-001
 */

import { describe, it, expect } from "vitest";
import {
  buildDockerCommand,
  parseDockerPs,
  parseDockerInspect,
  SAMPLE_PS_OUTPUT,
  SAMPLE_INSPECT_JSON,
} from "../lib/docker-observer";

describe("只读命令构造", () => {
  it("ps/images/stats/logs 产出合法只读命令", () => {
    expect(buildDockerCommand({ op: "ps", all: true }).args).toEqual(["ps", "--format", expect.any(String), "-a"]);
    expect(buildDockerCommand({ op: "images" }).args[0]).toBe("images");
    expect(buildDockerCommand({ op: "stats" }).args).toContain("--no-stream");
    const logs = buildDockerCommand({ op: "logs", target: "yyc3-admin", tail: 50 });
    expect(logs.args).toEqual(["logs", "--tail", "50", "yyc3-admin"]);
  });

  it("写操作命令一律拒绝", () => {
    expect(() => buildDockerCommand({ op: "rm" as never, target: "x" })).toThrow("只读");
    expect(() => buildDockerCommand({ op: "exec" as never, target: "x" })).toThrow("拒绝写操作");
  });

  it("目标名注入拦截（分号/空格/特殊字符）", () => {
    expect(() => buildDockerCommand({ op: "inspect", target: "x; rm -rf /" })).toThrow("不合法");
    expect(() => buildDockerCommand({ op: "logs", target: "$(id)" })).toThrow("不合法");
    expect(() => buildDockerCommand({ op: "inspect", target: "yyc3-admin" })).not.toThrow();
  });
});

describe("docker ps 解析", () => {
  it("解析容器视图与运行态", () => {
    const list = parseDockerPs(SAMPLE_PS_OUTPUT);
    expect(list).toHaveLength(3);
    expect(list[0]).toMatchObject({ name: "yyc3-admin", running: true, id: "a1b2c3d4e5f6" });
    expect(list[0].status).toContain("healthy");
    expect(list[2].running).toBe(false);
  });

  it("空输出/坏行容错", () => {
    expect(parseDockerPs("")).toHaveLength(0);
    expect(parseDockerPs("\n\nno-tabs-here\n")).toHaveLength(0);
  });
});

describe("docker inspect 解析", () => {
  it("归一健康摘要", () => {
    const s = parseDockerInspect(SAMPLE_INSPECT_JSON);
    expect(s).not.toBeNull();
    expect(s!.name).toBe("yyc3-admin");
    expect(s!.running).toBe(true);
    expect(s!.restartPolicy).toBe("unless-stopped");
    expect(s!.mounts).toEqual(["/srv/yyc3/admin"]);
    expect(s!.image).toContain("yyc3-admin");
  });

  it("非法 JSON / 空数组返回 null", () => {
    expect(parseDockerInspect("not json")).toBeNull();
    expect(parseDockerInspect("[]")).toBeNull();
  });
});
