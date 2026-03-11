/**
 * AI 配置全局状态管理
 * 使用 Zustand 管理 API Key 和模型选择，支持 localStorage 持久化
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";

// 可用的 Gemini 模型列表
export const GEMINI_MODELS = [
  { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash", description: "快速响应，适合一般任务" },
  { id: "gemini-1.5-pro", name: "Gemini 1.5 Pro", description: "高性能模型，适合复杂推理" },
  { id: "gemini-1.5-flash", name: "Gemini 1.5 Flash", description: "轻量快速，适合简单任务" },
] as const;

export type GeminiModelId = (typeof GEMINI_MODELS)[number]["id"];

// 默认模型
export const DEFAULT_MODEL: GeminiModelId = "gemini-2.0-flash";

// 连接状态类型
export type ConnectionStatus = "idle" | "testing" | "connected" | "error";

// AI 状态接口
interface AIState {
  // API Key (持久化存储)
  apiKey: string;
  // 当前选择的模型
  selectedModel: GeminiModelId;
  // 连接状态
  connectionStatus: ConnectionStatus;
  // 上次测试的错误信息
  lastError: string | null;
  // 上次成功连接的时间
  lastConnectedAt: Date | null;
}

// AI 操作接口
interface AIActions {
  setApiKey: (key: string) => void;
  setSelectedModel: (model: GeminiModelId) => void;
  setConnectionStatus: (status: ConnectionStatus) => void;
  setLastError: (error: string | null) => void;
  markConnected: () => void;
  reset: () => void;
  getCurrentModelInfo: () => (typeof GEMINI_MODELS)[number] | undefined;
}

// 初始状态
const initialState: AIState = {
  apiKey: "",
  selectedModel: DEFAULT_MODEL,
  connectionStatus: "idle",
  lastError: null,
  lastConnectedAt: null,
};

// 创建 Store (带持久化)
export const useAIStore = create<AIState & AIActions>()(
  persist(
    (set, get) => ({
      ...initialState,

      setApiKey: (key: string) => {
        set({
          apiKey: key,
          connectionStatus: "idle",
          lastError: null,
        });
      },

      setSelectedModel: (model: GeminiModelId) => {
        set({
          selectedModel: model,
          connectionStatus: "idle",
          lastError: null,
        });
      },

      setConnectionStatus: (status: ConnectionStatus) => {
        set({ connectionStatus: status });
      },

      setLastError: (error: string | null) => {
        set({ lastError: error });
      },

      markConnected: () => {
        set({
          connectionStatus: "connected",
          lastError: null,
          lastConnectedAt: new Date(),
        });
      },

      reset: () => {
        set(initialState);
      },

      getCurrentModelInfo: () => {
        const { selectedModel } = get();
        return GEMINI_MODELS.find((m) => m.id === selectedModel);
      },
    }),
    {
      name: "insightforge-ai-config",
      // 持久化字段到 localStorage
      partialize: (state) => ({
        apiKey: state.apiKey,
        selectedModel: state.selectedModel,
        lastConnectedAt: state.lastConnectedAt,
      }),
    }
  )
);

// 选择器 hooks - 优化性能，避免不必要的重渲染
export const useApiKey = () => useAIStore((state) => state.apiKey);
export const useSelectedModel = () => useAIStore((state) => state.selectedModel);
export const useConnectionStatus = () => useAIStore((state) => state.connectionStatus);
