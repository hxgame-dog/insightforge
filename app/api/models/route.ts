/**
 * 模型可用性检测 API
 * POST /api/models
 * 根据 API Key 检测候选 Gemini 模型是否可用
 */

import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { CANDIDATE_MODELS } from "@/lib/ai/models";

interface ModelsRequest {
  apiKey: string;
}

export async function POST(request: NextRequest) {
  try {
    const body: ModelsRequest = await request.json();
    const { apiKey } = body;

    if (!apiKey || apiKey.trim() === "") {
      return NextResponse.json(
        { success: false, error: "API Key 不能为空" },
        { status: 400 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);

    const results = await Promise.all(
      CANDIDATE_MODELS.map(async (meta) => {
        try {
          const model = genAI.getGenerativeModel({ model: meta.id });
          const res = await model.generateContent("Return strictly the word 'OK'");
          const text = res.response.text();
          const ok = typeof text === "string" && text.length > 0;
          return {
            id: meta.id,
            name: meta.name,
            description: meta.description,
            available: ok,
          };
        } catch (error: unknown) {
          const message =
            error instanceof Error ? error.message : "未知错误";
          // 区分网络错误与 Key/权限错误，便于前端提示
          const isNetworkError =
            message.includes("Error fetching") ||
            message.includes("fetch") ||
            message.includes("ECONNREFUSED") ||
            message.includes("ENOTFOUND") ||
            message.includes("ETIMEDOUT") ||
            message.includes("network");
          return {
            id: meta.id,
            name: meta.name,
            description: meta.description,
            available: false,
            error: message,
            errorType: isNetworkError ? "network" : "api",
          };
        }
      })
    );

    const allFailed = results.every((r) => !r.available);
    const firstFailed = results.find((r) => r.error);
    const networkRelated = firstFailed && "errorType" in firstFailed && firstFailed.errorType === "network";

    return NextResponse.json({
      success: true,
      data: {
        models: results,
        allFailed,
        hint: allFailed && networkRelated
          ? "network"
          : allFailed && firstFailed
            ? "key_or_quota"
            : null,
      },
    });
  } catch (error: unknown) {
    console.error("Models API error:", error);
    return NextResponse.json(
      { success: false, error: "检测模型失败" },
      { status: 500 }
    );
  }
}

