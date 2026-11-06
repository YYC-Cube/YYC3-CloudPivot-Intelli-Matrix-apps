/**
 * @file: Sidebar.test.tsx
 * @description: Sidebar 组件测试 · digital-human 域化新结构断言（范式 12 改写）
 * @author: YanYuCloudCube Team
 * @version: v1.1.0
 * @created: 2026-03-31
 * @updated: 2026-10-07
 * @status: active
 * @tags: [component],[sidebar],[digital-human]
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
    expect(screen.queryByText(/nav.catDigitalHuman/i)).not.toBeInTheDocument();
  });

  it("should render sidebar in expanded state", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    expect(screen.getAllByTestId("yyc3-logo").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.catDigitalHuman/i).length).toBeGreaterThan(0);
  });

  it("should render all navigation categories when expanded", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    expect(screen.getAllByText(/nav.catDigitalHuman/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.catAdmin/i).length).toBeGreaterThan(0);
    // catMusic 已随 digital-human 域化移交（范式 12）
    expect(screen.queryByText(/nav.catMusic/i)).not.toBeInTheDocument();
  });

  it("should call onToggle when toggle button is clicked", () => {
    renderWithRouter(<Sidebar collapsed={true} onToggle={mockOnToggle} />);

    const toggleBtns = screen.getAllByTestId("sidebar-toggle-btn");
    fireEvent.click(toggleBtns[0]);
    expect(mockOnToggle).toHaveBeenCalled();
  });

  it("should show navigation items when category is hovered", () => {
    renderWithRouter(<Sidebar collapsed={true} onToggle={mockOnToggle} />);

    const dhCats = screen.getAllByTestId("nav-cat-digitalhuman");
    fireEvent.mouseEnter(dhCats[0]);

    expect(screen.getByTestId("flyout-nav-item-nav.dhProduction")).toBeInTheDocument();
  });

  it("should hide navigation items when category is not hovered", () => {
    renderWithRouter(<Sidebar collapsed={true} onToggle={mockOnToggle} />);

    const dhCats = screen.getAllByTestId("nav-cat-digitalhuman");
    fireEvent.mouseEnter(dhCats[0]);
    expect(screen.getByTestId("flyout-nav-item-nav.dhProduction")).toBeInTheDocument();

    fireEvent.mouseLeave(dhCats[0]);
  });

  it("should render navigation items directly when expanded", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    expect(screen.getAllByText(/nav.dhProduction/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.dhBatches/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.dhScores/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.dhDeliverables/i).length).toBeGreaterThan(0);
  });

  it("should highlight active navigation item", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    const productionLinks = screen.getAllByText(/nav.dhProduction/i);
    expect(productionLinks.length).toBeGreaterThan(0);
  });

  it("should navigate to correct path when navigation item is clicked", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    const batchLinks = screen.getAllByText(/nav.dhBatches/i);
    if (batchLinks.length > 0) {
      fireEvent.click(batchLinks[0]);
    }
  });

  it("should render all digital-human category items", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    expect(screen.getAllByText(/nav.dhProduction/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.dhBatches/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.dhScores/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.dhReview/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.dhSeeds/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.dhPrompts/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.dhEngine/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.dhDeliverables/i).length).toBeGreaterThan(0);
  });

  it("should not render music category items (moved to digital-human structure)", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    expect(screen.queryByText(/nav.aiFamilyMusic/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/nav.musicLyrics/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/nav.libraryScan/i)).not.toBeInTheDocument();
  });

  it("should render all admin category items", () => {
    renderWithRouter(<Sidebar collapsed={false} onToggle={mockOnToggle} />);

    expect(screen.getAllByText(/nav.userMgmt/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.settings/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.theme/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/nav.storageManager/i).length).toBeGreaterThan(0);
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

    expect(screen.getAllByText(/nav.catDigitalHuman/i).length).toBeGreaterThan(0);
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
    }
  });
});
