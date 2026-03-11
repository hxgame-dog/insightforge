"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, FolderOpen, Settings, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ModelSettings } from "@/components/model-settings";
import { useAIStore } from "@/store/useAIStore";
import { toast } from "sonner";

interface ProjectItem {
  id: string;
  name: string;
  status: string;
  nodeCount: number;
  createdAt: string;
}

export default function Home() {
  const router = useRouter();
  const { connectionStatus } = useAIStore();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [isLoadingProjects, setIsLoadingProjects] = useState(true);
  const [showSettings, setShowSettings] = useState(false);

  // 加载项目列表
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await fetch("/api/projects");
        const data = await response.json();
        if (data.success) {
          setProjects(data.data);
        }
      } catch (error) {
        console.error("Fetch projects error:", error);
      } finally {
        setIsLoadingProjects(false);
      }
    };

    fetchProjects();
  }, []);

  // 检查是否可以创建项目
  const canCreateProject = connectionStatus === "connected";

  return (
    <main className="min-h-screen bg-gray-50">
      {/* 头部 */}
      <header className="border-b border-gray-200 bg-white">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">InsightForge</h1>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowSettings(!showSettings)}
            >
              <Settings className="h-4 w-4" />
              设置
            </Button>
            <Button
              size="sm"
              onClick={() => router.push("/projects/new")}
              disabled={!canCreateProject}
            >
              <Plus className="h-4 w-4" />
              新建项目
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* 设置面板 */}
        {showSettings && (
          <div className="mb-8">
            <ModelSettings />
          </div>
        )}

        {/* 连接提示 */}
        {!canCreateProject && !showSettings && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-md">
            <p className="text-sm text-amber-800">
              请先配置并测试 API Key 连接后再创建项目。点击右上角「设置」按钮进行配置。
            </p>
          </div>
        )}

        {/* 项目列表 */}
        <div>
          <h2 className="text-lg font-medium text-gray-900 mb-4">我的项目</h2>

          {isLoadingProjects ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
            </div>
          ) : projects.length === 0 ? (
            <div className="text-center py-12 bg-white border border-gray-200 rounded-md">
              <FolderOpen className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p className="text-gray-500 mb-4">暂无项目</p>
              <Button
                onClick={() => router.push("/projects/new")}
                disabled={!canCreateProject}
              >
                <Plus className="h-4 w-4" />
                创建第一个项目
              </Button>
            </div>
          ) : (
            <div className="grid gap-3">
              {projects.map((project) => (
                <div
                  key={project.id}
                  onClick={() => router.push(`/projects/${project.id}`)}
                  className="p-4 bg-white border border-gray-200 rounded-md hover:border-gray-300 cursor-pointer transition-colors"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-medium text-gray-900">{project.name}</h3>
                      <p className="text-sm text-gray-500 mt-1">
                        {project.nodeCount} 个节点 · {project.status}
                      </p>
                    </div>
                    <div className="text-xs text-gray-400">
                      {new Date(project.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
