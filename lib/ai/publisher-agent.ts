/**
 * Publisher Agent 类型定义
 */

export interface PublisherReport {
  executive_summary: string;
  detailed_teardown: string;
  strategic_insights: string;
  actionable_takeaways: string;
}

/**
 * 从 AI 响应中提取 JSON
 */
export function extractPublisherJSON(response: string): PublisherReport | null {
  try {
    // 尝试直接解析
    const parsed = JSON.parse(response);
    if (isValidPublisherReport(parsed)) {
      return parsed;
    }
  } catch {
    // 尝试从 markdown 代码块中提取
    const jsonMatch = response.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[1].trim());
        if (isValidPublisherReport(parsed)) {
          return parsed;
        }
      } catch {
        // 继续尝试其他方式
      }
    }

    // 尝试找到 JSON 对象
    const jsonObjectMatch = response.match(/\{[\s\S]*"executive_summary"[\s\S]*\}/);
    if (jsonObjectMatch) {
      try {
        const parsed = JSON.parse(jsonObjectMatch[0]);
        if (isValidPublisherReport(parsed)) {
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
 * 验证 Publisher 报告
 */
function isValidPublisherReport(obj: unknown): obj is PublisherReport {
  if (!obj || typeof obj !== "object") return false;
  const result = obj as Record<string, unknown>;
  return (
    typeof result.executive_summary === "string" &&
    typeof result.detailed_teardown === "string" &&
    typeof result.strategic_insights === "string" &&
    typeof result.actionable_takeaways === "string"
  );
}

/**
 * 生成完整的 Markdown 报告
 */
export function generateFullMarkdown(
  projectName: string,
  objective: string,
  report: PublisherReport
): string {
  return `# ${projectName} - 调研报告

## 调研目标

${objective}

---

## 执行摘要

${report.executive_summary}

---

## 详细拆解

${report.detailed_teardown}

---

## 战略洞察

${report.strategic_insights}

---

## 行动建议

${report.actionable_takeaways}

---

*本报告由 InsightForge AI 自动生成*
`;
}
