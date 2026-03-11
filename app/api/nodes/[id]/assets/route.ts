/**
 * 节点素材列表 API 路由
 * GET /api/nodes/[id]/assets
 * 获取指定节点的所有素材
 */

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const assets = await prisma.asset.findMany({
      where: { node_id: id },
      orderBy: { created_at: "desc" },
    });

    return NextResponse.json({
      success: true,
      data: assets,
    });
  } catch (error: unknown) {
    console.error("Get assets error:", error);
    return NextResponse.json(
      { success: false, error: "获取素材列表失败" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/nodes/[id]/assets
 * 删除指定素材
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const assetId = searchParams.get("assetId");

    if (!assetId) {
      return NextResponse.json(
        { success: false, error: "素材 ID 不能为空" },
        { status: 400 }
      );
    }

    await prisma.asset.delete({
      where: { id: assetId },
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("Delete asset error:", error);
    return NextResponse.json(
      { success: false, error: "删除素材失败" },
      { status: 500 }
    );
  }
}
