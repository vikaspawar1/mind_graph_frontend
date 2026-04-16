import React, { useState } from 'react';
import { Tool, Node, Frame, Section, Page, TextAnnotation } from '../types';

interface HandlerProps {
  svgRef: React.RefObject<SVGSVGElement>;
  transform: { x: number, y: number, scale: number };
  setTransform: (t: any) => void;
  activeTool: Tool;
  isReadOnly: boolean;
  connectingMode: any;
  setConnectingMode: (m: any) => void;
  setSelectedNodeIds: (ids: string[]) => void;
  setSelectedEdgeId: (id: string | null) => void;
  setPagesWithHistory: (updater: any) => void;
  activePageId: string;
  layoutedNodes: Node[];
  setNodes: (updater: any) => void;
  setFrames: (updater: any) => void;
  setPages: (updater: any) => void;
  setSections: (updater: any) => void;
  setPast: (updater: any) => void;
  setFuture: (updater: any) => void;
  pages: Page[];
}

export const useCanvasHandlers = (props: HandlerProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [selectionBox, setSelectionBox] = useState<{ startX: number, startY: number, endX: number, endY: number } | null>(null);
  const [drawingFrame, setDrawingFrame] = useState<{ startX: number, startY: number, currentX: number, currentY: number } | null>(null);
  const [resizingFrame, setResizingFrame] = useState<{ id: string, edge: string, startX: number, startY: number, initialRect: { x: number, y: number, width: number, height: number } } | null>(null);
  const [resizingSection, setResizingSection] = useState<{ id: string, type: 'height' | 'width', startX: number, startY: number, initialWidth: number, initialHeight: number } | null>(null);
  const [draggingTextId, setDraggingTextId] = useState<string | null>(null);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const scaleChange = e.deltaY > 0 ? 0.9 : 1.1;
    props.setTransform((prev: any) => ({ 
      ...prev, 
      scale: Math.max(0.1, Math.min(3, prev.scale * scaleChange)) 
    }));
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button === 1) {
      e.preventDefault();
      setIsDragging(true);
      setDragStart({ x: e.clientX - props.transform.x, y: e.clientY - props.transform.y });
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (!props.svgRef.current) return;

    if (e.target === props.svgRef.current) {
      if (props.isReadOnly) {
        if (props.activeTool === 'move') {
          setIsDragging(true);
          setDragStart({ x: e.clientX - props.transform.x, y: e.clientY - props.transform.y });
        } else if (props.activeTool === 'select') {
          const rect = props.svgRef.current.getBoundingClientRect();
          const x = (e.clientX - rect.left - props.transform.x) / props.transform.scale;
          const y = (e.clientY - rect.top - props.transform.y) / props.transform.scale;
          setSelectionBox({ startX: x, startY: y, endX: x, endY: y });
        }
      } else {
        if (props.connectingMode) props.setConnectingMode(null);
        const rect = props.svgRef.current.getBoundingClientRect();
        const x = (e.clientX - rect.left - props.transform.x) / props.transform.scale;
        const y = (e.clientY - rect.top - props.transform.y) / props.transform.scale;

        if (props.activeTool === 'move' || props.activeTool === 'connect') {
          setIsDragging(true);
          setDragStart({ x: e.clientX - props.transform.x, y: e.clientY - props.transform.y });
        } else if (props.activeTool === 'select') {
          setSelectionBox({ startX: x, startY: y, endX: x, endY: y });
        } else if (props.activeTool === 'frame') {
          setDrawingFrame({ startX: x, startY: y, currentX: x, currentY: y });
        } else if (props.activeTool === 'text') {
          const newText: TextAnnotation = {
            id: `t_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
            x,
            y,
            text: 'New Text',
            fontSize: 16,
            color: '#334155',
            fontWeight: 'normal',
            fontStyle: 'normal',
            textDecoration: 'none'
          };
          props.setPagesWithHistory((prev: Page[]) => prev.map(p => p.id === props.activePageId ? { ...p, texts: [...(p.texts || []), newText] } : p));
        }
      }
      e.currentTarget.setPointerCapture(e.pointerId);
      props.setSelectedNodeIds([]);
      props.setSelectedEdgeId(null);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (isDragging) {
      props.setTransform((prev: any) => ({ ...prev, x: e.clientX - dragStart.x, y: e.clientY - dragStart.y }));
      return;
    }
    if (!props.svgRef.current) return;
    const rect = props.svgRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - props.transform.x) / props.transform.scale;
    const y = (e.clientY - rect.top - props.transform.y) / props.transform.scale;

    if (selectionBox) {
      setSelectionBox(prev => prev ? { ...prev, endX: x, endY: y } : null);
    } else if (drawingFrame) {
      setDrawingFrame(prev => prev ? { ...prev, currentX: x, currentY: y } : null);
    } else if (resizingSection) {
      // Resizing section logic
      const dx = (e.clientX - resizingSection.startX) / props.transform.scale;
      const dy = (e.clientY - resizingSection.startY) / props.transform.scale;

      props.setPages((prevPages: Page[]) => prevPages.map(p => {
        if (p.id !== props.activePageId) return p;
        return {
          ...p,
          sections: (p.sections || []).map(s => {
            if (s.id !== resizingSection.id) return s;
            if (resizingSection.type === 'height') return { ...s, height: Math.max(50, resizingSection.initialHeight + dy) };
            else return { ...s, width: Math.max(200, resizingSection.initialWidth + dx) };
          })
        };
      }));
    } else if (resizingFrame) {
      // Resizing frame logic
      const dx = (e.clientX - resizingFrame.startX) / props.transform.scale;
      const dy = (e.clientY - resizingFrame.startY) / props.transform.scale;
      props.setPages((prevPages: Page[]) => prevPages.map(p => {
        if (p.id !== props.activePageId) return p;
        return {
          ...p,
          frames: (p.frames || []).map(s => {
            if (s.id !== resizingFrame.id) return s;
            let { x: nx, y: ny, width: nw, height: nh } = resizingFrame.initialRect;
            if (resizingFrame.edge.includes('left')) { nx += dx; nw -= dx; }
            if (resizingFrame.edge.includes('right')) nw += dx;
            if (resizingFrame.edge.includes('top')) { ny += dy; nh -= dy; }
            if (resizingFrame.edge.includes('bottom')) nh += dy;
            return { ...s, x: nx, y: ny, width: Math.max(50, nw), height: Math.max(50, nh) };
          })
        };
      }));
    } else if (draggingTextId) {
      const dx = (e.clientX - dragStart.x) / props.transform.scale;
      const dy = (e.clientY - dragStart.y) / props.transform.scale;
      props.setPages((prev: Page[]) => prev.map(p => p.id === props.activePageId ? {
        ...p,
        texts: p.texts?.map(t => t.id === draggingTextId ? { ...t, x: t.x + dx, y: t.y + dy } : t)
      } : p));
      setDragStart({ x: e.clientX, y: e.clientY });
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (drawingFrame) {
      const width = Math.abs(drawingFrame.currentX - drawingFrame.startX);
      const height = Math.abs(drawingFrame.currentY - drawingFrame.startY);
      if (width > 20 && height > 20) {
        const newFrame: Frame = {
          id: `frame_${Date.now()}`,
          x: Math.min(drawingFrame.startX, drawingFrame.currentX),
          y: Math.min(drawingFrame.startY, drawingFrame.currentY),
          width, height, label: 'New Frame', color: '#E2E8F0'
        };
        props.setFrames((prev: Frame[]) => [...prev, newFrame]);
      }
    }
    setIsDragging(false);
    setSelectionBox(null);
    setDrawingFrame(null);
    setResizingSection(null);
    setResizingFrame(null);
    setDraggingTextId(null);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  return {
    isDragging,
    selectionBox,
    drawingFrame,
    resizingFrame,
    resizingSection,
    draggingTextId,
    dragStart,
    handleWheel,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    setResizingSection,
    setResizingFrame,
    setDraggingTextId,
    setDragStart
  };
};
