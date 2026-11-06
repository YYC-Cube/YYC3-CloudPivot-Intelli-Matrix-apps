/**
 * @file: DockerPanel.test.tsx
 * @description: Docker 只读观测面板组件测试 —— 列表扫描/模拟数据徽标/只读拦截提示/详情摘要
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [docker], [ops], [component]
 * @trace_id: YYC3-ops-docker-page-20261007-002
 */

// @vitest-environment jsdom
import { describe, it, expect, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

import { DockerPanel } from "../modules/ops/DockerPanel";

// jsdom 无 electronAPI 桥：面板全程走样例快照回退通道（模拟数据徽标可见）

describe("DockerPanel · Docker 只读观测面板", () => {
  afterEach(() => {
    cleanup();
  });

  it("渲染面板标题与只读拦截提示（写操作构造被白名单拒绝并展示原因）", () => {
    render(<DockerPanel />);
    expect(screen.getByTestId("docker-panel")).toBeInTheDocument();
    expect(screen.getByText("Docker 只读观测面板")).toBeInTheDocument();
    // 安全说明行：观测面只读 · 写操作已拦截
    const blocked = screen.getByTestId("docker-write-blocked");
    expect(blocked).toBeInTheDocument();
    expect(within(blocked).getByText("观测面只读 · 写操作已拦截")).toBeInTheDocument();
    // 拦截已实际验证：catch 到「拒绝写操作」文案
    expect(within(blocked).getByText(/拒绝写操作/)).toBeInTheDocument();
  });

  it("初始态：未扫描时不渲染模拟徽标与表格", () => {
    render(<DockerPanel />);
    expect(screen.queryByTestId("docker-mock-badge")).not.toBeInTheDocument();
    expect(screen.queryByTestId("docker-container-table")).not.toBeInTheDocument();
  });

  it("扫描容器：无桥回退样例快照 → 模拟徽标可见，表格 3 行（名称/镜像/状态/端口/运行态）", async () => {
    render(<DockerPanel />);
    fireEvent.click(screen.getByTestId("docker-scan-btn"));

    // 无 electronAPI 桥 → 「模拟数据」徽标
    expect(await screen.findByTestId("docker-mock-badge")).toBeInTheDocument();

    const table = screen.getByTestId("docker-container-table");
    expect(table).toBeInTheDocument();
    const rows = screen.getAllByTestId("docker-container-row");
    expect(rows).toHaveLength(3);

    // 样例容器内容（名称/镜像/端口）
    expect(screen.getByText("yyc3-admin")).toBeInTheDocument();
    expect(screen.getByText("yyc3-dev")).toBeInTheDocument();
    expect(screen.getByText("redis-cache")).toBeInTheDocument();
    expect(screen.getByText("YYC3/yyc3-admin:latest")).toBeInTheDocument();
    expect(screen.getByText("0.0.0.0:3224->80/tcp")).toBeInTheDocument();

    // 运行态徽标：2 运行中 + 1 已停止
    expect(screen.getAllByText("运行中")).toHaveLength(2);
    expect(screen.getByText("已停止")).toBeInTheDocument();
  });

  it("详情 Tab：选中容器 → inspect 摘要展示运行态/重启策略/挂载", async () => {
    render(<DockerPanel />);
    fireEvent.click(screen.getByTestId("docker-scan-btn"));
    await screen.findByTestId("docker-container-table");

    // 从列表进入 yyc3-admin 详情
    fireEvent.click(screen.getByTestId("docker-inspect-btn-yyc3-admin"));

    const summary = await screen.findByTestId("docker-inspect-summary");
    expect(summary).toBeInTheDocument();
    // 运行态（running 摘要）
    expect(within(summary).getByText("运行中")).toBeInTheDocument();
    expect(within(summary).getByText(/state: running/)).toBeInTheDocument();
    // 重启策略
    expect(within(summary).getByTestId("docker-inspect-restart-policy")).toHaveTextContent("unless-stopped");
    // 挂载
    expect(within(summary).getByTestId("docker-inspect-mount")).toHaveTextContent("/srv/yyc3/admin");
  });

  it("详情 Tab 未选容器时给出引导文案", () => {
    render(<DockerPanel />);
    fireEvent.click(screen.getByTestId("docker-tab-inspect"));
    expect(screen.getByText("请先在「容器列表」中选择一个容器")).toBeInTheDocument();
  });
});
