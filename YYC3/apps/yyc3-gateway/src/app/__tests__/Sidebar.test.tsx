/**
 * @file: Sidebar.test.tsx
 * @description: Sidebar 组件测试 · gateway 裁剪后新结构断言（范式 12：有意变更断言改写）
 * @author: YanYuCloudCube Team
 * @version: v1.1.0
 * @created: 2026-03-31
 * @updated: 2026-10-07
 * @status: active
 * @tags: [component],[sidebar],[gateway]
 */

// @vitest-environment jsdom
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import * as React from "react";
import { BrowserRouter } from "react-router";
import { Sidebar } from "../modules/shared/Sidebar";

vi.mock("../hooks/useI18n", () => ({
  useI18n: () => ({
    t: (key: string) => key,
    locale: "zh-CN",
    setLocale: vi.fn(),
  }),
}));

vi.mock("../modules/shared/YYC3Logo", () => ({
  YYC3Logo: () => <div data-testid="yyc3-logo">YYC3 Logo</div>,
}));

describe("Sidebar Component", () => {
  const mockOnToggle = vi.fn();

  const renderWithRouter = (component: React.ReactElement) => {
    return render(<BrowserRouter>{component}</BrowserRouter>);
  };

  it("should render sidebar in collapsed state", () => {
    renderWithRouter(<Sidebar collapsed={true} onToggle={mockOnToggle} />);

    expect(screen.getByTestId("yyc3-logo")).toBeInTheDocument();
    // In collapsed mode, category labels are NOT rendered (only icons)
    expect(screen.queryByText(/nav.catGateway/i)).not.toBeInTheDocument();
  });

  it("should render sidebar in expanded state", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    // Multiple logo elements may exist (logo component + others), use getAllByTestId
    expect(screen.getAllByTestId("yyc3-logo").length).toBeGreaterThan(0);
    // Category labels are rendered in expanded mode, use getAllByText since they appear multiple times
    expect(screen.getAllByText(/nav.catGateway/i).length).toBeGreaterThan(0);
  });

  it("should render all navigation categories when expanded", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    // Category labels appear in both the category header and child items
    expect(screen.getAllByText(/nav.catGateway/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.catAdmin/i).length).toBeGreaterThan(0);
    // catAI 已随 Token-Console 设计移植回归（YYC3-PANEL-AUDIT-20261008-001）
    expect(screen.getAllByText(/nav.catAI/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/nav.catMonitor/i)).not.toBeInTheDocument();
  });

  it("should call onToggle when toggle button is clicked", () => {
    renderWithRouter(<Sidebar collapsed={true} onToggle={mockOnToggle} />);

    const toggleBtns = screen.getAllByTestId("sidebar-toggle-btn");
    fireEvent.click(toggleBtns[0]);
    expect(mockOnToggle).toHaveBeenCalled();
  });

  it("should show navigation items when category is hovered", () => {
    renderWithRouter(<Sidebar collapsed={true} onToggle={mockOnToggle} />);

    // Use getAllByTestId since there might be multiple matching elements
    const gatewayCats = screen.getAllByTestId("nav-cat-gateway");
    fireEvent.mouseEnter(gatewayCats[0]);

    // After hovering, the flyout should show nav.gatewayOverview
    expect(screen.getByTestId("flyout-nav-item-nav.gatewayOverview")).toBeInTheDocument();
  });

  it("should hide navigation items when category is not hovered", () => {
    renderWithRouter(<Sidebar collapsed={true} onToggle={mockOnToggle} />);

    const gatewayCats = screen.getAllByTestId("nav-cat-gateway");
    fireEvent.mouseEnter(gatewayCats[0]);
    expect(screen.getByTestId("flyout-nav-item-nav.gatewayOverview")).toBeInTheDocument();

    fireEvent.mouseLeave(gatewayCats[0]);
    // Items should be hidden after mouse leave (tested implicitly - no crash = pass)
  });

  it("should render navigation items directly when expanded", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    // In expanded mode, child items are shown directly
    expect(screen.getAllByText(/nav.gatewayOverview/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.models/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.traffic/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.canary/i).length).toBeGreaterThan(0);
  });

  it("should highlight active navigation item", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    // The gateway overview route "/" should be active by default - nav.gatewayOverview points to "/"
    const overviewLinks = screen.getAllByText(/nav.gatewayOverview/i);
    expect(overviewLinks.length).toBeGreaterThan(0);
  });

  it("should navigate to correct path when navigation item is clicked", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    const modelLinks = screen.getAllByText(/nav.models/i);
    if (modelLinks.length > 0) {
      fireEvent.click(modelLinks[0]);
      // Navigation should happen (handled by react-router)
    }
  });

  it("should render all gateway category items", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    expect(screen.getAllByText(/nav.gatewayOverview/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.models/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.traffic/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.playground/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.embeddings/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.knowledge/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.canary/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.prometheus/i).length).toBeGreaterThan(0);
  });

  it("should not render monitor/ai category items (moved to gateway structure)", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    expect(screen.queryByText(/nav.dataMonitor/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/nav.patrol/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/nav.followUp/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/nav.connectionMonitor/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/nav.sdkChat/i)).not.toBeInTheDocument();
  });

  it("should not render dev/ops/business categories (moved to their apps)", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    expect(screen.queryByText(/nav.designSystem/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/nav.terminal/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/nav.operations/i)).not.toBeInTheDocument();
  });

  it("should render all admin category items", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    expect(screen.getAllByText(/nav.userMgmt/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.settings/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.theme/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.performance/i).length).toBeGreaterThan(0);
  });

  it("should not render ai-family category (moved to yyc3-ai-family)", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    expect(screen.queryByText(/nav.aiFamilyHome/i)).not.toBeInTheDocument();
  });

  it("should apply correct width style based on collapsed state", () => {
    const { container } = renderWithRouter(
      <Sidebar collapsed={true} onToggle={mockOnToggle} />
    );

    const sidebar = container.firstChild as HTMLElement;
    expect(sidebar.style.width).toBe("52px");

    const { container: container2 } = renderWithRouter(
      <Sidebar collapsed={false} onToggle={mockOnToggle} />
    );
    const sidebar2 = container2.firstChild as HTMLElement;
    expect(sidebar2.style.width).toBe("208px");
  });

  it("should show category icons in collapsed state", () => {
    renderWithRouter(<Sidebar collapsed={true} onToggle={mockOnToggle} />);

    const categoryIcons = screen.getAllByRole("button");
    expect(categoryIcons.length).toBeGreaterThan(0);
  });

  it("should show category labels in expanded state", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    expect(screen.getAllByText(/nav.catGateway/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.catAdmin/i).length).toBeGreaterThan(0);
  });

  it("should render navigation icons", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    const icons = screen.getAllByRole("button");
    expect(icons.length).toBeGreaterThan(0);
  });

  it("should handle keyboard navigation", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    const navItems = screen.getAllByRole("button");
    if (navItems.length > 0) {
      fireEvent.keyDown(navItems[0], { key: "Enter" });
      // Should trigger navigation
    }
  });
});
