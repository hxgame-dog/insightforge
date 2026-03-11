"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Download, Loader2, FileText, Calendar, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface ReportData {
  id: string;
  executive_summary: string;
  detailed_teardown: string;
  strategic_insights: string;
  actionable_takeaways: string;
  full_markdown: string;
  generated_by_model: string;
  created_at: string;
}

interface ProjectData {
  id: string;
  name: string;
  objective: string;
  status: string;
}

export default function ReportPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.id as string;

  const [project, setProject] = useState<ProjectData | null>(null);
  const [report, setReport] = useState<ReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchReport = async () => {
      try {
        const response = await fetch(`/api/projects/${projectId}/report`);
        const data = await response.json();

        if (data.success) {
          setProject(data.data.project);
          setReport(data.data.report);
        } else {
          toast.error(data.error || "报告不存在");
          router.push(`/projects/${projectId}`);
        }
      } catch (error) {
        console.error("Fetch report error:", error);
        toast.error("加载报告失败");
      } finally {
        setIsLoading(false);
      }
    };

    fetchReport();
  }, [projectId, router]);

  // 下载 Markdown
  const handleDownload = () => {
    if (!report || !project) return;

    const blob = new Blob([report.full_markdown], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.name}-调研报告.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast.success("报告已下载");
  };

  if (isLoading) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-gray-400" />
          <p className="text-gray-500">加载报告中...</p>
        </div>
      </main>
    );
  }

  if (!report || !project) {
    return null;
  }

  return (
    <main className="min-h-screen bg-gray-50">
      {/* 头部导航 */}
      <header className="border-b border-gray-200 bg-white sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => router.push(`/projects/${projectId}`)}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-lg font-bold text-gray-900">{project.name}</h1>
              <p className="text-xs text-gray-500">调研报告</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-xs text-gray-500 flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {new Date(report.created_at).toLocaleDateString()}
            </div>
            <Button size="sm" onClick={handleDownload}>
              <Download className="h-4 w-4" />
              下载报告
            </Button>
          </div>
        </div>
      </header>

      {/* 报告内容 */}
      <article className="max-w-4xl mx-auto px-4 py-8">
        {/* 调研目标 */}
        <div className="mb-8 p-4 bg-blue-50 border border-blue-100 rounded-md">
          <h2 className="text-sm font-medium text-blue-800 mb-2">调研目标</h2>
          <p className="text-sm text-blue-700">{project.objective}</p>
        </div>

        {/* 执行摘要 */}
        <section className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <FileText className="h-5 w-5 text-gray-700" />
            <h2 className="text-xl font-bold text-gray-900">执行摘要</h2>
          </div>
          <div className="prose prose-sm max-w-none bg-white p-6 border border-gray-200 rounded-md">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {report.executive_summary}
            </ReactMarkdown>
          </div>
        </section>

        {/* 详细拆解 */}
        <section className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <FileText className="h-5 w-5 text-gray-700" />
            <h2 className="text-xl font-bold text-gray-900">详细拆解</h2>
          </div>
          <div className="prose prose-sm max-w-none bg-white p-6 border border-gray-200 rounded-md">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {report.detailed_teardown}
            </ReactMarkdown>
          </div>
        </section>

        {/* 战略洞察 */}
        <section className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="h-5 w-5 text-amber-600" />
            <h2 className="text-xl font-bold text-gray-900">战略洞察</h2>
          </div>
          <div className="prose prose-sm max-w-none bg-gradient-to-br from-amber-50 to-orange-50 p-6 border border-amber-200 rounded-md">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {report.strategic_insights}
            </ReactMarkdown>
          </div>
        </section>

        {/* 行动建议 */}
        <section className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="h-5 w-5 text-green-600" />
            <h2 className="text-xl font-bold text-gray-900">行动建议</h2>
          </div>
          <div className="prose prose-sm max-w-none bg-gradient-to-br from-green-50 to-emerald-50 p-6 border border-green-200 rounded-md">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {report.actionable_takeaways}
            </ReactMarkdown>
          </div>
        </section>

        {/* 完整报告 */}
        <section className="mb-8">
          <div className="flex items-center gap-2 mb-4">
            <FileText className="h-5 w-5 text-gray-700" />
            <h2 className="text-xl font-bold text-gray-900">完整报告</h2>
          </div>
          <div className="prose prose-sm max-w-none bg-white p-6 border border-gray-200 rounded-md">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {report.full_markdown}
            </ReactMarkdown>
          </div>
        </section>

        {/* 页脚 */}
        <footer className="text-center text-xs text-gray-400 pt-8 border-t border-gray-100">
          <p>本报告由 InsightForge AI 自动生成</p>
          <p className="mt-1">模型: {report.generated_by_model}</p>
        </footer>
      </article>
    </main>
  );
}
