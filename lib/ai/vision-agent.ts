/**
 * Vision Agent 类型定义
 */

export interface VisionAnalysisResult {
  ui_data_extracted: string;
  ux_flow_analysis: string;
  psychology_analysis: string;
  key_takeaway: string;
}

/**
 * 从 AI 响应中提取 JSON
 */
export function extractVisionJSON(response: string): VisionAnalysisResult | null {
  try {
    // 尝试直接解析
    const parsed = JSON.parse(response);
    if (isValidVisionResult(parsed)) {
      return parsed;
    }
  } catch {
    // 尝试从 markdown 代码块中提取
    const jsonMatch = response.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[1].trim());
        if (isValidVisionResult(parsed)) {
          return parsed;
        }
      } catch {
        // 继续尝试其他方式
      }
    }

    // 尝试找到 JSON 对象
    const jsonObjectMatch = response.match(/\{[\s\S]*"ui_data_extracted"[\s\S]*\}/);
    if (jsonObjectMatch) {
      try {
        const parsed = JSON.parse(jsonObjectMatch[0]);
        if (isValidVisionResult(parsed)) {
          return parsed;
        }
      } catch {
        // 解析失败
      }
    }
  }

  return null;
}

/**
 * 验证 Vision 分析结果
 */
function isValidVisionResult(obj: unknown): obj is VisionAnalysisResult {
  if (!obj || typeof obj !== "object") return false;
  const result = obj as Record<string, unknown>;
  return (
    typeof result.ui_data_extracted === "string" &&
    typeof result.ux_flow_analysis === "string" &&
    typeof result.psychology_analysis === "string" &&
    typeof result.key_takeaway === "string"
  );
}

/**
 * 将图片文件转换为 Base64
 */
export function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const result = reader.result as string;
      // 移除 data:image/xxx;base64, 前缀
      const base64 = result.split(",")[1];
      resolve(base64);
    };
    reader.onerror = (error) => reject(error);
  });
}

/**
 * 获取图片的 MIME 类型
 */
export function getMimeType(file: File): string {
  const validTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
  if (validTypes.includes(file.type)) {
    return file.type;
  }
  return "image/jpeg"; // 默认
}
