import React from 'react';
import { AlignLeft } from 'lucide-react';
import StructureView from './StructureView';
import { Node, Section } from '../types';

interface SidebarProps {
  leftPanelWidth: number;
  nodes: Node[];
  layoutedNodes: Node[];
  sections: Section[];
  transform: { x: number, y: number, scale: number };
  selectedNodeId: string | null;
  centerOnNode: (id: string) => void;
  toggleCollapse: (id: string) => void;
  handleReparentNode: (nodeId: string, newParentId: string | null) => void;
}

export default function Sidebar({
  leftPanelWidth,
  nodes,
  layoutedNodes,
  sections,
  transform,
  selectedNodeId,
  centerOnNode,
  toggleCollapse,
  handleReparentNode
}: SidebarProps) {
  return (
    <aside className="flex flex-col border-r border-gray-300 bg-gray-100 shrink-0 w-[16vw] h-full">
      <div className="flex flex-col flex-1 overflow-hidden p-2">
        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-2 py-2 shrink-0">Structure View</div>
        <div className="flex-1 overflow-hidden">
          <StructureView
            nodes={nodes}
            layoutedNodes={layoutedNodes}
            sections={sections}
            transform={transform}
            selectedNodeId={selectedNodeId}
            onSelectNode={centerOnNode}
            onToggleCollapse={toggleCollapse}
            onReparent={handleReparentNode}
          />
        </div>
      </div>
    </aside>
  );
}
