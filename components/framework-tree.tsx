"use client";

import { useState } from "react";
import { ChevronRight, ChevronDown, FileText, Folder, FolderOpen } from "lucide-react";
import { cn } from "@/lib/utils";

interface FrameworkNode {
  id: string;
  title: string;
  focus_metrics: string | null;
  capture_instruction: string | null;
  parent_id: string | null;
  sort_order: number;
  children: FrameworkNode[];
}

interface TreeNodeProps {
  node: FrameworkNode;
  level: number;
  selectedId: string | null;
  onSelect: (node: FrameworkNode) => void;
}

function TreeNode({ node, level, selectedId, onSelect }: TreeNodeProps) {
  const [isExpanded, setIsExpanded] = useState(level < 2);
  const hasChildren = node.children && node.children.length > 0;
  const isSelected = selectedId === node.id;

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-1 px-2 py-1.5 rounded-sm cursor-pointer transition-colors",
          isSelected
            ? "bg-gray-900 text-white"
            : "hover:bg-gray-100 text-gray-700"
        )}
        style={{ paddingLeft: `${level * 12 + 8}px` }}
        onClick={() => onSelect(node)}
      >
        {/* 展开/折叠按钮 */}
        {hasChildren && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(!isExpanded);
            }}
            className="p-0.5 hover:bg-gray-200 rounded-sm"
          >
            {isExpanded ? (
              <ChevronDown className="h-3.5 w-3.5" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5" />
            )}
          </button>
        )}

        {/* 图标 */}
        {hasChildren ? (
          isExpanded ? (
            <FolderOpen className="h-4 w-4 text-amber-500" />
          ) : (
            <Folder className="h-4 w-4 text-amber-500" />
          )
        ) : (
          <FileText className="h-4 w-4 text-gray-400" />
        )}

        {/* 标题 */}
        <span className="text-sm truncate flex-1">{node.title}</span>
      </div>

      {/* 子节点 */}
      {hasChildren && isExpanded && (
        <div>
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              level={level + 1}
              selectedId={selectedId}
              onSelect={onSelect}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface FrameworkTreeProps {
  nodes: FrameworkNode[];
  selectedId: string | null;
  onSelect: (node: FrameworkNode) => void;
}

export function FrameworkTree({ nodes, selectedId, onSelect }: FrameworkTreeProps) {
  if (!nodes || nodes.length === 0) {
    return (
      <div className="p-4 text-center text-gray-500 text-sm">
        暂无框架节点
      </div>
    );
  }

  return (
    <div className="py-2">
      {nodes.map((node) => (
        <TreeNode
          key={node.id}
          node={node}
          level={0}
          selectedId={selectedId}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}

export type { FrameworkNode };
