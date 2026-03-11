/**
 * 项目详情 API 路由
 * GET /api/projects/[id]
 * 获取项目及其所有框架节点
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
        framework_nodes: {
          orderBy: { sort_order: "asc" },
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

    // 构建树状结构
    const nodeMap = new Map<
      string,
      (typeof project.framework_nodes)[0] & { children: typeof project.framework_nodes }
    >();

    // 初始化所有节点
    for (const node of project.framework_nodes) {
      nodeMap.set(node.id, { ...node, children: [] });
    }

    // 构建树状结构
    const rootNodes: (typeof project.framework_nodes)[0][] = [];
    for (const node of project.framework_nodes) {
      const nodeWithChildren = nodeMap.get(node.id)!;
      if (node.parent_id && nodeMap.has(node.parent_id)) {
        const parent = nodeMap.get(node.parent_id)!;
        parent.children.push(nodeWithChildren);
      } else {
        rootNodes.push(nodeWithChildren);
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        ...project,
        frameworkTree: rootNodes,
      },
    });
  } catch (error: unknown) {
    console.error("Get project error:", error);
    return NextResponse.json(
      { success: false, error: "获取项目失败" },
      { status: 500 }
    );
  }
}
