/**
 * Gemini AI 客户端服务
 * 提供统一的 AI 模型调用接口
 */

import { GoogleGenerativeAI } from "@google/generative-ai";

// 连接测试结果类型
export interface ConnectionTestResult {
  success: boolean;
  message: string;
  error?: string;
}

/**
 * 测试 Gemini API 连接
 * 发送极简 prompt 验证 API Key 是否有效
 */
export async function testGeminiConnection(
  apiKey: string,
  modelId: string
): Promise<ConnectionTestResult> {
  if (!apiKey || apiKey.trim() === "") {
    return {
      success: false,
      message: "API Key 不能为空",
      error: "INVALID_API_KEY",
    };
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: modelId });

    // 发送极简测试请求
    const result = await model.generateContent("Return strictly the word 'OK'");
    const response = result.response.text();

    if (response) {
      return {
        success: true,
        message: `连接成功! 模型 ${modelId} 响应正常`,
      };
    }

    return {
      success: false,
      message: "模型响应为空",
      error: "EMPTY_RESPONSE",
    };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "未知错误";

    // 解析常见错误类型
    if (errorMessage.includes("API_KEY_INVALID") || errorMessage.includes("invalid")) {
      return {
        success: false,
        message: "API Key 无效，请检查是否正确",
        error: "INVALID_API_KEY",
      };
    }

    if (errorMessage.includes("not found") || errorMessage.includes("model")) {
      return {
        success: false,
        message: `模型 ${modelId} 不可用`,
        error: "MODEL_NOT_FOUND",
      };
    }

    if (errorMessage.includes("quota") || errorMessage.includes("rate")) {
      return {
        success: false,
        message: "API 配额已用尽或请求频率超限",
        error: "QUOTA_EXCEEDED",
      };
    }

    return {
      success: false,
      message: `连接失败: ${errorMessage}`,
      error: "CONNECTION_ERROR",
    };
  }
}

/**
 * 创建 Gemini 客户端实例
 */
export function createGeminiClient(apiKey: string) {
  if (!apiKey) {
    throw new Error("API Key 是必需的");
  }
  return new GoogleGenerativeAI(apiKey);
}

/**
 * 获取生成模型实例
 */
export function getGenerativeModel(apiKey: string, modelId: string) {
  const genAI = createGeminiClient(apiKey);
  return genAI.getGenerativeModel({ model: modelId });
}
