import React, { useState } from 'react';
import { AlignLeft, Share2, Link as LinkIcon, GitBranch, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import BlockEditor from './BlockEditor';
import { Node, Edge, Section } from '../types';

interface PropertiesPanelProps {
  rightPanelWidth: number;
  selectedNodeIds: string[];
  selectedNode: Node | undefined;
  setNodes: (updater: Node[] | ((prev: Node[]) => Node[])) => void;
  nodes: Node[];
  edges: Edge[];
  sections: Section[];
  className?: string;
}

export default function PropertiesPanel({
  rightPanelWidth,
  selectedNodeIds,
  selectedNode,
  setNodes,
  nodes,
  edges,
  sections,
  className
}: PropertiesPanelProps) {
  const [showConnectionDetails, setShowConnectionDetails] = useState(false);

  const directConnections = selectedNode ? [
    ...(selectedNode.parentId ? [nodes.find(n => n.id === selectedNode.parentId)].filter(Boolean) as Node[] : []),
    ...nodes.filter(n => n.parentId === selectedNode.id)
  ] : [];

  const indirectConnections = selectedNode ? edges
    .filter(e => e.type === 'indirect' && (e.sourceId === selectedNode.id || e.targetId === selectedNode.id))
    .map(e => {
      const otherId = e.sourceId === selectedNode.id ? e.targetId : e.sourceId;
      return nodes.find(n => n.id === otherId);
    })
    .filter(Boolean) as Node[] : [];
  return (
    <aside className={`flex flex-col border-l border-slate-300 bg-white shrink-0 shadow-[-4px_0_12px_rgba(0,0,0,0.02)] ${className || ''}`} style={{ width: rightPanelWidth }}>

      <div className="flex items-center h-12 px-6 border-b border-slate-200 shrink-0 bg-slate-50/50">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-widest">
          <AlignLeft size={16} className="text-slate-400" />
          <span>Description</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
        {selectedNodeIds.length === 1 && selectedNode ? (
          <>
            <div className="space-y-4 mb-4">
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Node ID</label>
                  <div className="text-[11px] font-mono text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 w-full">
                    {selectedNode.id}
                  </div>
                </div>
                <div className="flex-1">
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Section</label>
                  <select
                    className="w-full text-[11px] font-medium text-slate-600 bg-slate-50 px-2 py-1.5 rounded-lg border border-slate-100 outline-none focus:ring-2 focus:ring-blue-500/20"
                    value={selectedNode.sectionId || ''}
                    onChange={(e) => setNodes(prev => prev.map(n => n.id === selectedNode.id ? { ...n, sectionId: e.target.value || undefined } : n))}
                  >
                    <option value="">No Section</option>
                    {sections.map(s => (
                      <option key={s.id} value={s.id}>{s.title}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Label</label>
                <input
                  type="text"
                  value={selectedNode.label}
                  onChange={(e) => setNodes(prev => prev.map(n => n.id === selectedNode.id ? { ...n, label: e.target.value } : n))}
                  className="w-full text-base font-semibold border-2 border-slate-100 rounded-xl px-4 py-2 text-slate-800 outline-none focus:ring-4 focus:ring-blue-500/5 focus:border-blue-500 transition-all font-medium"
                  placeholder="Enter node label..."
                />
              </div>
            </div>

            <div className="flex-1 flex flex-col min-h-0">
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Content</label>
              <div className="flex-1 bg-white border border-slate-200 rounded-xl p-4 overflow-hidden focus-within:ring-2 focus-within:ring-blue-500/20 focus-within:border-blue-500 transition-all shadow-sm">

                <BlockEditor
                  nodeId={selectedNode.id}
                  initialBlocks={selectedNode.description}
                  onSave={(blocks) => setNodes(prev => prev.map(n => n.id === selectedNode.id ? { ...n, description: blocks } : n))}
                />
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Connections</label>
                <div 
                  className="relative"
                  onMouseEnter={() => setShowConnectionDetails(true)}
                  onMouseLeave={() => setShowConnectionDetails(false)}
                >
                  <div className="p-1.5 rounded-lg bg-slate-50 text-slate-400 hover:text-blue-500 hover:bg-blue-50 cursor-pointer transition-all">
                    <ArrowRight size={14} />
                  </div>

                  <AnimatePresence>
                    {showConnectionDetails && (
                      <motion.div
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        className="absolute right-full mr-3 top-0 w-64 bg-white rounded-xl shadow-2xl border border-slate-200 p-4 z-50 overflow-hidden"
                      >
                        <div className="space-y-4">
                          <div>
                            <div className="flex items-center gap-2 mb-2 text-blue-600">
                              <GitBranch size={12} strokeWidth={3} />
                              <span className="text-[10px] font-black uppercase tracking-tighter">Direct Connections</span>
                            </div>
                            {directConnections.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {directConnections.map(n => (
                                  <div key={n.id} className="px-2 py-1 bg-slate-50 border border-slate-100 rounded text-[10px] font-medium text-slate-600 truncate max-w-full">
                                    {n.label || 'Unnamed'}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="text-[10px] text-slate-400 italic">No hierarchy connections</div>
                            )}
                          </div>

                          <div>
                            <div className="flex items-center gap-2 mb-2 text-indigo-500">
                              <Share2 size={12} strokeWidth={3} />
                              <span className="text-[10px] font-black uppercase tracking-tighter">Indirect Connections</span>
                            </div>
                            {indirectConnections.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {indirectConnections.map(n => (
                                  <div key={n.id} className="px-2 py-1 bg-indigo-50/50 border border-indigo-100 rounded text-[10px] font-medium text-indigo-700 truncate max-w-full">
                                    {n.label || 'Unnamed'}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="text-[10px] text-slate-400 italic">No associations</div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
              
              <div className="flex items-center gap-4 text-xs">
                <div className="flex items-center gap-1.5 text-slate-500 font-medium">
                  <GitBranch size={12} className="text-slate-400" />
                  <span>{directConnections.length}</span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-500 font-medium">
                  <Share2 size={12} className="text-slate-400" />
                  <span>{indirectConnections.length}</span>
                </div>
              </div>
            </div>
          </>
        ) : selectedNodeIds.length > 1 ? (
          <div className="flex items-center justify-center h-full text-slate-400 text-sm">
            {selectedNodeIds.length} nodes selected
          </div>
        ) : (
          <div className="flex items-center justify-center h-full text-slate-400 text-sm">
            Select a node to edit
          </div>
        )}
      </div>
    </aside>
  );
}
