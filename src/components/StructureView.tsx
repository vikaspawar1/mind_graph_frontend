import React from 'react';
import { ChevronRight, ChevronDown } from 'lucide-react';
import { Node, Section } from '../types';

interface StructureViewProps {
  nodes: Node[];
  layoutedNodes: Node[];
  sections: Section[];
  transform: { x: number, y: number, scale: number };
  selectedNodeId: string | null;
  onSelectNode: (id: string) => void;
  onToggleCollapse: (id: string) => void;
}

export default function StructureView({ nodes, layoutedNodes, sections, transform, selectedNodeId, onSelectNode, onToggleCollapse }: StructureViewProps) {
  const renderNode = (node: Node, depth: number, isLastChild: boolean = false) => {
    const nodeChildren = nodes.filter(n => n.parentId === node.id);
    const hasChildren = nodeChildren.length > 0;
    const isSelected = selectedNodeId === node.id;
    
    const section = sections.find(s => s.id === node.sectionId);

    return (
      <div key={node.id} className="relative">
        {/* Connection Lines */}
        {depth > 0 && (
          <div className="absolute border-l border-slate-300 pointer-events-none" style={{ left: `${(depth - 1) * 1.25 + 1.1}rem`, top: 0, height: isLastChild ? '1rem' : '100%', zIndex: 1 }} />
        )}
        {depth > 0 && (
          <div className="absolute border-t border-slate-300 pointer-events-none" style={{ left: `${(depth - 1) * 1.25 + 1.1}rem`, top: '1rem', width: '0.75rem', zIndex: 1 }} />
        )}

        {/* Node Item */}
        <div
          onClick={() => onSelectNode(node.id)}
          className={`relative group flex items-center gap-2 px-3 py-2 text-sm cursor-pointer transition-all z-10 min-w-0 mx-1 rounded-lg
            ${isSelected ? 'bg-sky-100 text-sky-900 shadow-sm' : 'text-slate-700 hover:bg-slate-200'}`}
          style={{ marginLeft: `${depth * 1.25 + 0.25}rem` }}
        >
          <div 
            className="w-5 h-5 flex items-center justify-center shrink-0 hover:bg-black/5 rounded transition-colors"
            onClick={(e) => {
              if (hasChildren) {
                e.stopPropagation();
                onToggleCollapse(node.id);
              }
            }}
          >
            {hasChildren ? (
              node.collapsed ? <ChevronRight size={14} className="text-slate-500" /> : <ChevronDown size={14} className="text-slate-500" />
            ) : (
              <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />
            )}
          </div>
          
          <div className="w-3 h-3 rounded-full shrink-0 shadow-inner" style={{ backgroundColor: node.color }} />
          <span className="truncate flex-1 select-none font-semibold tracking-tight">{node.label}</span>
          
          {section && (
            <span className="hidden group-hover:block text-[9px] font-black uppercase tracking-tighter px-1.5 py-0.5 rounded bg-white/80 border border-slate-200" style={{ color: section.color }}>
              {section.title}
            </span>
          )}
        </div>

        {/* Children Rendering */}
        {hasChildren && !node.collapsed && (
          <div className="relative">
            {nodeChildren.map((child, index, arr) => renderNode(child, depth + 1, index === arr.length - 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full h-full overflow-y-auto no-scrollbar pb-20">
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
      
      <div className="flex flex-col py-4 min-h-full w-full">
        {/* Root Nodes */}
        {nodes
          .filter(n => !n.parentId)
          .map((rootNode, index, arr) => renderNode(rootNode, 0, index === arr.length - 1))
        }
      </div>
    </div>
  );
}
