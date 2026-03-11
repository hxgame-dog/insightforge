"use client";

import { useState } from "react";
import {
  Eye,
  Layout,
  Brain,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  Clock,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Asset {
  id: string;
  image_url: string;
  ui_data_extracted: string | null;
  ux_flow_analysis: string | null;
  psychology_analysis: string | null;
  key_takeaway: string | null;
  created_at: string;
}

interface AssetCardProps {
  asset: Asset;
  onDelete?: (assetId: string) => void;
}

export function AssetCard({ asset, onDelete }: AssetCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [showFullImage, setShowFullImage] = useState(false);

  const hasAnalysis =
    asset.ui_data_extracted ||
    asset.ux_flow_analysis ||
    asset.psychology_analysis ||
    asset.key_takeaway;

  return (
    <>
      <div className="border border-gray-200 rounded-md overflow-hidden bg-white">
        {/* 图片预览 */}
        <div
          className="relative cursor-pointer group"
          onClick={() => setShowFullImage(true)}
        >
          <img
            src={asset.image_url}
            alt="截图"
            className="w-full h-48 object-cover object-top"
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
            <Eye className="h-8 w-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
          <div className="absolute bottom-2 right-2 flex items-center gap-1 text-xs text-white bg-black/50 px-2 py-1 rounded">
            <Clock className="h-3 w-3" />
            {new Date(asset.created_at).toLocaleString()}
          </div>
        </div>

        {/* 分析结果 */}
        {hasAnalysis && (
          <div className="p-4">
            {/* 关键结论 - 始终显示 */}
            {asset.key_takeaway && (
              <div className="mb-3 p-3 bg-amber-50 border border-amber-100 rounded-md">
                <div className="flex items-center gap-2 mb-1">
                  <Lightbulb className="h-4 w-4 text-amber-600" />
                  <span className="text-xs font-medium text-amber-800">关键结论</span>
                </div>
                <p className="text-sm text-amber-900">{asset.key_takeaway}</p>
              </div>
            )}

            {/* 展开按钮 */}
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
            >
              {isExpanded ? (
                <>
                  <ChevronUp className="h-4 w-4" />
                  收起详细分析
                </>
              ) : (
                <>
                  <ChevronDown className="h-4 w-4" />
                  展开详细分析
                </>
              )}
            </button>

            {/* 详细分析 */}
            {isExpanded && (
              <div className="mt-3 space-y-3">
                {/* UI/数据元素 */}
                {asset.ui_data_extracted && (
                  <div className="p-3 bg-blue-50 border border-blue-100 rounded-md">
                    <div className="flex items-center gap-2 mb-1">
                      <Layout className="h-4 w-4 text-blue-600" />
                      <span className="text-xs font-medium text-blue-800">
                        UI/数据元素
                      </span>
                    </div>
                    <p className="text-sm text-blue-900 whitespace-pre-wrap">
                      {asset.ui_data_extracted}
                    </p>
                  </div>
                )}

                {/* 用户路径推演 */}
                {asset.ux_flow_analysis && (
                  <div className="p-3 bg-green-50 border border-green-100 rounded-md">
                    <div className="flex items-center gap-2 mb-1">
                      <Eye className="h-4 w-4 text-green-600" />
                      <span className="text-xs font-medium text-green-800">
                        用户路径推演
                      </span>
                    </div>
                    <p className="text-sm text-green-900 whitespace-pre-wrap">
                      {asset.ux_flow_analysis}
                    </p>
                  </div>
                )}

                {/* 设计心理学分析 */}
                {asset.psychology_analysis && (
                  <div className="p-3 bg-purple-50 border border-purple-100 rounded-md">
                    <div className="flex items-center gap-2 mb-1">
                      <Brain className="h-4 w-4 text-purple-600" />
                      <span className="text-xs font-medium text-purple-800">
                        设计心理学分析
                      </span>
                    </div>
                    <p className="text-sm text-purple-900 whitespace-pre-wrap">
                      {asset.psychology_analysis}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 操作按钮 */}
        {onDelete && (
          <div className="px-4 py-2 border-t border-gray-100 bg-gray-50">
            <button
              onClick={() => onDelete(asset.id)}
              className="flex items-center gap-1 text-xs text-gray-500 hover:text-red-600"
            >
              <Trash2 className="h-3 w-3" />
              删除
            </button>
          </div>
        )}
      </div>

      {/* 全屏图片 */}
      {showFullImage && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setShowFullImage(false)}
        >
          <img
            src={asset.image_url}
            alt="截图"
            className="max-w-full max-h-full object-contain"
          />
          <button
            onClick={() => setShowFullImage(false)}
            className="absolute top-4 right-4 p-2 bg-white rounded-full hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}
    </>
  );
}

// X 图标组件
function X({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}
