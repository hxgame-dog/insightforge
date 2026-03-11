"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Loader2, Settings, FileText, FileBarChart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FrameworkTree, FrameworkNode } from "@/components/framework-tree";
import { NodeWorkspace } from "@/components/node-workspace";
import { useAIStore } from "@/store/useAIStore";
import { toast } from "sonner";

interface Project {
  id: string;
  name: string;
  objective: string;
  status: string;
  created_at: string;
  updated_at: string;
  frameworkTree: FrameworkNode[];
}

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;
  const { apiKey, connectionStatus } = useAIStore();

  const [project, setProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedNode, setSelectedNode] = useState<FrameworkNode | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [hasReport, setHasReport] = useState(false);

  // 加载项目数据
  useEffect(() => {
    const fetchProject = async () => {
      try {
        const response = await fetch(`/api/projects/${projectId}`);
        const data = await response.json();

        if (data.success) {
          setProject(data.data);
          // 自动选中第一个节点
          if (data.data.frameworkTree && data.data.frameworkTree.length > 0) {
            setSelectedNode(data.data.frameworkTree[0]);
          }
        } else {
          toast.error("项目不存在");
          router.push("/");
        }
      } catch (error) {
        console.error("Fetch project error:", error);
        toast.error("加载项目失败");
      } finally {
        setIsLoading(false);
      }
    };

    fetchProject();
  }, [projectId, router]);

  // 检查是否有报告
  useEffect(() => {
    const checkReport = async () => {
      try {
        const response = await fetch(`/api/projects/${projectId}/report`);
        if (response.ok) {
          const data = await response.json();
          setHasReport(data.success);
        }
      } catch {
        // 报告不存在
        setHasReport(false);
      }
    };

    if (projectId) {
      checkReport();
    }
  }, [projectId]);

  // 计算节点总数
  const countNodes = (nodes: FrameworkNode[]): number => {
    return nodes.reduce((acc, node) => acc + 1 + countNodes(node.children || []), 0);
  };

  // 生成最终报告
  const handleGenerateReport = async () => {
    if (!apiKey || connectionStatus !== "connected") {
      toast.error("请先配置并测试 API Key");
      return;
    }

    setIsGenerating(true);

    try {
      const response = await fetch("/api/publisher", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          projectId,
          apiKey,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success("报告生成成功！");
        setHasReport(true);
        // 跳转到报告页面
        router.push(`/projects/${projectId}/report`);
      } else {
        toast.error(data.error || "生成失败，请重试");
      }
    } catch (error) {
      console.error("Generate report error:", error);
      toast.error("生成失败，请重试");
    } finally {
      setIsGenerating(false);
    }
  };

  // 查看报告
  const handleViewReport = () => {
    router.push(`/projects/${projectId}/report`);
  };

  if (isLoading) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-gray-400" />
          <p className="text-gray-500">加载中...</p>
        </div>
      </main>
    );
  }

  if (!project) {
    return null;
  }

  const totalNodes = countNodes(project.frameworkTree);
  const canGenerate = apiKey && connectionStatus === "connected";

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col">
      {/* 头部导航 */}
      <header className="border-b border-gray-200 bg-white flex-shrink-0">
        <div className="px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => router.push("/")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-lg font-bold text-gray-900">{project.name}</h1>
              <p className="text-xs text-gray-500">
                {totalNodes} 个节点 · {project.status}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {hasReport ? (
              <Button size="sm" onClick={handleViewReport}>
                <FileBarChart className="h-4 w-4" />
                查看报告
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={handleGenerateReport}
                disabled={!canGenerate || isGenerating}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    生成中...
                  </>
                ) : (
                  <>
                    <FileBarChart className="h-4 w-4" />
                    生成报告
                  </>
                )}
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => router.push("/")}>
              <Settings className="h-4 w-4" />
              设置
            </Button>
          </div>
        </div>
      </header>

      {/* 主内容区 */}
      <div className="flex flex-1 overflow-hidden">
        {/* 左侧树状侧边栏 */}
        <aside className="w-72 border-r border-gray-200 bg-white overflow-y-auto flex-shrink-0">
          <div className="p-3 border-b border-gray-100">
            <h2 className="text-sm font-medium text-gray-700 flex items-center gap-2">
              <FileText className="h-4 w-4" />
              调研框架
            </h2>
          </div>
          <FrameworkTree
            nodes={project.frameworkTree}
            selectedId={selectedNode?.id || null}
            onSelect={setSelectedNode}
          />
        </aside>

        {/* 右侧工作区 */}
        <section className="flex-1 overflow-hidden bg-gray-50">
          <NodeWorkspace node={selectedNode} />
        </section>
      </div>
    </main>
  );
}
