// @vitest-environment jsdom
/**
 * UnifiedModelSelector.test.tsx
 * ============================
 * UnifiedModelSelector 组件测试 — 统一模型选择器
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import type { ConfiguredModel } from "../types";

// Mock react-dom createPortal to render inline
vi.mock("react-dom", async () => {
  const actual = await vi.importActual("react-dom");
  return {
    ...actual,
    createPortal: (children: any) => children,
  };
});

const mockConfiguredModels: ConfiguredModel[] = [
  {
    id: "m1",
    providerId: "ollama",
    providerLabel: "Ollama (本地)",
    model: "llama3.2:3b",
    apiKey: "",
    baseUrl: "http://localhost:11434",
    createdAt: Date.now(),
    lastUsed: null,
    status: "active",
    lastTestResult: {
      steps: [
        { label: "连接", status: "pass", detail: "OK", latencyMs: 5 },
        { label: "推理", status: "pass", detail: "OK", latencyMs: 200 },
      ],
      totalLatencyMs: 205,
      testedAt: Date.now(),
    },
  },
  {
    id: "m2",
    providerId: "deepseek",
    providerLabel: "DeepSeek",
    model: "deepseek-chat",
    apiKey: "sk-xxx",
    baseUrl: "https://api.deepseek.com/v1",
    createdAt: Date.now(),
    lastUsed: Date.now(),
    status: "active",
  },
  {
    id: "m3",
    providerId: "deepseek",
    providerLabel: "DeepSeek",
    model: "deepseek-coder",
    apiKey: "sk-xxx",
    baseUrl: "https://api.deepseek.com/v1",
    createdAt: Date.now(),
    lastUsed: null,
    status: "error",
  },
];

const mockTestConnection = vi.fn().mockResolvedValue(undefined);
const mockFetchOllamaModels = vi.fn().mockResolvedValue([]);

const { mockUseProviderSlice } = vi.hoisted(() => ({
  mockUseProviderSlice: vi.fn(),
}));

vi.mock("../store/slices/provider-slice", () => ({
  useProviderSlice: mockUseProviderSlice,
}));

// Mock GlassCard
vi.mock("../modules/shared/GlassCard", () => ({
  GlassCard: ({ children, className }: any) => (
    <div className={className}>{children}</div>
  ),
}));

import { UnifiedModelSelector, ModelTestCard } from "../modules/monitor/UnifiedModelSelector";

function setupSliceState(overrides: Partial<{
  configuredModels: ConfiguredModel[];
  testingIds: string[];
  activeModelId: string | null;
}> = {}) {
  mockUseProviderSlice.mockReturnValue({
    configuredModels: overrides.configuredModels ?? [...mockConfiguredModels],
    testingIds: overrides.testingIds ?? [],
    activeModelId: overrides.activeModelId ?? null,
    testConnection: mockTestConnection,
    fetchOllamaModels: mockFetchOllamaModels,
  } as any);
}

// Helper to click the trigger button (which shows the placeholder "选择 AI 模型")
function clickTrigger() {
  fireEvent.click(screen.getByText("选择 AI 模型"));
}

describe("UnifiedModelSelector", () => {
  beforeEach(() => {
    setupSliceState();
  });

  afterEach(() => {
    cleanup();
  });

  // ----------------------------------------------------------
  // 触发按钮渲染
  // ----------------------------------------------------------

  describe("触发按钮渲染", () => {
    it("应渲染触发按钮并显示 placeholder 文本", () => {
      const onChange = vi.fn();
      render(
        <UnifiedModelSelector
          value={null}
          onChange={onChange}
          placeholder="自定义占位符"
        />
      );

      expect(screen.getByText("自定义占位符")).toBeInTheDocument();
    });

    it("当 value 匹配到模型时应显示已选模型信息", () => {
      const onChange = vi.fn();
      render(
        <UnifiedModelSelector
          value="m1"
          onChange={onChange}
        />
      );

      expect(screen.getByText("llama3.2:3b")).toBeInTheDocument();
      expect(screen.getByText("Ollama (本地)")).toBeInTheDocument();
    });
  });

  // ----------------------------------------------------------
  // 下拉开关
  // ----------------------------------------------------------

  describe("下拉开关", () => {
    it("点击触发按钮应打开下拉", () => {
      const onChange = vi.fn();
      render(
        <UnifiedModelSelector
          value={null}
          onChange={onChange}
        />
      );

      clickTrigger();

      expect(screen.getByPlaceholderText("搜索模型...")).toBeInTheDocument();
    });
  });

  // ----------------------------------------------------------
  // 搜索过滤
  // ----------------------------------------------------------

  describe("搜索过滤", () => {
    it("搜索输入应过滤模型列表", () => {
      const onChange = vi.fn();
      render(
        <UnifiedModelSelector
          value={null}
          onChange={onChange}
        />
      );

      clickTrigger();

      const searchInput = screen.getByPlaceholderText("搜索模型...");
      fireEvent.change(searchInput, { target: { value: "deepseek" } });

      expect(screen.getByText("deepseek-chat")).toBeInTheDocument();
      expect(screen.queryByText("llama3.2:3b")).not.toBeInTheDocument();
    });
  });

  // ----------------------------------------------------------
  // 模型选择回调
  // ----------------------------------------------------------

  describe("模型选择回调", () => {
    it("选择模型应调用 onChange 并传入 model id 和 model 对象", () => {
      const onChange = vi.fn();
      render(
        <UnifiedModelSelector
          value={null}
          onChange={onChange}
        />
      );

      clickTrigger();

      fireEvent.click(screen.getByText("llama3.2:3b"));

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith("m1", expect.objectContaining({
        id: "m1",
        model: "llama3.2:3b",
      }));
    });
  });

  // ----------------------------------------------------------
  // 空状态
  // ----------------------------------------------------------

  describe("空状态", () => {
    it("没有配置模型时应显示空状态提示", () => {
      setupSliceState({ configuredModels: [] });

      const onChange = vi.fn();
      render(
        <UnifiedModelSelector
          value={null}
          onChange={onChange}
        />
      );

      clickTrigger();

      expect(screen.getByText("未配置模型 — 请在「系统设置 > 模型管理」中添加")).toBeInTheDocument();
    });
  });

  // ----------------------------------------------------------
  // 服务商分组
  // ----------------------------------------------------------

  describe("服务商分组", () => {
    it("showProviderGroup=true 时应渲染服务商分组标签", () => {
      const onChange = vi.fn();
      render(
        <UnifiedModelSelector
          value={null}
          onChange={onChange}
          showProviderGroup={true}
        />
      );

      clickTrigger();

      const ollamaHeaders = screen.getAllByText("Ollama (本地)");
      expect(ollamaHeaders.length).toBeGreaterThan(0);
      const deepseekHeaders = screen.getAllByText("DeepSeek");
      expect(deepseekHeaders.length).toBeGreaterThan(0);
    });
  });

  // ----------------------------------------------------------
  // 测试按钮
  // ----------------------------------------------------------

  describe("测试按钮", () => {
    it("showTestButton=true 时应显示测试按钮", () => {
      const onChange = vi.fn();
      render(
        <UnifiedModelSelector
          value={null}
          onChange={onChange}
          showTestButton={true}
        />
      );

      clickTrigger();

      const testButtons = screen.getAllByTitle("测试连接");
      expect(testButtons.length).toBeGreaterThan(0);
    });
  });

  // ----------------------------------------------------------
  // 紧凑模式
  // ----------------------------------------------------------

  describe("紧凑模式", () => {
    it("compact=true 时应以不同方式渲染", () => {
      const onChange = vi.fn();
      render(
        <UnifiedModelSelector
          value={null}
          onChange={onChange}
          compact={true}
        />
      );

      clickTrigger();

      expect(screen.getByText("llama3.2:3b")).toBeInTheDocument();
    });
  });

  // ----------------------------------------------------------
  // 服务商过滤
  // ----------------------------------------------------------

  describe("服务商过滤", () => {
    it("filterByProvider 应过滤模型列表", () => {
      const onChange = vi.fn();
      render(
        <UnifiedModelSelector
          value={null}
          onChange={onChange}
          filterByProvider={["ollama"]}
        />
      );

      clickTrigger();

      expect(screen.getByText("llama3.2:3b")).toBeInTheDocument();
      expect(screen.queryByText("deepseek-chat")).not.toBeInTheDocument();
    });
  });

  // ----------------------------------------------------------
  // 关闭按钮
  // ----------------------------------------------------------

  describe("关闭按钮", () => {
    it("点击关闭按钮应关闭下拉", () => {
      const onChange = vi.fn();
      render(
        <UnifiedModelSelector
          value={null}
          onChange={onChange}
        />
      );

      clickTrigger();
      expect(screen.getByPlaceholderText("搜索模型...")).toBeInTheDocument();

      fireEvent.click(screen.getByText("关闭"));

      expect(screen.queryByPlaceholderText("搜索模型...")).not.toBeInTheDocument();
    });
  });

  // ----------------------------------------------------------
  // label 渲染
  // ----------------------------------------------------------

  describe("label 渲染", () => {
    it("应渲染默认 label", () => {
      const onChange = vi.fn();
      render(
        <UnifiedModelSelector
          value={null}
          onChange={onChange}
        />
      );

      expect(screen.getByText("选择模型")).toBeInTheDocument();
    });

    it("应渲染自定义 label", () => {
      const onChange = vi.fn();
      render(
        <UnifiedModelSelector
          value={null}
          onChange={onChange}
          label="我的模型"
        />
      );

      expect(screen.getByText("我的模型")).toBeInTheDocument();
    });
  });

  // ----------------------------------------------------------
  // ModelTestCard 子组件
  // ----------------------------------------------------------

  describe("ModelTestCard", () => {
    it("应渲染 ModelTestCard 子组件", () => {
      const onRetest = vi.fn();
      const model = mockConfiguredModels[0];

      render(<ModelTestCard model={model} onRetest={onRetest} />);

      expect(screen.getByText("llama3.2:3b")).toBeInTheDocument();
      expect(screen.getByText("Ollama (本地)")).toBeInTheDocument();
    });

    it("ModelTestCard 应显示测试步骤", () => {
      const onRetest = vi.fn();
      const model = mockConfiguredModels[0];

      render(<ModelTestCard model={model} onRetest={onRetest} />);

      expect(screen.getByText("连接: OK")).toBeInTheDocument();
      expect(screen.getByText("推理: OK")).toBeInTheDocument();
    });

    it("ModelTestCard 应显示重新测试按钮", () => {
      const onRetest = vi.fn();
      const model = mockConfiguredModels[0];

      render(<ModelTestCard model={model} onRetest={onRetest} />);

      expect(screen.getByText("重新测试")).toBeInTheDocument();
    });

    it("ModelTestCard 点击重新测试应调用 onRetest", () => {
      const onRetest = vi.fn();
      const model = mockConfiguredModels[0];

      render(<ModelTestCard model={model} onRetest={onRetest} />);

      fireEvent.click(screen.getByText("重新测试"));
      expect(onRetest).toHaveBeenCalledTimes(1);
    });
  });
});