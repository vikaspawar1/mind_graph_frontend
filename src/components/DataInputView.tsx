import React, { useState, useRef, useEffect } from 'react';
import { Node, Edge, Section, NODE_COLORS, COLORS } from '../types';
import { Plus, Trash2, ChevronRight, ChevronDown, Link, X, AlignLeft, LayoutList } from 'lucide-react';

interface DataInputViewProps {
  nodes: Node[];
  edges: Edge[];
  sections: Section[];
  rootNodeId: string;
  onUpdateNodes: (updater: Node[] | ((prev: Node[]) => Node[])) => void;
  onUpdateEdges: (updater: Edge[] | ((prev: Edge[]) => Edge[])) => void;
  onUpdateSections: (updater: Section[] | ((prev: Section[]) => Section[])) => void;
  onDeleteNode: (id: string) => void;
  onDeleteSection: (sectionId: string) => void;
  onClose: () => void;
}

export default function DataInputView({
  nodes,
  edges,
  sections,
  rootNodeId,
  onUpdateNodes,
  onUpdateEdges,
  onUpdateSections,
  onDeleteNode,
  onDeleteSection,
  onClose
}: DataInputViewProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const handleNodeNameChange = (nodeId: string, newName: string) => {
    onUpdateNodes(nodes.map(n => n.id === nodeId ? { ...n, label: newName } : n));
  };

  const handleAddNode = (sectionId: string, afterNodeId?: string) => {
    const newNode: Node = {
      id: `node_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      label: '',
      color: '#38BDF8',
      points: 3,
      parentId: rootNodeId,
      collapsed: false,
      sectionId: sectionId
    };

    const newNodes = [...nodes];
    if (afterNodeId) {
      const index = newNodes.findIndex(n => n.id === afterNodeId);
      newNodes.splice(index + 1, 0, newNode);
    } else {
      newNodes.push(newNode);
    }
    onUpdateNodes(newNodes);
    setSelectedNodeId(newNode.id);
  };

  const handleAddSection = () => {
    const newSection: Section = {
      id: `section_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      title: 'New Section',
      color: '#94A3B8',
      height: 200
    };
    onUpdateSections([...sections, newSection]);
  };

  return (
    <div className="w-full h-full bg-slate-50 flex flex-col overflow-hidden p-6 md:p-12">
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
      <div className="max-w-7xl w-full mx-auto flex-1 flex gap-8 overflow-hidden">
        <div className="flex-1 relative bg-white rounded-2xl border border-slate-300 shadow-sm flex flex-col overflow-hidden">
          <div
            ref={scrollContainerRef}
            className="flex-1 overflow-auto p-8 pb-4 no-scrollbar scroll-smooth"
          >



            {/* Root Node / Central Idea */}
            {(() => {
              const rootNode = nodes.find(n => n.id === rootNodeId);
              if (!rootNode) return null;
              return (
                <div className="mb-12 group/root">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-1.5 h-6 bg-slate-900 rounded-full" />
                    <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Central Idea</label>
                  </div>
                  <input
                    value={rootNode.label}
                    onChange={(e) => handleNodeNameChange(rootNode.id, e.target.value)}
                    className="w-full text-4xl font-black text-slate-900 bg-transparent border-none outline-none focus:ring-0 placeholder:text-slate-200"
                    placeholder="Central Idea..."
                  />
                </div>
              );
            })()}

            {sections.map((section) => (
              <div key={section.id} className="mb-8 bg-white rounded-xl shadow-sm border border-slate-300 overflow-hidden" style={{ borderLeft: `6px solid ${section.color}` }}>
                <div className="px-4 py-2 border-b border-slate-200 flex items-center justify-between" style={{ backgroundColor: `${section.color}10` }}>
                  <input
                    value={section.title}
                    onChange={(e) => onUpdateSections(sections.map(s => s.id === section.id ? { ...s, title: e.target.value } : s))}
                    className="font-bold text-slate-800 bg-transparent border-none outline-none focus:ring-0 rounded px-1 text-lg"
                  />
                  <button
                    onClick={() => onDeleteSection(section.id)}
                    className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-100/50 rounded-lg transition-all"
                    title="Delete Section and all its nodes"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
                <div className="p-4">
                  {nodes.filter(n => n.sectionId === section.id).map((node) => (
                    <div key={node.id} data-node-id={node.id} className="relative mb-4 group/item">
                      <div
                        className={`flex items-center bg-white border rounded-xl p-2 mt-2 transition-all cursor-pointer
                           ${selectedNodeId === node.id ? 'shadow-md ring-2 ring-blue-500/20' : 'hover:shadow-sm'}`}
                        style={{ 
                          borderLeft: `4px solid ${node.color}`,
                          borderColor: selectedNodeId === node.id ? '#3b82f6' : '#cbd5e1'
                        }}
                        onClick={() => setSelectedNodeId(node.id)}
                      >
                        <div className="w-2" />
                        <div className="w-3.5 h-3.5 rounded-full mr-3 shrink-0 shadow-sm" style={{ backgroundColor: node.color }} />
                        <input
                          autoFocus={selectedNodeId === node.id && node.label === ''}
                          value={node.label}
                          onChange={(e) => handleNodeNameChange(node.id, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddNode(section.id, node.id);
                            }
                          }}
                          placeholder="Node name..."
                          className="flex-1 outline-none text-slate-700  p-1 font-medium bg-transparent cursor-pointer pointer-events-auto"
                        />
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteNode(node.id);
                          }}
                          className="p-1 px-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover/item:opacity-100"
                          title="Delete Node"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}

                  <button
                    onClick={() => handleAddNode(section.id)}
                    className="mt-2 flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700 font-semibold px-2 py-1.5 rounded-lg hover:bg-blue-50 transition-colors"
                  >
                    <Plus size={16} /> Add Node
                  </button>
                </div>
              </div>
            ))}

            {/* Unassigned Nodes (Falling through from Canvas) */}
            {(() => {
              const unassigned = nodes.filter(n => !n.sectionId && n.id !== rootNodeId);
              if (unassigned.length === 0) return null;
              return (
                <div className="mb-8 bg-white rounded-xl shadow-sm border border-slate-300 overflow-hidden" style={{ borderLeft: `6px solid #94A3B8` }}>
                  <div className="px-4 py-2 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                    <span className="font-bold text-slate-500 text-sm uppercase tracking-wider">Unassigned Nodes</span>
                    <span className="text-[10px] text-slate-400 font-medium">Nodes created on canvas with no section</span>
                  </div>
                  <div className="p-4">
                    {unassigned.map((node) => (
                      <div key={node.id} data-node-id={node.id} className="relative mb-4 group/item">
                        <div
                          className={`flex items-center bg-white border rounded-xl p-2 mt-2 transition-all cursor-pointer
                             ${selectedNodeId === node.id ? 'shadow-md ring-2 ring-blue-500/20' : 'hover:shadow-sm'}`}
                          style={{ 
                            borderLeft: `4px solid ${node.color}`,
                            borderColor: selectedNodeId === node.id ? '#3b82f6' : '#cbd5e1'
                          }}
                          onClick={() => setSelectedNodeId(node.id)}
                        >
                          <div className="w-2" />
                          <div className="w-3.5 h-3.5 rounded-full mr-3 shrink-0 shadow-sm" style={{ backgroundColor: node.color }} />
                          <input
                            value={node.label}
                            onChange={(e) => handleNodeNameChange(node.id, e.target.value)}
                            placeholder="Node name..."
                            className="flex-1 outline-none text-slate-700  p-1 font-medium bg-transparent cursor-pointer pointer-events-auto"
                          />
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteNode(node.id);
                            }}
                            className="p-1 px-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover/item:opacity-100"
                            title="Delete Node"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Add Section Button at the Bottom */}
          <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex justify-center">
            <button
              onClick={handleAddSection}
              className="flex items-center gap-2 px-6 py-2.5 bg-blue-500 text-white rounded-xl shadow-lg shadow-blue-500/20 hover:bg-blue-600 transition-all font-bold text-sm active:scale-95"
            >
              <Plus size={18} strokeWidth={3} /> Add Section
            </button>
          </div>
        </div>








        {/* RIGHT COLUMN: PROPERTIES PANEL */}
        {selectedNodeId && (
          <div className="w-96 flex flex-col justify-center no-scrollbar">
            <div className="bg-white border border-slate-300 rounded-3xl shadow-2xl overflow-hidden flex flex-col h-fit animate-in fade-in zoom-in duration-200">
              {(() => {
                const node = nodes.find(n => n.id === selectedNodeId);
                if (!node) return (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8 text-center bg-slate-50/30 italic">
                    Node no longer exists
                  </div>
                );
                return (
                  <div className="flex-1 flex flex-col">
                    <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                      <h3 className="font-bold text-slate-800 text-sm uppercase tracking-wider">Properties</h3>
                      <button onClick={() => setSelectedNodeId(null)} className="text-slate-400 hover:text-slate-600">
                        <X size={18} />
                      </button>
                    </div>

                    <div className="p-6 space-y-6">
                      {/* Node Identification */}
                      <div className="space-y-4">
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Node ID</label>
                          <div className="text-[11px] font-mono text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 w-fit min-w-[120px]">
                            {node.id}
                          </div>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Label</label>
                          <input
                            type="text"
                            value={node.label}
                            onChange={(e) => handleNodeNameChange(node.id, e.target.value)}
                            className="w-full text-base font-semibold border-2 border-slate-200 rounded-xl px-4 py-2.5 text-slate-800 outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all placeholder:text-slate-300"
                            placeholder="Enter node label..."
                          />
                        </div>
                      </div>


                      <div className="h-px bg-slate-100" />

                      {/* Relationship Section */}
                      <div className="space-y-4">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <LayoutList size={14} className="text-slate-400" />
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Hierarchy</label>
                          </div>


                          <label className="block text-[10px] font-medium text-slate-400 mb-2 leading-relaxed">Assign as child of another node to define the tree structure.</label>
                          <select
                            className="w-full bg-white border border-slate-400 rounded-lg px-3 py-3 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium cursor-pointer"
                            value={node.parentId || ''}
                            onChange={(e) => onUpdateNodes(nodes.map(n => n.id === node.id ? { ...n, parentId: e.target.value || null } : n))}
                          >
                            <option value="">No Parent (Root Node)</option>
                            {nodes.filter(n => n.id !== node.id).map(n => (
                              <option key={n.id} value={n.id}>{n.label || 'Unnamed Node'}</option>
                            ))}
                          </select>




                        </div>

                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <Link size={14} className="text-slate-400" />
                            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest">Associations</label>
                          </div>
                          <label className="block text-[10px] font-medium text-slate-400 mb-2 leading-relaxed">Establish horizontal connections between nodes.</label>
                          <select
                            className="w-full bg-white border border-slate-400 rounded-lg px-3 py-3 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all font-medium cursor-pointer"
                            onChange={(e) => {
                              if (e.target.value) {
                                onUpdateEdges([...edges, { id: `e_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`, sourceId: node.id, targetId: e.target.value, type: 'indirect', color: '#94A3B8' }]);
                                e.target.value = '';
                              }
                            }}
                            value=""
                          >
                            <option value="">Link to another node...</option>
                            {nodes.filter(n => n.id !== node.id && !edges.some(e => (e.sourceId === node.id && e.targetId === n.id) || (e.sourceId === n.id && e.targetId === node.id))).map(n => (
                              <option key={n.id} value={n.id}>{n.label || 'Unnamed Node'}</option>
                            ))}
                          </select>

                          {/* List existing associations */}
                          <div className="mt-3 space-y-2">
                            {edges.filter(e => e.type === 'indirect' && (e.sourceId === node.id || e.targetId === node.id)).map(edge => {
                              const otherId = edge.sourceId === node.id ? edge.targetId : edge.sourceId;
                              const otherNode = nodes.find(n => n.id === otherId);
                              return (
                                <div key={edge.id} className="flex items-center justify-between bg-blue-50/50 px-3 py-2 rounded-lg text-xs border border-blue-100/50 group/link">
                                  <div className="flex items-center gap-2">
                                    <div className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                                    <span className="font-semibold text-blue-800 truncate max-w-[120px]">{otherNode?.label || 'Unknown'}</span>
                                  </div>
                                  <button onClick={() => onUpdateEdges(edges.filter(e => e.id !== edge.id))} className="text-blue-300 hover:text-red-500 opacity-0 group-hover/link:opacity-100 transition-opacity">
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        )}
      </div>

    </div>
  );
}


