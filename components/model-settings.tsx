"use client";

import { useState } from "react";
import { Eye, EyeOff, Loader2, CheckCircle2, XCircle, Settings2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAIStore, GEMINI_MODELS, GeminiModelId } from "@/store/useAIStore";

interface ModelInfo {
  id: string;
  name: string;
  description: string;
  available: boolean;
  error?: string;
}

/**
 * 模型设置组件
 * 用于配置 Gemini API Key 和选择模型
 */
export function ModelSettings() {
  const {
    apiKey,
    selectedModel,
    connectionStatus,
    lastError,
    lastConnectedAt,
    setApiKey,
    setSelectedModel,
    setConnectionStatus,
    setLastError,
    markConnected,
    reset,
  } = useAIStore();

  const [showApiKey, setShowApiKey] = useState(false);
  const [localApiKey, setLocalApiKey] = useState(apiKey);
  const [availableModels, setAvailableModels] = useState<ModelInfo[] | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  // 处理 API Key 变更
  const handleApiKeyChange = (value: string) => {
    setLocalApiKey(value);
    setAvailableModels(null);
    if (connectionStatus !== "idle") {
      setConnectionStatus("idle");
      setLastError(null);
    }
  };

  // 扫描可用模型
  const handleTestConnection = async () => {
    if (!localApiKey.trim()) {
      toast.error("请先输入 API Key");
      return;
    }

    // 保存 API Key
    setApiKey(localApiKey.trim());
    setConnectionStatus("testing");
    setLastError(null);
    setIsScanning(true);

    try {
      const res = await fetch("/api/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: localApiKey.trim() }),
      });
      const data = await res.json();

      if (!data.success) {
        setConnectionStatus("error");
        setLastError(data.error || "检测失败");
        toast.error(data.error || "检测失败");
        return;
      }

      const models: ModelInfo[] = data.data.models;
      setAvailableModels(models);

      const usable = models.filter((m) => m.available);
      const hint = data.data.hint;

      if (usable.length === 0) {
        setConnectionStatus("error");
        if (hint === "network") {
          const msg =
            "无法连接 Google API（网络错误）。请确认：1) 当前网络能访问 Google（如在境内需使用代理/VPN）；2) 服务器或本机未被防火墙拦截 generativelanguage.googleapis.com。";
          setLastError(msg);
          toast.error("网络无法访问 Google API");
        } else {
          const firstError = models.find((m) => m.error)?.error;
          const detail = firstError
            ? `（示例: ${firstError.slice(0, 80)}${firstError.length > 80 ? "…" : ""}）`
            : "";
          setLastError(
            `当前 API Key 不支持任何候选模型，请检查额度或权限。${detail}`
          );
          toast.error("当前 API Key 不支持任何候选模型");
        }
      } else {
        // 如果当前选择的模型不可用，自动切到第一个可用模型
        const current = usable.find((m) => m.id === selectedModel);
        const target = current ?? usable[0];
        if (target.id !== selectedModel) {
          setSelectedModel(target.id as GeminiModelId);
        }
        markConnected();
        toast.success(`检测完成，可用模型: ${usable.map((m) => m.name).join("，")}`);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "连接测试失败";
      setConnectionStatus("error");
      setLastError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsScanning(false);
    }
  };

  // 处理模型选择变更
  const handleModelChange = (value: string) => {
    const model = GEMINI_MODELS.find((m) => m.id === value);
    const info = availableModels?.find((m) => m.id === value);

    if (availableModels && info && !info.available) {
      toast.error("当前 API Key 不支持该模型，请选择已标记为可用的模型");
      return;
    }

    setSelectedModel(value as GeminiModelId);
    toast.info(`已切换到 ${model?.name ?? value}`);
  };

  // 重置配置
  const handleReset = () => {
    reset();
    setLocalApiKey("");
    toast.info("配置已重置");
  };

  // 状态指示灯
  const renderStatusIndicator = () => {
    switch (connectionStatus) {
      case "idle":
        return (
          <div className="flex items-center gap-2 text-gray-500">
            <div className="h-2 w-2 rounded-full bg-gray-300" />
            <span className="text-xs">未测试</span>
          </div>
        );
      case "testing":
        return (
          <div className="flex items-center gap-2 text-blue-600">
            <Loader2 className="h-3 w-3 animate-spin" />
            <span className="text-xs">测试中...</span>
          </div>
        );
      case "connected":
        return (
          <div className="flex items-center gap-2 text-green-600">
            <CheckCircle2 className="h-3 w-3" />
            <span className="text-xs">
              已连接
              {lastConnectedAt && (
                <span className="text-gray-400 ml-1">
                  ({new Date(lastConnectedAt).toLocaleTimeString()})
                </span>
              )}
            </span>
          </div>
        );
      case "error":
        return (
          <div className="flex items-center gap-2 text-red-600">
            <XCircle className="h-3 w-3" />
            <span className="text-xs" title={lastError || ""}>
              连接失败
            </span>
          </div>
        );
    }
  };

  return (
    <div className="w-full max-w-md rounded-md border border-gray-200 bg-white p-4">
      {/* 标题 */}
      <div className="flex items-center gap-2 mb-4">
        <Settings2 className="h-5 w-5 text-gray-700" />
        <h3 className="text-base font-medium text-gray-900">模型设置</h3>
      </div>

      {/* API Key 输入 */}
      <div className="space-y-2 mb-4">
        <label className="text-sm font-medium text-gray-700">API Key</label>
        <div className="relative">
          <Input
            type={showApiKey ? "text" : "password"}
            value={localApiKey}
            onChange={(e) => handleApiKeyChange(e.target.value)}
            placeholder="输入你的 Gemini API Key"
            className="pr-10"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute right-0 top-0 h-9 w-9"
            onClick={() => setShowApiKey(!showApiKey)}
          >
            {showApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        </div>
        <p className="text-xs text-gray-500">
          从{" "}
          <a
            href="https://aistudio.google.com/app/apikey"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:underline"
          >
            Google AI Studio
          </a>{" "}
          获取 API Key。Key 通常以 <strong>AIza</strong> 开头，请核对无多余空格或换行。
        </p>
      </div>

      {/* 模型选择 */}
      <div className="space-y-2 mb-4">
        <label className="text-sm font-medium text-gray-700">选择模型</label>
        <Select value={selectedModel} onValueChange={handleModelChange}>
          <SelectTrigger>
            <SelectValue placeholder="选择一个模型" />
          </SelectTrigger>
          <SelectContent>
            {GEMINI_MODELS.map((model) => {
              const info = availableModels?.find((m) => m.id === model.id);
              const disabled = info && !info.available;
              return (
                <SelectItem key={model.id} value={model.id} disabled={disabled}>
                  <div className="flex flex-col">
                    <span className="font-medium">{model.name}</span>
                    <span className="text-xs text-gray-500">
                      {model.description}
                      {info && <> {info.available ? "· 可用" : "· 不可用"}</>}
                    </span>
                  </div>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </div>

      {/* 当前模型信息 */}
      <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-sm mb-4">
        <Sparkles className="h-4 w-4 text-amber-500" />
        <span className="text-xs text-gray-600">
          当前: {GEMINI_MODELS.find((m) => m.id === selectedModel)?.name}
        </span>
      </div>

      {/* 状态指示器 */}
      <div className="flex items-center justify-between p-2 bg-gray-50 rounded-sm mb-4">
        <span className="text-xs text-gray-600">连接状态</span>
        {renderStatusIndicator()}
      </div>

      {/* 错误信息 */}
      {lastError && (
        <div className="p-2 bg-red-50 border border-red-100 rounded-sm mb-4">
          <p className="text-xs text-red-600">{lastError}</p>
        </div>
      )}

      {/* 操作按钮 */}
      <div className="flex gap-2">
        <Button
          onClick={handleTestConnection}
          disabled={connectionStatus === "testing" || isScanning || !localApiKey.trim()}
          className="flex-1"
        >
          {connectionStatus === "testing" || isScanning ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              检测中
            </>
          ) : (
            "检测可用模型"
          )}
        </Button>
        <Button variant="outline" onClick={handleReset}>
          重置
        </Button>
      </div>
    </div>
  );
}
