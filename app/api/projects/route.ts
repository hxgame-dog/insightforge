/**
 * 项目列表 API 路由
 * GET /api/projects
 * 获取所有项目列表
 */

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const projects = await prisma.project.findMany({
      orderBy: { created_at: "desc" },
      include: {
        _count: {
          select: { framework_nodes: true },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: projects.map((p) => ({
        id: p.id,
        name: p.name,
        status: p.status,
        nodeCount: p._count.framework_nodes,
        createdAt: p.created_at,
        updatedAt: p.updated_at,
      })),
    });
  } catch (error: unknown) {
    console.error("Get projects error:", error);
    return NextResponse.json(
      { success: false, error: "获取项目列表失败" },
      { status: 500 }
    );
  }
}
