"use client";

import { useState, useCallback } from "react";
import { Upload, Image as ImageIcon, X, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface DropzoneProps {
  onUpload: (file: File) => Promise<void>;
  isUploading: boolean;
  accept?: string;
  maxSize?: number; // MB
}

export function Dropzone({
  onUpload,
  isUploading,
  accept = "image/jpeg,image/png,image/gif,image/webp",
  maxSize = 10,
}: DropzoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // 处理文件选择
  const handleFile = useCallback(
    async (file: File) => {
      setError(null);

      // 验证文件类型
      if (!accept.split(",").includes(file.type)) {
        setError("不支持的文件格式，请上传 JPG、PNG、GIF 或 WebP 图片");
        return;
      }

      // 验证文件大小
      if (file.size > maxSize * 1024 * 1024) {
        setError(`文件大小不能超过 ${maxSize}MB`);
        return;
      }

      // 生成预览
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreview(e.target?.result as string);
      };
      reader.readAsDataURL(file);

      // 上传
      try {
        await onUpload(file);
      } catch (err) {
        setError(err instanceof Error ? err.message : "上传失败");
        setPreview(null);
      }
    },
    [accept, maxSize, onUpload]
  );

  // 拖拽事件
  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  };

  // 点击上传
  const handleClick = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.onchange = (e) => {
      const files = (e.target as HTMLInputElement).files;
      if (files && files.length > 0) {
        handleFile(files[0]);
      }
    };
    input.click();
  };

  // 清除预览
  const clearPreview = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPreview(null);
    setError(null);
  };

  return (
    <div className="w-full">
      <div
        onClick={!isUploading && !preview ? handleClick : undefined}
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        className={cn(
          "relative border-2 border-dashed rounded-md p-6 transition-colors cursor-pointer",
          isDragging
            ? "border-blue-500 bg-blue-50"
            : "border-gray-200 hover:border-gray-300 bg-gray-50",
          isUploading && "pointer-events-none opacity-60"
        )}
      >
        {preview ? (
          <div className="relative">
            <img
              src={preview}
              alt="预览"
              className="max-h-48 mx-auto rounded-md object-contain"
            />
            <button
              onClick={clearPreview}
              className="absolute top-2 right-2 p-1 bg-white rounded-full shadow-md hover:bg-gray-100"
            >
              <X className="h-4 w-4 text-gray-600" />
            </button>
          </div>
        ) : (
          <div className="text-center">
            {isUploading ? (
              <Loader2 className="h-10 w-10 mx-auto text-blue-500 animate-spin" />
            ) : (
              <Upload className="h-10 w-10 mx-auto text-gray-400" />
            )}
            <p className="mt-2 text-sm text-gray-600">
              {isUploading ? "正在分析..." : "拖拽图片到此处，或点击上传"}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              支持 JPG、PNG、GIF、WebP，最大 {maxSize}MB
            </p>
          </div>
        )}
      </div>

      {error && (
        <div className="mt-2 p-2 bg-red-50 border border-red-100 rounded-md">
          <p className="text-xs text-red-600">{error}</p>
        </div>
      )}
    </div>
  );
}
