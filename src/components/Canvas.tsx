import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus,
  Trash2,
  Move,
  MousePointer2,
  Type,
  ArrowRight,
  ZoomIn,
  ZoomOut,
  Grip,
  Grid,
  Square,
  Copy,
  Download,
  Frame as FrameIcon,
  Palette
} from 'lucide-react';
import {
  Node,
  Edge,
  Frame,
  TextAnnotation,
  Section,
  Page,
  Tool,
  EdgeShape,
  COLORS,
  NODE_COLORS,
  getNodeDimensions,
  getLightColor
} from '../types';

interface CanvasProps {
  activePage: any;
  nodes: Node[];
  edges: Edge[];
  frames: Frame[];
  texts: TextAnnotation[];
  sections: Section[];
  layoutedNodes: Node[];
  visibleEdges: Edge[];
  transform: { x: number, y: number, scale: number };
  setTransform: (t: any) => void;
  activeTool: Tool;
  setActiveTool: (t: Tool) => void;
  bgType: 'dotted' | 'lines' | 'none';
  setBgType: (t: 'dotted' | 'lines' | 'none') => void;
  connectorType: 'direct' | 'indirect';
  setConnectorType: (t: 'direct' | 'indirect') => void;
  selectedNodeIds: string[];
  setSelectedNodeIds: (ids: string[]) => void;
  selectedEdgeId: string | null;
  setSelectedEdgeId: (id: string | null) => void;
  editingNodeId: string | null;
  setEditingNodeId: (id: string | null) => void;
  selectedFrameId: string | null;
  setSelectedFrameId: (id: string | null) => void;
  editingFrameId: string | null;
  setEditingFrameId: (id: string | null) => void;
  selectedTextId: string | null;
  setSelectedTextId: (id: string | null) => void;
  editingTextId: string | null;
  setEditingTextId: (id: string | null) => void;
  connectingMode: { sourceId: string, type: 'direct' | 'indirect' } | null;
  setConnectingMode: (m: any) => void;
  isDragging: boolean;
  svgRef: React.RefObject<SVGSVGElement>;
  handleWheel: (e: React.WheelEvent) => void;
  handlePointerDown: (e: React.PointerEvent) => void;
  handlePointerMove: (e: React.PointerEvent) => void;
  handlePointerUp: (e: React.PointerEvent) => void;
  toggleCollapse: (id: string) => void;
  handleNewNode: () => void;
  handleDeleteNode: (id?: string) => void;
  handleDeleteSection: (id: string) => void;
  updateNodePoints: (id: string, p: number) => void;
  updateNodeColor: (id: string, c: string) => void;
  updateEdgeColor: (id: string, c: string) => void;
  toggleEdgeType: (id: string) => void;
  handleExportFrame: (frame: Frame, mode: 'copy' | 'download') => void;
  setNodes: (updater: any) => void;
  setEdges: (updater: any) => void;
  setFrames: (updater: any) => void;
  setPages: (updater: any) => void;
  setPagesWithHistory: (updater: any) => void;
  setSections: (updater: any) => void;
  setPast: (updater: any) => void;
  setFuture: (updater: any) => void;
  pages: any;
  activePageId: string;
  draggingTextId: string | null;
  setDraggingTextId: (id: string | null) => void;
  dragStart: { x: number, y: number };
  setDragStart: (p: { x: number, y: number }) => void;
  selectionBox: any;
  drawingFrame: any;
  resizingFrame: any;
  setResizingFrame: (f: any) => void;
  editingSectionId: string | null;
  setEditingSectionId: (id: string | null) => void;
  resizingSection: any;
  setResizingSection: (s: any) => void;
  getEdgeData: (source: Node, target: Node, type?: 'direct' | 'indirect') => any;
  editInputRef: React.RefObject<HTMLTextAreaElement>;
  isReadOnly?: boolean;
}

export default function Canvas({
  activePage,
  nodes,
  edges,
  frames,
  texts,
  sections,
  layoutedNodes,
  visibleEdges,
  transform,
  setTransform,
  activeTool,
  setActiveTool,
  bgType,
  setBgType,
  connectorType,
  setConnectorType,
  selectedNodeIds,
  setSelectedNodeIds,
  selectedEdgeId,
  setSelectedEdgeId,
  editingNodeId,
  setEditingNodeId,
  selectedFrameId,
  setSelectedFrameId,
  editingFrameId,
  setEditingFrameId,
  selectedTextId,
  setSelectedTextId,
  editingTextId,
  setEditingTextId,
  connectingMode,
  setConnectingMode,
  isDragging,
  svgRef,
  handleWheel,
  handlePointerDown,
  handlePointerMove,
  handlePointerUp,
  toggleCollapse,
  handleNewNode,
  handleDeleteNode,
  handleDeleteSection,
  updateNodePoints,
  updateNodeColor,
  updateEdgeColor,
  toggleEdgeType,
  handleExportFrame,
  setNodes,
  setEdges,
  setFrames,
  setPages,
  setPagesWithHistory,
  setSections,
  setPast,
  setFuture,
  pages,
  activePageId,
  draggingTextId,
  setDraggingTextId,
  dragStart,
  setDragStart,
  selectionBox,
  drawingFrame,
  resizingFrame,
  setResizingFrame,
  editingSectionId,
  setEditingSectionId,
  resizingSection,
  setResizingSection,
  getEdgeData,
  editInputRef,
  isReadOnly = false
}: CanvasProps) {
  const [activePaletteSectionId, setActivePaletteSectionId] = useState<string | null>(null);
  const [showConnectionMenu, setShowConnectionMenu] = useState(false);


  const renderShape = (shape: EdgeShape | undefined, x: number, y: number, angle: number, color: string, isStart: boolean) => {
    if (!shape || shape === 'none') return null;
    const rotation = (angle * 180) / Math.PI;
    const finalRotation = isStart ? rotation + 180 : rotation;
    return (
      <g transform={`translate(${x}, ${y}) rotate(${finalRotation})`}>
        {shape === 'line-arrow' && (
          <path d="M -10 -5 L 0 0 L -10 5" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        )}
        {shape === 'triangle-arrow' && (
          <polygon points="-12,-6 0,0 -12,6" fill={color} />
        )}
        {shape === 'circle' && (
          <circle cx="-5" cy="0" r="5" fill="white" stroke={color} strokeWidth={2} />
        )}
      </g>
    );
  };

  return (
    <section className="flex-1 relative overflow-hidden bg-[#F8FAFC]">
      {/* View Toggle is in App, but keep other overlays here? No, let's keep it consistent. */}

      {connectingMode && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 bg-sky-100 text-sky-800 px-4 py-2 rounded-full shadow-sm text-sm font-medium flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-sky-500 animate-pulse"></div>
          Select a target node to connect, or click canvas to cancel
        </div>
      )}

      <svg
        ref={svgRef}
        className={`w-full h-full touch-none ${activeTool === 'move' ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') :
          activeTool === 'frame' ? 'cursor-crosshair' :
            activeTool === 'connect' ? 'cursor-crosshair' :
              'cursor-default'
          }`}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        style={{
          backgroundImage: bgType === 'dotted'
            ? 'radial-gradient(#CBD5E1 1px, transparent 1px)'
            : bgType === 'lines'
              ? 'linear-gradient(to right, #E2E8F0 1px, transparent 1px), linear-gradient(to bottom, #E2E8F0 1px, transparent 1px)'
              : 'none',
          backgroundSize: `${20 * transform.scale}px ${20 * transform.scale}px`,
          backgroundPosition: `${transform.x}px ${transform.y}px`,
        }}
      >
        <g transform={`translate(${transform.x}, ${transform.y}) scale(${transform.scale})`}>
          {/* Sections backgrounds and interactive elements */}
          {(() => {
            let currentY = 0;
            return sections.map((section, index) => {
              const sectionY = currentY;
              const sectionHeight = section.height;
              currentY += sectionHeight;
              const isEditing = editingSectionId === section.id;

              const sectionWidth = section.width || 2500;
              const sectionX = section.x || -sectionWidth / 2;

              return (
                <g key={section.id}>
                  <rect
                    x={sectionX}
                    y={sectionY}
                    width={sectionWidth}
                    height={sectionHeight}
                    fill={`${section.color}10`}
                    stroke={section.color}
                    strokeWidth={1 / transform.scale}
                    strokeDasharray={`${8 / transform.scale},${4 / transform.scale}`}
                    className="pointer-events-none"
                  />

                  {/* SECTION TITLE (OUTSIDE LEFT SIDE) */}
                  <foreignObject
                    x={sectionX - (260 / transform.scale)}
                    y={sectionY + (10 / transform.scale)}
                    width={250 / transform.scale}
                    height={80 / transform.scale}
                    style={{ overflow: 'visible' }}
                  >
                      <div 
                        style={{ display: 'flex', justifyContent: 'flex-end', paddingRight: '1rem', pointerEvents: 'auto' }}
                        xmlns="http://www.w3.org/1999/xhtml"
                      >
                        {isEditing ? (
                          <input
                            autoFocus
                            defaultValue={section.title}
                            className="bg-white border-2 border-blue-500 rounded-xl px-4 py-2 text-slate-800 font-bold outline-none shadow-xl"
                            style={{ fontSize: `${20 / transform.scale}px`, width: '100%' }}
                            onBlur={(e) => {
                              setSections((prev: Section[]) => prev.map(s => s.id === section.id ? { ...s, title: e.target.value || 'Untitled Section' } : s));
                              setEditingSectionId(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') e.currentTarget.blur();
                            }}
                            onPointerDown={e => e.stopPropagation()}
                          />
                        ) : (
                          <div
                            style={{
                              display: 'inline-block',
                              backgroundColor: 'rgba(255, 255, 255, 0.9)',
                              backdropFilter: 'blur(4px)',
                              padding: '0.5rem 1rem',
                              borderRadius: '0.75rem',
                              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
                              border: '1px solid #E2E8F0',
                              cursor: 'pointer',
                              userSelect: 'none',
                              textAlign: 'right'
                            }}
                            onDoubleClick={(e) => {
                              e.stopPropagation();
                              setEditingSectionId(section.id);
                            }}
                          >
                            <span
                              style={{ 
                                color: section.color, 
                                fontSize: `${16 / transform.scale}px`,
                                fontWeight: 900,
                                letterSpacing: '-0.025em',
                                display: 'block'
                              }}
                            >
                              {section.title}
                            </span>
                          </div>
                        )}
                      </div>
                  </foreignObject>

                  {/* SECTION ACTIONS (OUTSIDE TOP-RIGHT) */}
                  {!isReadOnly && (
                    <foreignObject
                      x={sectionX + sectionWidth + (20 / transform.scale)}
                      y={sectionY - (10 / transform.scale)}
                      width={300 / transform.scale}
                      height={270 / transform.scale}
                      style={{ overflow: 'visible' }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: '1rem', pointerEvents: 'auto' }} xmlns="http://www.w3.org/1999/xhtml">
                        <div className="relative flex items-center">

                        </div>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteSection(section.id);
                          }}
                          className="p-2.5 bg-white rounded-xl shadow-md border border-slate-200 text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all flex items-center justify-center"
                          title="Delete Section"
                          style={{ width: `${44 / transform.scale}px`, height: `${30 / transform.scale}px` }}
                        >
                          <Trash2 size={80} />
                        </button>
                      </div>
                    </foreignObject>
                  )}





                  {!isReadOnly && (
                    <>
                      {/* Height Resize Handle (Bottom) */}
                      <rect
                        x={sectionX}
                        y={sectionY + sectionHeight - (10 / transform.scale)}
                        width={sectionWidth}
                        height={20 / transform.scale}
                        fill="transparent"
                        className="cursor-ns-resize"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setResizingSection({
                            id: section.id,
                            type: 'height',
                            startX: e.clientX,
                            startY: e.clientY,
                            initialWidth: sectionWidth,
                            initialHeight: section.height
                          });
                        }}
                      />

                      {/* Width Resize Handle (Right) */}
                      <rect
                        x={sectionX + sectionWidth - (10 / transform.scale)}
                        y={sectionY}
                        width={20 / transform.scale}
                        height={sectionHeight}
                        fill="transparent"
                        className="cursor-ew-resize"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setResizingSection({
                            id: section.id,
                            type: 'width',
                            startX: e.clientX,
                            startY: e.clientY,
                            initialWidth: sectionWidth,
                            initialHeight: section.height
                          });
                        }}
                      />
                    </>
                  )}

                  <path
                    d={`M ${sectionX + sectionWidth / 2 - 25 / transform.scale} ${sectionY + sectionHeight - 1 / transform.scale} h ${50 / transform.scale}`}
                    stroke="#CBD5E1"
                    strokeWidth={4 / transform.scale}
                    strokeLinecap="round"
                    className="pointer-events-none opacity-50"
                  />
                </g>
              );
            });
          })()}


          {/* Frames */}
          {frames.map(frame => {
            const isSelected = selectedFrameId === frame.id;
            return (
              <g key={frame.id}>
                <rect
                  x={frame.x}
                  y={frame.y}
                  width={frame.width}
                  height={frame.height}
                  fill={`${frame.color}08`}
                  stroke={isSelected ? '#0EA5E9' : '#94A3B8'}
                  strokeWidth={isSelected ? 3 / transform.scale : 2 / transform.scale}
                  strokeDasharray={isSelected ? 'none' : `${8 / transform.scale},${4 / transform.scale}`}
                  rx={8}
                  onPointerDown={(e) => {
                    if (activeTool === 'select') {
                      e.stopPropagation();
                      setSelectedFrameId(frame.id);
                      setSelectedNodeIds([]);
                      setSelectedEdgeId(null);
                    }
                  }}
                  className={activeTool === 'select' ? 'cursor-pointer' : ''}
                />

                {editingFrameId === frame.id ? (
                  <foreignObject
                    x={frame.x}
                    y={frame.y - 40}
                    width={frame.width}
                    height={40}
                  >
                    <input
                      xmlns="http://www.w3.org/1999/xhtml"
                      autoFocus
                      defaultValue={frame.label}
                      className="bg-white border border-slate-300 rounded px-2 py-1 text-slate-700 font-semibold outline-none focus:border-sky-500 shadow-sm"
                      style={{ fontSize: 16 }}
                      onBlur={(e) => {
                        setFrames((prev: Frame[]) => prev.map(s => s.id === frame.id ? { ...s, label: e.target.value || 'Untitled Frame' } : s));
                        setEditingFrameId(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') e.currentTarget.blur();
                      }}
                      onPointerDown={e => e.stopPropagation()}
                    />
                  </foreignObject>
                ) : (
                  <text
                    x={frame.x + 8}
                    y={frame.y - 8}
                    fill={isSelected ? '#0EA5E9' : '#64748B'}
                    fontSize={16}
                    fontWeight="600"
                    className={activeTool === 'select' ? 'cursor-pointer select-none' : 'select-none'}
                    onDoubleClick={(e) => {
                      if (activeTool === 'select' && !isReadOnly) {
                        e.stopPropagation();
                        setEditingFrameId(frame.id);
                      }
                    }}
                    onPointerDown={(e) => {
                      if (activeTool === 'select') {
                        e.stopPropagation();
                        setSelectedFrameId(frame.id);
                        setSelectedNodeIds([]);
                      }
                    }}
                  >
                    {frame.label}
                  </text>
                )}

                {isSelected && activeTool === 'select' && !isReadOnly && (
                  <>
                    <circle cx={frame.x} cy={frame.y} r={6 / transform.scale} fill="#fff" stroke="#0EA5E9" strokeWidth={2 / transform.scale} className="cursor-nwse-resize" onPointerDown={(e) => { e.stopPropagation(); setResizingFrame({ id: frame.id, edge: 'top-left', startX: e.clientX, startY: e.clientY, initialRect: { ...frame } }); }} />
                    <circle cx={frame.x + frame.width} cy={frame.y} r={6 / transform.scale} fill="#fff" stroke="#0EA5E9" strokeWidth={2 / transform.scale} className="cursor-nesw-resize" onPointerDown={(e) => { e.stopPropagation(); setResizingFrame({ id: frame.id, edge: 'top-right', startX: e.clientX, startY: e.clientY, initialRect: { ...frame } }); }} />
                    <circle cx={frame.x} cy={frame.y + frame.height} r={6 / transform.scale} fill="#fff" stroke="#0EA5E9" strokeWidth={2 / transform.scale} className="cursor-nesw-resize" onPointerDown={(e) => { e.stopPropagation(); setResizingFrame({ id: frame.id, edge: 'bottom-left', startX: e.clientX, startY: e.clientY, initialRect: { ...frame } }); }} />
                    <circle cx={frame.x + frame.width} cy={frame.y + frame.height} r={6 / transform.scale} fill="#fff" stroke="#0EA5E9" strokeWidth={2 / transform.scale} className="cursor-nwse-resize" onPointerDown={(e) => { e.stopPropagation(); setResizingFrame({ id: frame.id, edge: 'bottom-right', startX: e.clientX, startY: e.clientY, initialRect: { ...frame } }); }} />
                  </>
                )}
              </g>
            );
          })}

          {/* Drawing Frame Preview */}
          {drawingFrame && (
            <rect
              x={Math.min(drawingFrame.startX, drawingFrame.currentX)}
              y={Math.min(drawingFrame.startY, drawingFrame.currentY)}
              width={Math.abs(drawingFrame.currentX - drawingFrame.startX)}
              height={Math.abs(drawingFrame.currentY - drawingFrame.startY)}
              fill="rgba(226, 232, 240, 0.2)"
              stroke="#94A3B8"
              strokeWidth={2 / transform.scale}
              strokeDasharray={`${6 / transform.scale},${6 / transform.scale}`}
              rx={8}
              className="pointer-events-none"
            />
          )}

          {/* Edges */}
          <AnimatePresence>
            {visibleEdges.map(edge => {
              const source = layoutedNodes.find(n => n.id === edge.sourceId);
              const target = layoutedNodes.find(n => n.id === edge.targetId);
              if (!source || !target || source.x === undefined || target.x === undefined) return null;

              const edgeData = getEdgeData(source, target, edge.type);
              const isSelected = selectedEdgeId === edge.id;

              return (
                <motion.g
                  key={edge.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                >
                  <path
                    d={edgeData.path}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={15}
                    className="cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedEdgeId(edge.id);
                      setSelectedNodeIds([]);
                      setEditingNodeId(null);
                    }}
                  />
                  <motion.path
                    layout
                    d={edgeData.path}
                    fill="none"
                    stroke={isSelected ? '#0EA5E9' : edge.color}
                    strokeWidth={isSelected ? 3.5 : 2.5}
                    strokeOpacity={isSelected ? 1 : 0.85}
                    strokeDasharray={edge.type === 'indirect' ? '6,4' : 'none'}
                    className="pointer-events-none"
                  />
                  {renderShape(edge.sourceShape, edgeData.start.x, edgeData.start.y, edgeData.startAngle, isSelected ? '#0EA5E9' : edge.color, true)}
                  {renderShape(edge.targetShape, edgeData.end.x, edgeData.end.y, edgeData.endAngle, isSelected ? '#0EA5E9' : edge.color, false)}
                </motion.g>
              );
            })}
          </AnimatePresence>

          {/* Nodes */}
          <AnimatePresence>
            {layoutedNodes.filter(n => n.x !== undefined).map(node => {
              const isSelected = selectedNodeIds.includes(node.id);
              const children = nodes.filter(n => n.parentId === node.id);
              const hiddenChildrenCount = node.collapsed ? children.length : 0;
              const dims = getNodeDimensions(node.points, node.label);

              return (
                <motion.g
                  key={node.id}
                  layout
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0, opacity: 0 }}
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (activeTool === 'connect') {
                      if (selectedNodeIds.length === 1) {
                        const sourceId = selectedNodeIds[0];
                        if (sourceId !== node.id) {
                          const newEdge: Edge = {
                            id: `e_${Date.now()}`,
                            sourceId: sourceId,
                            targetId: node.id,
                            type: connectorType,
                            color: '#94A3B8',
                            sourceShape: 'none',
                            targetShape: 'none'
                          };
                          setEdges((prev: Edge[]) => [...prev, newEdge]);
                        }
                        setSelectedNodeIds([]);
                      } else {
                        setSelectedNodeIds([node.id]);
                      }
                    } else if (activeTool === 'select') {
                      if (e.shiftKey || e.metaKey || e.ctrlKey) {
                        setSelectedNodeIds(selectedNodeIds.includes(node.id) ? selectedNodeIds.filter(id => id !== node.id) : [...selectedNodeIds, node.id]);
                      } else {
                        setSelectedNodeIds([node.id]);
                      }
                      setSelectedEdgeId(null);
                      if (editingNodeId !== node.id) setEditingNodeId(null);
                    }
                  }}
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    toggleCollapse(node.id);
                  }}
                  className="cursor-pointer"
                >
                  <motion.rect
                    layout
                    x={node.x! - dims.width / 2}
                    y={node.y! - dims.height / 2}
                    width={dims.width}
                    height={dims.height}
                    rx={6}
                    fill={getLightColor(node.color)}
                    stroke={isSelected ? '#0EA5E9' : node.color}
                    strokeWidth={isSelected ? 3 : 2}
                    className="shadow-sm transition-colors"
                  />

                  {isSelected && (
                    <motion.rect
                      layout
                      x={node.x! - dims.width / 2 - 4}
                      y={node.y! - dims.height / 2 - 4}
                      width={dims.width + 8}
                      height={dims.height + 8}
                      rx={10}
                      fill="none"
                      stroke="#0EA5E9"
                      strokeWidth={2}
                      className="pointer-events-none"
                    />
                  )}

                  {editingNodeId === node.id ? (
                    <foreignObject
                      x={node.x! - dims.width / 2 + 4}
                      y={node.y! - dims.height / 2 + 4}
                      width={dims.width - 8}
                      height={dims.height - 8}
                    >
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }} xmlns="http://www.w3.org/1999/xhtml">
                        <textarea
                          ref={editInputRef as any}
                          value={node.label}
                          onChange={(e) => setNodes((prev: Node[]) => prev.map(n => n.id === node.id ? { ...n, label: e.target.value } : n))}
                          onBlur={() => setEditingNodeId(null)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                              e.preventDefault();
                              setEditingNodeId(null);
                            } else if (e.key === 'Escape') {
                              setEditingNodeId(null);
                            }
                          }}
                          className="w-full h-full text-center font-medium text-slate-800 bg-transparent border-none focus:outline-none focus:ring-1 focus:ring-[#0EA5E9] rounded resize-none"
                          style={{
                            padding: 0,
                            margin: 0,
                            fontSize: `${dims.fontSize}px`,
                            lineHeight: '1.2',
                            color: '#1E293B',
                            fontFamily: 'ui-sans-serif, system-ui, sans-serif'
                          }}
                        />
                      </div>
                    </foreignObject>
                  ) : (
                    <foreignObject
                      x={node.x! - dims.width / 2 + 4}
                      y={node.y! - dims.height / 2 + 4}
                      width={dims.width - 8}
                      height={dims.height - 8}
                    >
                      <div
                        style={{
                          width: '100%',
                          height: '100%',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          overflow: 'hidden'
                        }}
                        onDoubleClick={(e) => {
                          if (!isReadOnly) {
                            e.stopPropagation();
                            setEditingNodeId(node.id);
                          }
                        }}
                        xmlns="http://www.w3.org/1999/xhtml"
                      >
                        <div
                          style={{
                            width: '100%',
                            textAlign: 'center',
                            fontWeight: 500,
                            userSelect: 'none',
                            wordBreak: 'break-word',
                            fontSize: `${dims.fontSize}px`,
                            lineHeight: '1.1',
                            color: '#1E293B',
                            fontFamily: 'ui-sans-serif, system-ui, sans-serif',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center'
                          }}
                        >
                          <div>{node.label}</div>
                        </div>
                      </div>
                    </foreignObject>
                  )}

                  {hiddenChildrenCount > 0 && (
                    <motion.g layout transform={`translate(${node.x! + dims.width / 2}, ${node.y! - dims.height / 2})`}>
                      <circle cx={0} cy={0} r={10} fill="#0EA5E9" />
                      <text x={0} y={0} textAnchor="middle" dominantBaseline="central" className="text-[10px] font-bold fill-white pointer-events-none select-none">
                        {hiddenChildrenCount}
                      </text>
                    </motion.g>
                  )}
                </motion.g>
              );
            })}
          </AnimatePresence>

          {/* Text Annotations */}
          {texts.map(text => {
            const isSelected = selectedTextId === text.id;
            const isEditing = editingTextId === text.id;
            return (
              <g
                key={text.id}
                transform={`translate(${text.x}, ${text.y})`}
                onPointerDown={(e) => {
                  if (activeTool === 'select') {
                    e.stopPropagation();
                    setSelectedTextId(text.id);
                    setSelectedNodeIds([]);
                    setSelectedEdgeId(null);
                    setSelectedFrameId(null);
                    setDraggingTextId(text.id);
                    setDragStart({ x: e.clientX, y: e.clientY });
                    e.currentTarget.setPointerCapture(e.pointerId);
                  }
                }}
                onPointerUp={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                    e.currentTarget.releasePointerCapture(e.pointerId);
                  }
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  if (activeTool === 'select') {
                    setPast((p: Page[][]) => [...p.slice(-49), pages]);
                    setFuture([]);
                    setEditingTextId(text.id);
                    setSelectedTextId(text.id);
                  }
                }}
                className={activeTool === 'select' ? 'cursor-pointer' : ''}
              >
                {isEditing ? (
                  <foreignObject
                    x={-(Math.max(100, text.text.length * (text.fontSize * 0.6)) / 2)}
                    y={-(text.fontSize * 1.5) / 2}
                    width={Math.max(100, text.text.length * (text.fontSize * 0.6))}
                    height={text.fontSize * 1.5}
                    style={{ overflow: 'visible' }}
                  >
                    <div className="flex items-center justify-center w-full h-full" xmlns="http://www.w3.org/1999/xhtml">
                      <input
                        autoFocus
                        value={text.text}
                        onChange={(e) => {
                          const newT = e.target.value;
                          setPages((prev: Page[]) => prev.map(p => p.id === activePageId ? { ...p, texts: p.texts?.map(t => t.id === text.id ? { ...t, text: newT } : t) } : p));
                        }}
                        onBlur={(e) => {
                          setEditingTextId(null);
                          if (e.target.value.trim() === '') {
                            setPages((prev: Page[]) => prev.map(p => p.id === activePageId ? { ...p, texts: p.texts?.filter(t => t.id !== text.id) } : p));
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') e.currentTarget.blur();
                        }}
                        style={{
                          fontSize: `${text.fontSize}px`,
                          color: text.color,
                          fontWeight: text.fontWeight,
                          fontStyle: text.fontStyle,
                          textDecoration: text.textDecoration,
                        }}
                        className="bg-transparent border-none outline-none text-center min-w-[50px] w-full"
                      />
                    </div>
                  </foreignObject>
                ) : (
                  <text
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize={text.fontSize}
                    fill={text.color}
                    fontWeight={text.fontWeight}
                    fontStyle={text.fontStyle}
                    textDecoration={text.textDecoration}
                    className="select-none"
                  >
                    {text.text}
                  </text>
                )}
                {isSelected && !isEditing && (
                  <rect
                    x={-(Math.max(50, text.text.length * (text.fontSize * 0.6)) + 16) / 2}
                    y={-(text.fontSize * 1.5) / 2}
                    width={Math.max(50, text.text.length * (text.fontSize * 0.6)) + 16}
                    height={text.fontSize * 1.5}
                    fill="none"
                    stroke="#0EA5E9"
                    strokeWidth={1 / transform.scale}
                    strokeDasharray={`${4 / transform.scale},${4 / transform.scale}`}
                    className="pointer-events-none"
                  />
                )}
              </g>
            );
          })}

          {selectionBox && (
            <rect
              x={Math.min(selectionBox.startX, selectionBox.endX)}
              y={Math.min(selectionBox.startY, selectionBox.endY)}
              width={Math.abs(selectionBox.endX - selectionBox.startX)}
              height={Math.abs(selectionBox.endY - selectionBox.startY)}
              fill="rgba(14, 165, 233, 0.1)"
              stroke="#0EA5E9"
              strokeWidth={1 / transform.scale}
              strokeDasharray={`${4 / transform.scale},${4 / transform.scale}`}
              className="pointer-events-none"
            />
          )}
        </g>
      </svg>

      {nodes.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="flex flex-col items-center justify-center p-8 border-2 border-dashed border-slate-300 rounded-xl bg-white/50 backdrop-blur-sm">
            <Plus size={32} className="text-slate-400 mb-2" />
            <p className="text-slate-500 font-medium">Click 'New Node' to start</p>
          </div>
        </div>
      )}

      {/* Floating Toolboxes */}
      {!isReadOnly && selectedFrameId && activeTool === 'select' && (
        (() => {
          const frame = frames.find(s => s.id === selectedFrameId);
          if (!frame) return null;
          const screenX = transform.x + (frame.x + frame.width / 2) * transform.scale;
          const screenY = transform.y + (frame.y - 10) * transform.scale;
          return (
            <div className="absolute bg-white rounded-lg shadow-lg border border-slate-200 p-1.5 flex items-center gap-2 transform -translate-x-1/2 -translate-y-full z-30" style={{ left: screenX, top: screenY }}>
              <div className="flex gap-1 border-r border-slate-200 pr-2">
                {COLORS.map(c => (
                  <button key={c} onClick={() => setFrames((prev: Frame[]) => prev.map(s => s.id === frame.id ? { ...s, color: c } : s))} className={`w-5 h-5 rounded-full border-2 ${frame.color === c ? 'border-slate-800' : 'border-transparent'}`} style={{ backgroundColor: c }} />
                ))}
              </div>
              <div className="flex items-center gap-1">
                <button onClick={() => handleExportFrame(frame, 'copy')} className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded transition-colors"><Copy size={16} /></button>
                <button onClick={() => handleExportFrame(frame, 'download')} className="p-1 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded transition-colors"><Download size={16} /></button>
                <button onClick={() => { setFrames((prev: Frame[]) => prev.filter(s => s.id !== frame.id)); setSelectedFrameId(null); }} className="p-1 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"><Trash2 size={16} /></button>
              </div>
            </div>
          );
        })()
      )}

      {!isReadOnly && selectedNodeIds.length === 1 && !editingNodeId && (
        (() => {
          const node = layoutedNodes.find(n => n.id === selectedNodeIds[0]);
          if (!node || node.x === undefined) return null;
          const dims = getNodeDimensions(node.points, node.label);
          const screenX = transform.x + node.x * transform.scale;
          const screenY = transform.y + (node.y - dims.height / 2 - 10) * transform.scale;
          return (
            <div className="absolute bg-white rounded-lg shadow-lg border border-slate-200 p-1.5 flex items-center gap-2 transform -translate-x-1/2 -translate-y-full z-30" style={{ left: screenX, top: screenY }}>
              <div className="flex gap-1 border-r border-slate-200 pr-2">
                {COLORS.map(c => (
                  <button key={c} onClick={() => updateNodeColor(node.id, c)} className={`w-5 h-5 rounded-full border-2 ${node.color === c ? 'border-slate-800' : 'border-transparent'}`} style={{ backgroundColor: c }} />
                ))}
              </div>
              <div className="flex gap-1 border-r border-slate-200 pr-2 pl-1">
                <button onClick={handleNewNode} className="flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-white bg-sky-500 hover:bg-sky-600 rounded shadow-sm transition-colors"><Plus size={14} /><span>Add Node</span></button>
              </div>
              <button onClick={() => handleDeleteNode(node.id)} disabled={node.id === 'root'} className="p-1 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded disabled:opacity-50 transition-colors"><Trash2 size={16} /></button>
            </div>
          );
        })()
      )}

      <div className="absolute bottom-6 right-6 bg-white rounded-lg shadow-lg border border-slate-200 p-1 flex items-center gap-1 z-20">
        <button onClick={() => setBgType('dotted')} className={`p-1.5 rounded ${bgType === 'dotted' ? 'bg-sky-100 text-sky-700' : 'text-slate-600'}`}><Grip size={18} /></button>
        <button onClick={() => setBgType('lines')} className={`p-1.5 rounded ${bgType === 'lines' ? 'bg-sky-100 text-sky-700' : 'text-slate-600'}`}><Grid size={18} /></button>
        <button onClick={() => setBgType('none')} className={`p-1.5 rounded ${bgType === 'none' ? 'bg-sky-100 text-sky-700' : 'text-slate-600'}`}><Square size={18} /></button>
      </div>

      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white rounded-full shadow-lg border border-slate-200 p-1.5 flex items-center gap-1 z-20">
        <button onClick={() => setActiveTool('move')} className={`p-2 rounded-full ${activeTool === 'move' ? 'bg-sky-100 text-sky-700' : 'text-slate-600'}`}><Move size={18} /></button>
        <button onClick={() => setActiveTool('select')} className={`p-2 rounded-full ${activeTool === 'select' ? 'bg-sky-100 text-sky-700' : 'text-slate-600'}`}><MousePointer2 size={18} /></button>

        {!isReadOnly && (
          <>
            <button onClick={() => setActiveTool('frame')} className={`p-2 rounded-full ${activeTool === 'frame' ? 'bg-sky-100 text-sky-700' : 'text-slate-600'}`}><FrameIcon size={18} /></button>
            <button onClick={() => setActiveTool('text')} className={`p-2 rounded-full ${activeTool === 'text' ? 'bg-sky-100 text-sky-700' : 'text-slate-600'}`}><Type size={18} /></button>
            <div className="w-px h-6 bg-slate-200 mx-1"></div>
            <div 
              className="relative"
              onMouseEnter={() => setShowConnectionMenu(true)}
              onMouseLeave={() => setShowConnectionMenu(false)}
            >
              <button 
                onClick={() => setActiveTool('connect')} 
                className={`p-2 rounded-full transition-all ${activeTool === 'connect' ? 'bg-sky-100 text-sky-700' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                <ArrowRight size={18} />
              </button>
              
              <AnimatePresence>
                {showConnectionMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 p-1 bg-white rounded-xl shadow-xl border border-slate-200 flex flex-col gap-1 min-w-[140px] z-50"
                  >
                    <button
                      onClick={() => {
                        setConnectorType('direct');
                        setActiveTool('connect');
                        setShowConnectionMenu(false);
                      }}
                      className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors
                        ${connectorType === 'direct' ? 'bg-sky-50 text-sky-700' : 'text-slate-600 hover:bg-slate-50'}`}
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-0.5 bg-current rounded-full" />
                        <span>Direct</span>
                      </div>
                      {connectorType === 'direct' && <div className="w-1.5 h-1.5 rounded-full bg-sky-500" />}
                    </button>
                    <button
                      onClick={() => {
                        setConnectorType('indirect');
                        setActiveTool('connect');
                        setShowConnectionMenu(false);
                      }}
                      className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-xs font-bold transition-colors
                        ${connectorType === 'indirect' ? 'bg-sky-50 text-sky-700' : 'text-slate-600 hover:bg-slate-50'}`}
                    >
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-0.5 border-t-2 border-dashed border-current" />
                        <span>Indirect</span>
                      </div>
                      {connectorType === 'indirect' && <div className="w-1.5 h-1.5 rounded-full bg-sky-500" />}
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <div className="w-px h-6 bg-slate-200 mx-1"></div>
          </>
        )}

        <button onClick={() => setTransform((prev: any) => ({ ...prev, scale: Math.min(3, prev.scale * 1.2) }))} className="p-2 rounded-full text-slate-600"><ZoomIn size={18} /></button>
        <button onClick={() => setTransform((prev: any) => ({ ...prev, scale: Math.max(0.1, prev.scale / 1.2) }))} className="p-2 rounded-full text-slate-600"><ZoomOut size={18} /></button>
      </div>
    </section>
  );
}
