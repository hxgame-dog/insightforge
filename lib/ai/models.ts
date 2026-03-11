// Gemini 模型元数据与类型定义
// 同时包含当前可用型号与预览型号，检测时按顺序尝试

export type GeminiModelId =
  | "gemini-2.0-flash"
  | "gemini-1.5-pro"
  | "gemini-1.5-flash"
  | "gemini-3.1-pro"
  | "gemini-3.0-pro";

export interface GeminiModelMeta {
  id: GeminiModelId;
  name: string;
  description: string;
}

// 候选模型列表（前后端共用）：先列当前普遍可用的，再列预览
export const CANDIDATE_MODELS: GeminiModelMeta[] = [
  {
    id: "gemini-2.0-flash",
    name: "Gemini 2.0 Flash",
    description: "当前推荐，速度快、上下文大",
  },
  {
    id: "gemini-1.5-pro",
    name: "Gemini 1.5 Pro",
    description: "高性能，适合复杂推理",
  },
  {
    id: "gemini-1.5-flash",
    name: "Gemini 1.5 Flash",
    description: "轻量快速，适合简单任务",
  },
  {
    id: "gemini-3.1-pro",
    name: "Gemini 3.1 Pro",
    description: "预览模型，深度分析（若可用）",
  },
  {
    id: "gemini-3.0-pro",
    name: "Gemini 3.0 Pro",
    description: "预览模型，复杂任务（若可用）",
  },
];

// 默认首选：优先 3.1 Pro，若不可用则检测结果会自动切到第一个可用模型
export const DEFAULT_MODEL_ID: GeminiModelId = "gemini-2.0-flash";

