/**
 * Planner Agent 类型定义
 * 用于 AI 返回的框架节点结构
 */

export interface PlannerNode {
  title: string;
  focus_metrics: string;
  capture_instruction: string;
  children: PlannerNode[];
}

export interface PlannerResponse {
  framework: PlannerNode[];
}

/**
 * 扁平化框架节点，用于数据库存储
 */
export interface FlattenedNode {
  id: string;
  title: string;
  focus_metrics: string;
  capture_instruction: string;
  parent_id: string | null;
  sort_order: number;
  children: FlattenedNode[];
}

/**
 * 生成 UUID
 */
export function generateUUID(): string {
  return crypto.randomUUID();
}

/**
 * 将树状结构扁平化，保留父子关系
 */
export function flattenFramework(
  nodes: PlannerNode[],
  parentId: string | null = null,
  startOrder: number = 0
): FlattenedNode[] {
  const result: FlattenedNode[] = [];
  let currentOrder = startOrder;

  for (const node of nodes) {
    const nodeId = generateUUID();
    const flattenedNode: FlattenedNode = {
      id: nodeId,
      title: node.title,
      focus_metrics: node.focus_metrics,
      capture_instruction: node.capture_instruction,
      parent_id: parentId,
      sort_order: currentOrder,
      children: [],
    };

    // 递归处理子节点
    if (node.children && node.children.length > 0) {
      const childResults = flattenFramework(node.children, nodeId, 0);
      flattenedNode.children = childResults;
      result.push(flattenedNode);
      result.push(...childResults);
    } else {
      result.push(flattenedNode);
    }

    currentOrder++;
  }

  return result;
}

/**
 * 从 AI 响应中提取 JSON
 */
export function extractJSONFromResponse(response: string): PlannerResponse | null {
  try {
    // 尝试直接解析
    const parsed = JSON.parse(response);
    if (parsed.framework && Array.isArray(parsed.framework)) {
      return parsed as PlannerResponse;
    }
  } catch {
    // 尝试从 markdown 代码块中提取
    const jsonMatch = response.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[1].trim());
        if (parsed.framework && Array.isArray(parsed.framework)) {
          return parsed as PlannerResponse;
        }
      } catch {
        // 继续尝试其他方式
      }
    }

    // 尝试找到 JSON 对象
    const jsonObjectMatch = response.match(/\{[\s\S]*"framework"[\s\S]*\}/);
    if (jsonObjectMatch) {
      try {
        const parsed = JSON.parse(jsonObjectMatch[0]);
        if (parsed.framework && Array.isArray(parsed.framework)) {
          return parsed as PlannerResponse;
        }
      } catch {
        // 解析失败
      }
    }
  }

  return null;
}

/**
 * 验证框架节点结构
 */
export function validateFrameworkNode(node: PlannerNode): boolean {
  if (!node.title || typeof node.title !== "string") return false;
  if (!node.focus_metrics || typeof node.focus_metrics !== "string") return false;
  if (!node.capture_instruction || typeof node.capture_instruction !== "string") return false;
  if (node.children && !Array.isArray(node.children)) return false;
  if (node.children) {
    for (const child of node.children) {
      if (!validateFrameworkNode(child)) return false;
    }
  }
  return true;
}

/**
 * 验证整个框架响应
 */
export function validatePlannerResponse(response: PlannerResponse): boolean {
  if (!response.framework || !Array.isArray(response.framework)) return false;
  for (const node of response.framework) {
    if (!validateFrameworkNode(node)) return false;
  }
  return true;
}
