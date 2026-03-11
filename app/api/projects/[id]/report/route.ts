/**
 * 项目报告 API 路由
 * GET /api/projects/[id]/report
 * 获取项目的最终报告
 */

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const project = await prisma.project.findUnique({
      where: { id },
      include: {
        report: true,
      },
    });

    if (!project) {
      return NextResponse.json(
        { success: false, error: "项目不存在" },
        { status: 404 }
      );
    }

    if (!project.report) {
      return NextResponse.json(
        { success: false, error: "报告尚未生成" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        project: {
          id: project.id,
          name: project.name,
          objective: project.objective,
          status: project.status,
        },
        report: project.report,
      },
    });
  } catch (error: unknown) {
    console.error("Get report error:", error);
    return NextResponse.json(
      { success: false, error: "获取报告失败" },
      { status: 500 }
    );
  }
}
