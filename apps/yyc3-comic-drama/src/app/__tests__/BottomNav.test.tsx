/**
 * @file: BottomNav.test.tsx
 * @description: BottomNav.test.tsx description
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-03-31
 * @updated: 2026-10-08
 * @status: active
 * @tags: [component]
 */

// @vitest-environment jsdom
/**
 * BottomNav.test.tsx
 * ===========
 * BottomNav 组件 - 渲染测试
 *
 * 覆盖范围:
 * - 4 个主 Tab（漫剧工场域：/studio /studio/home /studio/pipeline /studio/gates）
 * - "更多"抽屉（2 组分类）
 * - 当前路由高亮
 * - 导航点击跳转
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";

const mockNavigate = vi.fn() as any;
let mockPathname = "/";

vi.mock("react-router", () => ({
  useNavigate: () => mockNavigate,
  useLocation: () => ({ pathname: mockPathname }),
}));

const mockT = (key: string) => {
  const translations: Record<string, string> = {
    "bottomNav.studio": "轮盘",
    "bottomNav.home": "家园",
    "bottomNav.pipeline": "流水线",
    "bottomNav.gates": "门禁",
    "common.more": "更多",
  };
  return translations[key] || key;
};

vi.mock("../hooks/useI18n", () => ({
  useI18n: () => ({ t: mockT }),
}));

import { BottomNav } from "../modules/shared/BottomNav";

describe("BottomNav", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPathname = "/";
  });

  afterEach(() => {
    cleanup();
  });

  describe("基础渲染", () => {
    it("应渲染 4 个主 Tab 导航项（漫剧工场域）", () => {
      render(<BottomNav />);
      expect(screen.getByText("轮盘")).toBeInTheDocument();
      expect(screen.getByText("家园")).toBeInTheDocument();
      expect(screen.getByText("流水线")).toBeInTheDocument();
      expect(screen.getByText("门禁")).toBeInTheDocument();
    });

    it("不应再渲染旧 family 域导航项", () => {
      render(<BottomNav />);
      expect(screen.queryByText("监控")).not.toBeInTheDocument();
      expect(screen.queryByText("跟进")).not.toBeInTheDocument();
      expect(screen.queryByText("巡查")).not.toBeInTheDocument();
      expect(screen.queryByText("操作")).not.toBeInTheDocument();
    });

    it("应渲染 5 个按钮（4 个导航 + 1 个更多）", () => {
      render(<BottomNav />);
      expect(screen.getAllByRole("button").length).toBe(5);
    });

    it("点击更多应打开抽屉并显示 2 组分类", () => {
      render(<BottomNav />);
      fireEvent.click(screen.getByTestId("bottom-nav-more-btn"));
      expect(screen.getByText("nav.catComicDrama")).toBeInTheDocument();
      expect(screen.getByText("nav.catAdmin")).toBeInTheDocument();
      // 漫剧工场组子项
      expect(screen.getByText("nav.cdStoryboard")).toBeInTheDocument();
      expect(screen.getByText("nav.cdDeliverables")).toBeInTheDocument();
      // 系统管理组子项
      expect(screen.getByText("nav.settings")).toBeInTheDocument();
      expect(screen.getByText("nav.storageManager")).toBeInTheDocument();
    });
  });

  describe("导航点击", () => {
    it("点击家园应导航到 /studio/home", () => {
      render(<BottomNav />);
      fireEvent.click(screen.getByText("家园"));
      expect(mockNavigate).toHaveBeenCalledWith("/studio/home");
    });

    it("点击流水线应导航到 /studio/pipeline", () => {
      render(<BottomNav />);
      fireEvent.click(screen.getByText("流水线"));
      expect(mockNavigate).toHaveBeenCalledWith("/studio/pipeline");
    });

    it("点击门禁应导航到 /studio/gates", () => {
      render(<BottomNav />);
      fireEvent.click(screen.getByText("门禁"));
      expect(mockNavigate).toHaveBeenCalledWith("/studio/gates");
    });

    it("点击轮盘应导航到 /studio", () => {
      render(<BottomNav />);
      fireEvent.click(screen.getByText("轮盘"));
      expect(mockNavigate).toHaveBeenCalledWith("/studio");
    });
  });

  describe("路由高亮", () => {
    it("/studio 时轮盘按钮应有激活样式", () => {
      mockPathname = "/studio";
      render(<BottomNav />);
      const btn = screen.getByText("轮盘").closest("button")!;
      expect(btn.innerHTML).toContain("text-[#00d4ff]");
    });

    it("/studio/home 时家园按钮应有激活样式", () => {
      mockPathname = "/studio/home";
      render(<BottomNav />);
      const btn = screen.getByText("家园").closest("button")!;
      expect(btn.innerHTML).toContain("text-[#00d4ff]");
    });

    it("非活跃按钮应有降低透明度样式", () => {
      mockPathname = "/studio";
      render(<BottomNav />);
      const btn = screen.getByText("流水线").closest("button")!;
      expect(btn.innerHTML).toContain("text-[rgba(0,212,255,0.25)]");
    });
  });
});
