/**
 * Vision Agent API 路由
 * POST /api/vision
 * 接收图片，使用 Gemini 多模态能力分析并存储
 */

import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { prisma } from "@/lib/prisma";
import { VISION_SYSTEM_PROMPT, generateVisionUserPrompt } from "@/lib/ai/prompts/vision-prompt";
import { extractVisionJSON, VisionAnalysisResult } from "@/lib/ai/vision-agent";

interface VisionRequest {
  nodeId: string;
  nodeTitle: string;
  focusMetrics: string | null;
  captureInstruction: string | null;
  imageBase64: string;
  mimeType: string;
  apiKey: string;
  model?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: VisionRequest = await request.json();
    const {
      nodeId,
      nodeTitle,
      focusMetrics,
      captureInstruction,
      imageBase64,
      mimeType,
      apiKey,
      model = "gemini-2.0-flash",
    } = body;

    // 参数验证
    if (!nodeId) {
      return NextResponse.json({ success: false, error: "节点 ID 不能为空" }, { status: 400 });
    }

    if (!imageBase64 || !mimeType) {
      return NextResponse.json({ success: false, error: "图片数据不能为空" }, { status: 400 });
    }

    if (!apiKey) {
      return NextResponse.json({ success: false, error: "API Key 不能为空" }, { status: 400 });
    }

    // 验证节点是否存在
    const node = await prisma.frameworkNode.findUnique({
      where: { id: nodeId },
    });

    if (!node) {
      return NextResponse.json({ success: false, error: "节点不存在" }, { status: 404 });
    }

    // 调用 Gemini Vision API
    const genAI = new GoogleGenerativeAI(apiKey);
    const geminiModel = genAI.getGenerativeModel({ model });

    const userPrompt = generateVisionUserPrompt(nodeTitle, focusMetrics, captureInstruction);

    // 构建多模态请求
    const result = await geminiModel.generateContent([
      { text: VISION_SYSTEM_PROMPT },
      {
        inlineData: {
          mimeType,
          data: imageBase64,
        },
      },
      { text: userPrompt },
    ]);

    const responseText = result.response.text();

    // 解析 JSON 响应
    const analysisResult: VisionAnalysisResult | null = extractVisionJSON(responseText);

    if (!analysisResult) {
      console.error("Failed to parse Vision response:", responseText);
      return NextResponse.json(
        {
          success: false,
          error: "AI 返回的分析数据格式无效，请重试",
          rawResponse: responseText,
        },
        { status: 500 }
      );
    }

    // 生成临时图片 URL (使用 data URL)
    const imageUrl = `data:${mimeType};base64,${imageBase64}`;

    // 存储到数据库
    const asset = await prisma.asset.create({
      data: {
        node_id: nodeId,
        image_url: imageUrl,
        ui_data_extracted: analysisResult.ui_data_extracted,
        ux_flow_analysis: analysisResult.ux_flow_analysis,
        psychology_analysis: analysisResult.psychology_analysis,
        key_takeaway: analysisResult.key_takeaway,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        assetId: asset.id,
        analysis: analysisResult,
      },
    });
  } catch (error: unknown) {
    console.error("Vision API error:", error);

    const errorMessage = error instanceof Error ? error.message : "未知错误";

    if (errorMessage.includes("API_KEY") || errorMessage.includes("invalid")) {
      return NextResponse.json({ success: false, error: "API Key 无效" }, { status: 401 });
    }

    if (errorMessage.includes("quota") || errorMessage.includes("rate")) {
      return NextResponse.json(
        { success: false, error: "API 配额已用尽或请求频率超限" },
        { status: 429 }
      );
    }

    return NextResponse.json(
      { success: false, error: `分析失败: ${errorMessage}` },
      { status: 500 }
    );
  }
}
