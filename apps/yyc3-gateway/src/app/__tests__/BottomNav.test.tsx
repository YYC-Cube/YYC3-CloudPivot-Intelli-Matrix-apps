/**
 * @file: BottomNav.test.tsx
 * @description: BottomNav 组件 - 渲染测试（gateway 域化四 Tab）
 * @author: YanYuCloudCube Team
 * @version: v2.0.0
 * @created: 2026-03-31
 * @updated: 2026-10-08
 * @status: active
 * @tags: [component],[test]
 */

// @vitest-environment jsdom
/**
 * BottomNav.test.tsx
 * ===========
 * BottomNav 组件 - 渲染测试
 *
 * 覆盖范围:
 * - 4 个网关域导航项渲染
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
    "bottomNav.overview": "总览",
    "bottomNav.models": "注册表",
    "bottomNav.traffic": "流量",
    "bottomNav.canary": "灰度",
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
    it("应渲染 4 个导航项", () => {
      render(<BottomNav />);
      expect(screen.getByText("总览")).toBeInTheDocument();
      expect(screen.getByText("注册表")).toBeInTheDocument();
      expect(screen.getByText("流量")).toBeInTheDocument();
      expect(screen.getByText("灰度")).toBeInTheDocument();
    });

    it("应渲染 5 个按钮（4 个导航 + 1 个更多）", () => {
      render(<BottomNav />);
      expect(screen.getAllByRole("button").length).toBe(5);
    });
  });

  describe("导航点击", () => {
    it("点击注册表应导航到 /models", () => {
      render(<BottomNav />);
      fireEvent.click(screen.getByText("注册表"));
      expect(mockNavigate).toHaveBeenCalledWith("/models");
    });

    it("点击流量应导航到 /traffic", () => {
      render(<BottomNav />);
      fireEvent.click(screen.getByText("流量"));
      expect(mockNavigate).toHaveBeenCalledWith("/traffic");
    });

    it("点击灰度应导航到 /canary", () => {
      render(<BottomNav />);
      fireEvent.click(screen.getByText("灰度"));
      expect(mockNavigate).toHaveBeenCalledWith("/canary");
    });

    it("点击总览应导航到 /", () => {
      mockPathname = "/settings";
      render(<BottomNav />);
      fireEvent.click(screen.getByText("总览"));
      expect(mockNavigate).toHaveBeenCalledWith("/");
    });
  });

  describe("路由高亮", () => {
    it("首页时总览按钮应有激活样式", () => {
      mockPathname = "/";
      render(<BottomNav />);
      const btn = screen.getByText("总览").closest("button")!;
      expect(btn.innerHTML).toContain("text-[#00d4ff]");
    });

    it("注册表页时注册表按钮应有激活样式", () => {
      mockPathname = "/models";
      render(<BottomNav />);
      const btn = screen.getByText("注册表").closest("button")!;
      expect(btn.innerHTML).toContain("text-[#00d4ff]");
    });

    it("非活跃按钮应有降低透明度样式", () => {
      mockPathname = "/";
      render(<BottomNav />);
      const btn = screen.getByText("灰度").closest("button")!;
      expect(btn.innerHTML).toContain("text-[rgba(0,212,255,0.25)]");
    });
  });
});
