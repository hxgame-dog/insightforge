/**
 * Planner Agent API 路由
 * POST /api/planner
 * 接收调研目标，使用 AI 生成树状框架，保存到数据库
 */

import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { prisma } from "@/lib/prisma";
import {
  PLANNER_SYSTEM_PROMPT,
  generatePlannerUserPrompt,
} from "@/lib/ai/prompts/planner-prompt";
import {
  PlannerResponse,
  extractJSONFromResponse,
  validatePlannerResponse,
  generateUUID,
} from "@/lib/ai/planner-agent";

interface PlannerRequest {
  objective: string;
  apiKey: string;
  model?: string;
}

interface FrameworkNodeData {
  title: string;
  focus_metrics: string;
  capture_instruction: string;
  children: FrameworkNodeData[];
}

/**
 * 递归创建框架节点
 */
async function createFrameworkNodes(
  nodes: FrameworkNodeData[],
  projectId: string,
  parentId: string | null = null,
  startOrder: number = 0
): Promise<number> {
  let count = 0;

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    const nodeId = generateUUID();

    await prisma.frameworkNode.create({
      data: {
        id: nodeId,
        project_id: projectId,
        parent_id: parentId,
        title: node.title,
        focus_metrics: node.focus_metrics,
        capture_instruction: node.capture_instruction,
        sort_order: startOrder + i,
      },
    });

    count++;

    // 递归创建子节点
    if (node.children && node.children.length > 0) {
      count += await createFrameworkNodes(node.children, projectId, nodeId, 0);
    }
  }

  return count;
}

export async function POST(request: NextRequest) {
  try {
    const body: PlannerRequest = await request.json();
    const { objective, apiKey, model = "gemini-2.0-flash" } = body;

    // 参数验证
    if (!objective || objective.trim() === "") {
      return NextResponse.json(
        { success: false, error: "调研目标不能为空" },
        { status: 400 }
      );
    }

    if (!apiKey || apiKey.trim() === "") {
      return NextResponse.json(
        { success: false, error: "API Key 不能为空" },
        { status: 400 }
      );
    }

    // 调用 Gemini API
    const genAI = new GoogleGenerativeAI(apiKey);
    const geminiModel = genAI.getGenerativeModel({ model });

    const userPrompt = generatePlannerUserPrompt(objective);

    const result = await geminiModel.generateContent([
      { text: PLANNER_SYSTEM_PROMPT },
      { text: userPrompt },
    ]);

    const responseText = result.response.text();

    // 解析 JSON 响应
    const plannerResponse = extractJSONFromResponse(responseText);

    if (!plannerResponse) {
      console.error("Failed to parse AI response:", responseText);
      return NextResponse.json(
        {
          success: false,
          error: "AI 返回的数据格式无效，请重试",
          rawResponse: responseText,
        },
        { status: 500 }
      );
    }

    // 验证响应结构
    if (!validatePlannerResponse(plannerResponse)) {
      return NextResponse.json(
        {
          success: false,
          error: "AI 返回的框架结构不完整，请重试",
        },
        { status: 500 }
      );
    }

    // 创建项目和框架节点
    const projectId = generateUUID();
    const projectName = objective.slice(0, 100) + (objective.length > 100 ? "..." : "");

    await prisma.$transaction(async (tx) => {
      // 创建项目
      await tx.project.create({
        data: {
          id: projectId,
          name: projectName,
          objective: objective,
          status: "IN_PROGRESS",
        },
      });

      // 创建框架节点
      await createFrameworkNodes(plannerResponse.framework, projectId);
    });

    // 获取创建的节点数量
    const nodeCount = await prisma.frameworkNode.count({
      where: { project_id: projectId },
    });

    return NextResponse.json({
      success: true,
      data: {
        projectId,
        nodeCount,
        framework: plannerResponse.framework,
      },
    });
  } catch (error: unknown) {
    console.error("Planner API error:", error);

    const errorMessage = error instanceof Error ? error.message : "未知错误";

    if (errorMessage.includes("API_KEY") || errorMessage.includes("invalid")) {
      return NextResponse.json(
        { success: false, error: "API Key 无效" },
        { status: 401 }
      );
    }

    if (errorMessage.includes("quota") || errorMessage.includes("rate")) {
      return NextResponse.json(
        { success: false, error: "API 配额已用尽或请求频率超限" },
        { status: 429 }
      );
    }

    return NextResponse.json(
      { success: false, error: `生成框架失败: ${errorMessage}` },
      { status: 500 }
    );
  }
}
