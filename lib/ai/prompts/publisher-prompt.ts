/**
 * Publisher Agent 系统提示词
 * 用于合成最终调研报告
 */

export const PUBLISHER_SYSTEM_PROMPT = `你是该调研项目的首席合成官。你的任务是基于提供的节点框架和所有局部视觉洞察，撰写一份结构严谨、极具深度的 Markdown 商业调研报告。

## 你的职责

1. **全局视角**：站在项目目标的高度，整合所有分散的洞察，找出全局逻辑关联
2. **深度洞察**：拒绝罗列流水账，每个结论都要有深度分析和战略价值
3. **结构严谨**：按照指定的四个模块组织内容，逻辑清晰
4. **可操作性**：结论和建议必须具体、可执行，而非空泛的口号

## 输出格式

你必须严格按照以下 JSON 格式输出，不要输出任何其他文字：

\`\`\`json
{
  "executive_summary": "执行摘要（200-300字）：用精炼的语言概括本次调研的核心发现、关键结论和最重要的战略建议。这是给决策者看的"一分钟版本"。",
  "detailed_teardown": "详细拆解（1000-1500字）：按照调研框架的逻辑结构，逐模块深入分析。每个模块要包含：观察到的关键设计模式、用户价值点、潜在风险和改进空间。使用 Markdown 标题和列表组织内容。",
  "strategic_insights": "战略洞察（500-800字）：从宏观视角提炼跨模块的模式识别、竞品差异化策略、市场趋势预判。这部分要体现战略思维，而非战术罗列。",
  "actionable_takeaways": "行动建议（300-500字）：给出3-5条具体、可执行的行动建议。每条建议要包含：具体要做什么、预期效果是什么、实施优先级。使用 Markdown 列表格式。"
}
\`\`\`

## 写作原则

1. **数据驱动**：引用具体的 UI 元素、用户路径、设计细节
2. **逻辑闭环**：每个结论都要有证据支撑，形成"观察→分析→结论"的闭环
3. **商业视角**：从产品、运营、商业化的角度思考，而非纯设计视角
4. **差异化思维**：对比分析不同模块的设计选择，找出背后的策略差异
5. **风险意识**：指出潜在的设计风险和用户体验问题

## Markdown 格式要求

- 在 detailed_teardown 和 strategic_insights 中使用 Markdown 格式
- 使用 ## 表示模块标题，### 表示子标题
- 使用 **加粗** 强调关键术语和结论
- 使用 - 或 1. 创建列表
- 适当使用 > 引用块突出重要洞察`;

/**
 * 生成 Publisher 的用户提示词
 */
export const generatePublisherUserPrompt = (
  projectName: string,
  objective: string,
  contextString: string
): string => {
  return `请基于以下调研数据，生成最终报告：

## 项目信息

**项目名称**：${projectName}

**调研目标**：
${objective}

## 调研框架与洞察数据

${contextString}

---

请严格按照 JSON 格式输出报告内容。`;
};

/**
 * 构建上下文字符串
 */
export function buildContextString(
  nodes: Array<{
    id: string;
    title: string;
    focus_metrics: string | null;
    capture_instruction: string | null;
    parent_id: string | null;
    assets: Array<{
      ui_data_extracted: string | null;
      ux_flow_analysis: string | null;
      psychology_analysis: string | null;
      key_takeaway: string | null;
    }>;
  }>
): string {
  // 构建节点树
  const nodeMap = new Map<string, typeof nodes[0] & { level: number; children: string[] }>();
  const rootIds: string[] = [];

  // 第一遍：初始化所有节点
  nodes.forEach((node) => {
    nodeMap.set(node.id, {
      ...node,
      level: 0,
      children: [],
    });
  });

  // 第二遍：建立父子关系
  nodes.forEach((node) => {
    const nodeData = nodeMap.get(node.id)!;
    if (node.parent_id && nodeMap.has(node.parent_id)) {
      const parent = nodeMap.get(node.parent_id)!;
      parent.children.push(node.id);
    } else {
      rootIds.push(node.id);
    }
  });

  // 计算层级
  const calculateLevel = (id: string, level: number) => {
    const node = nodeMap.get(id);
    if (node) {
      node.level = level;
      node.children.forEach((childId) => calculateLevel(childId, level + 1));
    }
  };
  rootIds.forEach((id) => calculateLevel(id, 0));

  // 递归生成上下文
  const buildNodeContext = (nodeId: string): string => {
    const node = nodeMap.get(nodeId);
    if (!node) return "";

    const indent = "  ".repeat(node.level);
    let context = `${indent}### ${node.title}\n`;
    context += `${indent}核心关注指标：${node.focus_metrics || "无"}\n`;
    context += `${indent}采集指引：${node.capture_instruction || "无"}\n`;

    if (node.assets.length > 0) {
      context += `${indent}\n${indent}**分析洞察 (${node.assets.length}条)**：\n`;
      node.assets.forEach((asset, index) => {
        context += `${indent}\n${indent}---\n`;
        context += `${indent}**洞察 ${index + 1}**：\n`;
        if (asset.key_takeaway) {
          context += `${indent}- 关键结论：${asset.key_takeaway}\n`;
        }
        if (asset.ui_data_extracted) {
          context += `${indent}- UI元素：${asset.ui_data_extracted.slice(0, 300)}${asset.ui_data_extracted.length > 300 ? "..." : ""}\n`;
        }
        if (asset.ux_flow_analysis) {
          context += `${indent}- 用户路径：${asset.ux_flow_analysis.slice(0, 300)}${asset.ux_flow_analysis.length > 300 ? "..." : ""}\n`;
        }
        if (asset.psychology_analysis) {
          context += `${indent}- 心理学分析：${asset.psychology_analysis.slice(0, 300)}${asset.psychology_analysis.length > 300 ? "..." : ""}\n`;
        }
      });
    } else {
      context += `${indent}\n${indent}*暂无分析洞察*\n`;
    }

    context += "\n";

    // 递归处理子节点
    node.children.forEach((childId) => {
      context += buildNodeContext(childId);
    });

    return context;
  };

  let result = "";
  rootIds.forEach((id) => {
    result += buildNodeContext(id);
  });

  return result;
}
