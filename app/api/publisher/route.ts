/**
 * Publisher Agent API 路由
 * POST /api/publisher
 * 合成最终调研报告
 */

import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { prisma } from "@/lib/prisma";
import {
  PUBLISHER_SYSTEM_PROMPT,
  generatePublisherUserPrompt,
  buildContextString,
} from "@/lib/ai/prompts/publisher-prompt";
import {
  extractPublisherJSON,
  generateFullMarkdown,
} from "@/lib/ai/publisher-agent";

interface PublisherRequest {
  projectId: string;
  apiKey: string;
  model?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: PublisherRequest = await request.json();
    const { projectId, apiKey, model = "gemini-2.0-flash" } = body;

    // 参数验证
    if (!projectId) {
      return NextResponse.json(
        { success: false, error: "项目 ID 不能为空" },
        { status: 400 }
      );
    }

    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: "API Key 不能为空" },
        { status: 400 }
      );
    }

    // 查询项目及所有相关数据
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        framework_nodes: {
          include: {
            assets: true,
          },
        },
        report: true,
      },
    });

    if (!project) {
      return NextResponse.json(
        { success: false, error: "项目不存在" },
        { status: 404 }
      );
    }

    // 检查是否有节点和素材
    const totalAssets = project.framework_nodes.reduce(
      (acc, node) => acc + node.assets.length,
      0
    );

    if (project.framework_nodes.length === 0) {
      return NextResponse.json(
        { success: false, error: "项目暂无调研框架，请先运行 Planner Agent" },
        { status: 400 }
      );
    }

    if (totalAssets === 0) {
      return NextResponse.json(
        { success: false, error: "项目暂无分析素材，请先上传截图进行分析" },
        { status: 400 }
      );
    }

    // 构建上下文字符串
    const contextString = buildContextString(project.framework_nodes);

    // 调用 Gemini API
    const genAI = new GoogleGenerativeAI(apiKey);
    const geminiModel = genAI.getGenerativeModel({ model });

    const userPrompt = generatePublisherUserPrompt(
      project.name,
      project.objective,
      contextString
    );

    const result = await geminiModel.generateContent([
      { text: PUBLISHER_SYSTEM_PROMPT },
      { text: userPrompt },
    ]);

    const responseText = result.response.text();

    // 解析 JSON 响应
    const reportData = extractPublisherJSON(responseText);

    if (!reportData) {
      console.error("Failed to parse Publisher response:", responseText);
      return NextResponse.json(
        {
          success: false,
          error: "AI 返回的报告数据格式无效，请重试",
          rawResponse: responseText,
        },
        { status: 500 }
      );
    }

    // 生成完整 Markdown
    const fullMarkdown = generateFullMarkdown(
      project.name,
      project.objective,
      reportData
    );

    // 保存到数据库 (upsert)
    const report = await prisma.report.upsert({
      where: { project_id: projectId },
      create: {
        project_id: projectId,
        executive_summary: reportData.executive_summary,
        detailed_teardown: reportData.detailed_teardown,
        strategic_insights: reportData.strategic_insights,
        actionable_takeaways: reportData.actionable_takeaways,
        full_markdown: fullMarkdown,
        generated_by_model: model,
      },
      update: {
        executive_summary: reportData.executive_summary,
        detailed_teardown: reportData.detailed_teardown,
        strategic_insights: reportData.strategic_insights,
        actionable_takeaways: reportData.actionable_takeaways,
        full_markdown: fullMarkdown,
        generated_by_model: model,
      },
    });

    // 更新项目状态为 COMPLETED
    await prisma.project.update({
      where: { id: projectId },
      data: { status: "COMPLETED" },
    });

    return NextResponse.json({
      success: true,
      data: {
        reportId: report.id,
        report: reportData,
        fullMarkdown,
      },
    });
  } catch (error: unknown) {
    console.error("Publisher API error:", error);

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
      { success: false, error: `生成报告失败: ${errorMessage}` },
      { status: 500 }
    );
  }
}
