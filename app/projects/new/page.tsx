"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Sparkles, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAIStore } from "@/store/useAIStore";
import { toast } from "sonner";

export default function NewProjectPage() {
  const router = useRouter();
  const { apiKey, selectedModel, connectionStatus } = useAIStore();
  const [objective, setObjective] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  // 检查是否已配置 API Key
  const isReady = apiKey && connectionStatus === "connected";

  // 提交表单
  const handleSubmit = async () => {
    if (!objective.trim()) {
      toast.error("请输入调研目标");
      return;
    }

    if (!apiKey) {
      toast.error("请先配置 API Key");
      return;
    }

    setIsGenerating(true);

    try {
      const response = await fetch("/api/planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          objective: objective.trim(),
          apiKey,
          model: selectedModel,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success(`框架生成成功！共 ${data.data.nodeCount} 个节点`);
        router.push(`/projects/${data.data.projectId}`);
      } else {
        toast.error(data.error || "生成失败，请重试");
      }
    } catch (error) {
      console.error("Generate error:", error);
      toast.error("网络错误，请重试");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <main className="min-h-screen bg-gray-50">
      {/* 头部导航 */}
      <header className="border-b border-gray-200 bg-white">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push("/")}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-xl font-bold text-gray-900">新建调研项目</h1>
        </div>
      </header>

      {/* 主要内容 */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* 状态提示 */}
        {!isReady && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-md">
            <p className="text-sm text-amber-800">
              请先在首页配置并测试 API Key 连接后再创建项目。
            </p>
          </div>
        )}

        {/* 输入区域 */}
        <div className="bg-white border border-gray-200 rounded-md p-6">
          <div className="flex items-center gap-2 mb-4">
            <Target className="h-5 w-5 text-gray-600" />
            <h2 className="text-lg font-medium text-gray-900">调研目标</h2>
          </div>

          <p className="text-sm text-gray-500 mb-4">
            描述你想要调研的目标，AI 将自动为你拆解成可执行的树状框架。
          </p>

          <textarea
            value={objective}
            onChange={(e) => setObjective(e.target.value)}
            placeholder="例如：分析竞品「原神」的用户注册与新手引导流程，找出提升留存率的关键设计点..."
            className="w-full h-48 px-4 py-3 border border-gray-200 rounded-md text-sm resize-none focus:outline-none focus:ring-1 focus:ring-gray-900 placeholder:text-gray-400"
            disabled={isGenerating}
          />

          <div className="mt-4 flex items-center justify-between">
            <p className="text-xs text-gray-400">
              当前模型: <span className="font-medium text-gray-600">{selectedModel}</span>
            </p>
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => router.push("/")}
                disabled={isGenerating}
              >
                取消
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={!isReady || isGenerating || !objective.trim()}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    生成中...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    生成框架
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* 示例提示 */}
        <div className="mt-6 p-4 bg-gray-100 rounded-md">
          <h3 className="text-sm font-medium text-gray-700 mb-2">示例目标</h3>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• 分析竞品「王者荣耀」的社交系统设计，包括好友、组队、公会功能</li>
            <li>• 研究「抖音」的用户增长策略，重点关注新用户引导和裂变机制</li>
            <li>• 对比「小红书」与「知乎」的内容分发逻辑，分析推荐算法差异</li>
          </ul>
        </div>
      </div>
    </main>
  );
}
