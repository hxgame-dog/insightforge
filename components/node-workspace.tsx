"use client";

import { useState, useEffect, useCallback } from "react";
import { Target, Camera, Image as ImageIcon, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Dropzone } from "./dropzone";
import { AssetCard } from "./asset-card";
import { useAIStore } from "@/store/useAIStore";
import { fileToBase64, getMimeType } from "@/lib/ai/vision-agent";
import type { FrameworkNode } from "./framework-tree";

interface Asset {
  id: string;
  image_url: string;
  ui_data_extracted: string | null;
  ux_flow_analysis: string | null;
  psychology_analysis: string | null;
  key_takeaway: string | null;
  created_at: string;
}

interface NodeWorkspaceProps {
  node: FrameworkNode | null;
}

export function NodeWorkspace({ node }: NodeWorkspaceProps) {
  const { apiKey, selectedModel, connectionStatus } = useAIStore();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [isLoadingAssets, setIsLoadingAssets] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // 加载节点素材
  useEffect(() => {
    if (!node) {
      setAssets([]);
      return;
    }

    const fetchAssets = async () => {
      setIsLoadingAssets(true);
      try {
        const response = await fetch(`/api/nodes/${node.id}/assets`);
        const data = await response.json();
        if (data.success) {
          setAssets(data.data);
        }
      } catch (error) {
        console.error("Fetch assets error:", error);
      } finally {
        setIsLoadingAssets(false);
      }
    };

    fetchAssets();
  }, [node]);

  // 上传并分析图片
  const handleUpload = useCallback(
    async (file: File) => {
      if (!node) {
        toast.error("请先选择一个节点");
        return;
      }

      if (!apiKey || connectionStatus !== "connected") {
        toast.error("请先配置并测试 API Key");
        return;
      }

      setIsUploading(true);

      try {
        const base64 = await fileToBase64(file);
        const mimeType = getMimeType(file);

        const response = await fetch("/api/vision", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nodeId: node.id,
            nodeTitle: node.title,
            focusMetrics: node.focus_metrics,
            captureInstruction: node.capture_instruction,
            imageBase64: base64,
            mimeType,
            apiKey,
            model: selectedModel,
          }),
        });

        const data = await response.json();

        if (data.success) {
          toast.success("分析完成！");
          // 刷新素材列表
          const assetsResponse = await fetch(`/api/nodes/${node.id}/assets`);
          const assetsData = await assetsResponse.json();
          if (assetsData.success) {
            setAssets(assetsData.data);
          }
        } else {
          toast.error(data.error || "分析失败");
        }
      } catch (error) {
        console.error("Upload error:", error);
        toast.error("上传失败，请重试");
      } finally {
        setIsUploading(false);
      }
    },
    [node, apiKey, connectionStatus, selectedModel]
  );

  // 删除素材
  const handleDelete = async (assetId: string) => {
    if (!node) return;

    try {
      const response = await fetch(`/api/nodes/${node.id}/assets?assetId=${assetId}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (data.success) {
        toast.success("删除成功");
        setAssets(assets.filter((a) => a.id !== assetId));
      } else {
        toast.error(data.error || "删除失败");
      }
    } catch (error) {
      console.error("Delete error:", error);
      toast.error("删除失败");
    }
  };

  // 空状态
  if (!node) {
    return (
      <div className="h-full flex items-center justify-center text-gray-500">
        <div className="text-center">
          <Target className="h-12 w-12 mx-auto mb-3 text-gray-300" />
          <p>选择左侧节点开始调研</p>
        </div>
      </div>
    );
  }

  const canUpload = apiKey && connectionStatus === "connected";

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-6 space-y-6">
        {/* 节点信息 */}
        <div className="space-y-4">
          {/* 标题 */}
          <div>
            <h2 className="text-xl font-bold text-gray-900">{node.title}</h2>
          </div>

          {/* 核心关注指标 */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Target className="h-4 w-4 text-blue-600" />
              <h3 className="text-sm font-medium text-gray-700">核心关注指标</h3>
            </div>
            <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded-md">
              {node.focus_metrics || "暂无"}
            </p>
          </div>

          {/* 截图与采集指引 - 突出显示 */}
          <div className="p-4 bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 rounded-md">
            <div className="flex items-center gap-2 mb-2">
              <Camera className="h-5 w-5 text-green-600" />
              <h3 className="text-sm font-semibold text-green-800">操作指引</h3>
            </div>
            <p className="text-sm text-green-700">{node.capture_instruction || "暂无采集指引"}</p>
          </div>
        </div>

        {/* 分隔线 */}
        <div className="border-t border-gray-200" />

        {/* 上传区域 */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <ImageIcon className="h-4 w-4 text-gray-600" />
            <h3 className="text-sm font-medium text-gray-700">上传截图</h3>
          </div>

          {!canUpload && (
            <div className="mb-3 p-3 bg-amber-50 border border-amber-200 rounded-md">
              <p className="text-xs text-amber-800">
                请先在首页配置并测试 API Key 连接后再上传分析。
              </p>
            </div>
          )}

          <Dropzone onUpload={handleUpload} isUploading={isUploading} />
        </div>

        {/* 已上传的素材 */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="h-4 w-4 text-gray-600" />
            <h3 className="text-sm font-medium text-gray-700">
              分析结果 ({assets.length})
            </h3>
          </div>

          {isLoadingAssets ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
            </div>
          ) : assets.length === 0 ? (
            <div className="text-center py-8 bg-gray-50 rounded-md border border-dashed border-gray-200">
              <ImageIcon className="h-8 w-8 mx-auto mb-2 text-gray-300" />
              <p className="text-sm text-gray-500">暂无分析结果</p>
              <p className="text-xs text-gray-400 mt-1">上传截图后将自动进行 AI 分析</p>
            </div>
          ) : (
            <div className="space-y-4">
              {assets.map((asset) => (
                <AssetCard key={asset.id} asset={asset} onDelete={handleDelete} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
