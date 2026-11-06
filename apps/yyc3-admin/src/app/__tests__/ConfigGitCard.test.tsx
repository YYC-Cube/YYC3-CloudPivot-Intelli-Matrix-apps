/**
 * @file: ConfigGitCard.test.tsx
 * @description: 配置 Git 化治理卡片组件测试 —— 提交/历史/diff/回滚/YAML 导入导出
 * @author: YanYuCloudCube Team
 * @version: v1.0.0
 * @created: 2026-10-07
 * @updated: 2026-10-07
 * @status: active
 * @tags: [test], [config], [git], [component], [admin]
 * @trace_id: YYC3-admin-config-git-ui-test-001
 */

// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { ConfigGitCard } from "../modules/admin/ConfigGitCard";
import { clearHistory } from "../lib/config-git";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("../hooks/useI18n", () => ({
  useI18n: () => ({ t: (key: string) => key, locale: "zh-CN", setLocale: vi.fn() }),
}));

// URL.createObjectURL 下载桩
beforeEach(() => {
  localStorage.clear();
  clearHistory("config");
  Object.defineProperty(URL, "createObjectURL", { value: () => "blob:mock", configurable: true });
  Object.defineProperty(URL, "revokeObjectURL", { value: () => undefined, configurable: true });
});

const renderCard = () =>
  render(<ConfigGitCard center="config" getCurrentData={() => ({ pages: { dashboard: { title: "仪表板" } } })} />);

describe("ConfigGitCard 组件", () => {
  it("渲染空历史提示与提交控件", () => {
    renderCard();
    expect(screen.getByTestId("config-git-card-config")).toBeInTheDocument();
    expect(screen.getByText(/暂无快照/)).toBeInTheDocument();
    expect(screen.getByTestId("git-commit-btn-config")).toBeInTheDocument();
  });

  it("提交快照出现在历史顶部", () => {
    renderCard();
    fireEvent.change(screen.getByTestId("git-commit-input-config"), { target: { value: "首次提交" } });
    fireEvent.click(screen.getByTestId("git-commit-btn-config"));
    expect(screen.getByText("首次提交")).toBeInTheDocument();
    expect(screen.getByText("最新")).toBeInTheDocument();
  });

  it("两次提交后可对比 diff", async () => {
    renderCard();
    fireEvent.click(screen.getByTestId("git-commit-btn-config"));
    fireEvent.change(screen.getByTestId("git-commit-input-config"), { target: { value: "第二次" } });
    fireEvent.click(screen.getByTestId("git-commit-btn-config"));
    await waitFor(() => expect(screen.getAllByText(/第二次|快照/).length).toBeGreaterThan(0));

    fireEvent.change(screen.getByTestId("git-diff-select-A-config"), { target: { value: screen.getAllByTestId("git-diff-select-A-config")[0].querySelectorAll("option")[1].value } });
    fireEvent.change(screen.getByTestId("git-diff-select-B-config"), { target: { value: screen.getAllByTestId("git-diff-select-B-config")[0].querySelectorAll("option")[1].value } });
    fireEvent.click(screen.getByTestId("git-diff-btn-config"));
    // 数据源恒定 → 无差异
    expect(screen.getByTestId("git-diff-result-config")).toHaveTextContent(/无差异/);
  });

  it("YAML 导入：校验预览后确认落为快照", async () => {
    renderCard();
    fireEvent.click(screen.getByTestId("git-commit-btn-config")); // 先有一个基线快照
    fireEvent.click(screen.getByTestId("git-import-btn-config"));
    const textarea = screen.getByTestId("git-import-textarea-config");
    fireEvent.change(textarea, { target: { value: "pages:\n  dashboard:\n    title: 新标题\n" } });
    fireEvent.click(screen.getByTestId("git-import-preview-btn-config"));
    await waitFor(() => {
      expect(screen.getByTestId("git-import-preview-config")).toHaveTextContent(/差异 1 项/);
    });
    fireEvent.click(screen.getByTestId("git-import-confirm-btn-config"));
    await waitFor(() => {
      // 导入后历史应有两条
      expect(screen.getByTestId("git-history-config").textContent).toContain("YAML 导入");
    });
  });

  it("非法 YAML 校验被拒（顶层数组触发『顶层必须是对象』闸门）", () => {
    renderCard();
    fireEvent.click(screen.getByTestId("git-commit-btn-config"));
    fireEvent.click(screen.getByTestId("git-import-btn-config"));
    fireEvent.change(screen.getByTestId("git-import-textarea-config"), { target: { value: "- item1\n- item2\n" } });
    fireEvent.click(screen.getByTestId("git-import-preview-btn-config"));
    expect(screen.queryByTestId("git-import-preview-config")).not.toBeInTheDocument();
    expect(screen.getByTestId("git-import-confirm-btn-config")).toBeDisabled();
  });
});
