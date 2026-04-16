import React, { useState, useRef, useEffect, useMemo } from 'react';
import Sidebar from './components/Sidebar';
import PropertiesPanel from './components/PropertiesPanel';
import Canvas from './components/Canvas';
import Header from './components/Header';
import PageTabs from './components/PageTabs';
import DataInputView from './components/DataInputView';
import { useMindMapState } from './hooks/useMindMapState';
import { useCanvasHandlers } from './hooks/useCanvasHandlers';
import { getEdgeData } from './utils/edgeUtils';
import * as exportUtils from './utils/exportUtils';
import { Node, Frame, Edge } from './types';

export default function App() {
  const state = useMindMapState();
  const {
    fileName, setFileName,
    pages, setPages,
    activePageId, setActivePageId,
    activePage,
    nodes, coloredNodes, layoutedNodes, setNodes,
    edges, setEdges,
    frames, setFrames,
    texts,
    sections, coloredSections, setSections,
    past, setPast,
    future, setFuture,
    isReadOnly, setIsReadOnly,
    activeTool, setActiveTool,
    view, setView,
    selectedNodeIds, setSelectedNodeIds,
    selectedEdgeId, setSelectedEdgeId,
    editingNodeId, setEditingNodeId,
    selectedFrameId, setSelectedFrameId,
    editingFrameId, setEditingFrameId,
    selectedTextId, setSelectedTextId,
    editingTextId, setEditingTextId,
    transform, setTransform,
    isSaving, isOnline, saveNow,
    undo,
    handleNewNode, handleDeleteNode, toggleCollapse,
    updateNodePoints, updateNodeColor, updateEdgeColor,
    toggleEdgeType, handleReparentNode,
    handleAddPage, handleRenamePage, handleDuplicatePage, handleDeletePage,
    handleDeleteSection,
    setPagesWithHistory
  } = state;

  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);

  const [leftPanelWidth] = useState(240);
  const [rightPanelWidth] = useState(300);
  const [isEditingFileName, setIsEditingFileName] = useState(false);
  const [editFileName, setEditFileName] = useState("");
  const [showExport, setShowExport] = useState(false);
  const [bgType, setBgType] = useState<'dotted' | 'lines' | 'none'>('dotted');
  const [connectorType, setConnectorType] = useState<'direct' | 'indirect'>('direct');
  const [connectingMode, setConnectingMode] = useState<{ sourceId: string, type: 'direct' | 'indirect' } | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);
  const editInputRef = useRef<HTMLTextAreaElement>(null); // Canvas expects HTMLTextAreaElement for node editing
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handlers = useCanvasHandlers({
    svgRef,
    transform,
    setTransform,
    activeTool,
    isReadOnly,
    connectingMode,
    setConnectingMode,
    setSelectedNodeIds,
    setSelectedEdgeId,
    setPagesWithHistory,
    activePageId,
    layoutedNodes,
    setNodes,
    setFrames,
    setPages,
    setSections,
    setPast,
    setFuture,
    pages
  });

  const visibleEdges = useMemo(() => {
    const visibleNodeIds = new Set(layoutedNodes.map(n => n.id));
    
    // Process explicit edges and match their color to the source node if they are 'direct'
    const explicitEdges = edges
      .filter(e => visibleNodeIds.has(e.sourceId) && visibleNodeIds.has(e.targetId))
      .map(e => {
        if (e.type === 'direct') {
          const sourceNode = coloredNodes.find(n => n.id === e.sourceId);
          return { ...e, color: sourceNode?.color || e.color };
        }
        return e;
      });

    const treeEdges: Edge[] = [];
    coloredNodes.forEach(node => {
      if (node.parentId && visibleNodeIds.has(node.id) && visibleNodeIds.has(node.parentId)) {
        const alreadyExists = explicitEdges.some(e =>
          (e.sourceId === node.parentId && e.targetId === node.id) ||
          (e.sourceId === node.id && e.targetId === node.parentId)
        );
        if (!alreadyExists) {
          const parentNode = coloredNodes.find(n => n.id === node.parentId);
          treeEdges.push({
            id: `tree_${node.parentId}_${node.id}`,
            sourceId: node.parentId,
            targetId: node.id,
            type: 'direct',
            color: parentNode?.color ?? '#64748B'
          } as any);
        }
      }
    });
    return [...explicitEdges, ...treeEdges];
  }, [layoutedNodes, edges, coloredNodes]);

  useEffect(() => {
    document.title = fileName ? `${fileName} - MindMapper` : 'MindMapper';
  }, [fileName]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || (e.target as HTMLElement).isContentEditable) return;
      if (isReadOnly) {
        if (e.key === 'Escape') {
          setSelectedNodeIds([]);
          setSelectedEdgeId(null);
          setEditingNodeId(null);
          setShowExport(false);
        }
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedNodeIds.length > 0) handleDeleteNode();
        else if (selectedEdgeId) {
          setEdges(prev => prev.filter(edge => edge.id !== selectedEdgeId));
          setSelectedEdgeId(null);
        }
      } else if (e.key === 'Escape') {
        setSelectedNodeIds([]);
        setSelectedEdgeId(null);
        setEditingNodeId(null);
        setShowExport(false);
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'z') {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedNodeIds, selectedEdgeId, past, pages]);

  const centerOnNode = (nodeId: string) => {
    const node = layoutedNodes.find(n => n.id === nodeId);
    if (node && node.x !== undefined && node.y !== undefined && svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      setTransform({
        x: rect.width / 2 - node.x * transform.scale,
        y: rect.height / 2 - node.y * transform.scale,
        scale: transform.scale
      });
      setSelectedNodeIds([nodeId]);
    }
  };

  const handleRenameProject = (newName: string) => {
    setFileName(newName);
    setTimeout(() => saveNow(), 0);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        if (json.pages && Array.isArray(json.pages)) {
          setPast([]);
          setFuture([]);
          const normalizedPages = json.pages.map((p: any) => ({
            ...p,
            id: `page_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            name: p.name || 'Imported Page',
            nodes: p.nodes || [],
            edges: p.edges || [],
            frames: p.frames || [],
            sections: p.sections || [],
            texts: p.texts || []
          }));
          setPages(prev => [...prev, ...normalizedPages]);
          if (normalizedPages.length > 0) setActivePageId(normalizedPages[0].id);
          if (json.fileName) setFileName(json.fileName);
          setSelectedNodeIds([]);
          setSelectedEdgeId(null);
          setTimeout(() => saveNow(), 100);
        }
      } catch (error) {
        alert("Invalid JSON file structure");
      }
    };
    reader.readAsText(file);
    setShowExport(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden text-slate-800 font-sans bg-white">
      <Header
        fileName={fileName}
        setFileName={handleRenameProject}
        isEditingFileName={isEditingFileName}
        setIsEditingFileName={setIsEditingFileName}
        editFileName={editFileName}
        setEditFileName={setEditFileName}
        showExport={showExport}
        setShowExport={setShowExport}
        exportActivePageAsJSON={() => exportUtils.exportActivePageAsJSON(fileName, activePage)}
        exportAsSVG={() => exportUtils.exportAsSVG(svgRef.current, fileName, nodes, frames, texts, sections)}
        exportAsXML={() => exportUtils.exportAsXML(fileName, activePage)}
        onImportClick={() => fileInputRef.current?.click()}
        fileInputRef={fileInputRef}
        handleImport={handleImport}
        view={view}
        setView={setView}
        isSaving={isSaving}
        isOnline={isOnline}
        onSaveNow={saveNow}
        isReadOnly={isReadOnly}
      />

      <PageTabs
        pages={pages}
        activePageId={activePageId}
        onSelectPage={(id) => {
          setActivePageId(id);
          setSelectedNodeIds([]);
          setSelectedEdgeId(null);
        }}
        onAddPage={handleAddPage}
        onRenamePage={handleRenamePage}
        onDuplicatePage={handleDuplicatePage}
        onDeletePage={handleDeletePage}
        isReadOnly={isReadOnly}
      />

      <main className="flex-1 flex overflow-hidden">
        {view !== 'data' && (
          <Sidebar
            leftPanelWidth={leftPanelWidth}
            nodes={coloredNodes}
            layoutedNodes={layoutedNodes}
            sections={coloredSections}
            transform={transform}
            selectedNodeId={selectedNodeIds[0] || null}
            centerOnNode={centerOnNode}
            toggleCollapse={toggleCollapse}
            handleReparentNode={handleReparentNode}
          />
        )}

        {view === 'data' ? (
          <DataInputView
            nodes={coloredNodes}
            edges={edges}
            sections={coloredSections}
            rootNodeId={nodes.find(n => !n.parentId)?.id || nodes[0]?.id || ''}
            onUpdateNodes={setNodes}
            onUpdateEdges={setEdges}
            onUpdateSections={setSections}
            onDeleteNode={handleDeleteNode}
            onDeleteSection={handleDeleteSection}
            onClose={() => setView('canvas')}
          />
        ) : (
          <Canvas
            {...state}
            {...handlers}
            visibleEdges={visibleEdges}
            bgType={bgType}
            setBgType={setBgType}
            connectorType={connectorType}
            setConnectorType={setConnectorType}
            connectingMode={connectingMode}
            setConnectingMode={setConnectingMode}
            svgRef={svgRef}
            handleExportFrame={(f: Frame, m: 'copy' | 'download') => exportUtils.handleExportFrame(svgRef.current, f, m)}
            getEdgeData={(s, t, type) => getEdgeData(s, t, layoutedNodes, type as any)}
            editInputRef={editInputRef}
            editingSectionId={editingSectionId}
            setEditingSectionId={setEditingSectionId}
            resizingSection={handlers.resizingSection}
            setResizingSection={handlers.setResizingSection}
            resizingFrame={handlers.resizingFrame}
            setResizingFrame={handlers.setResizingFrame}
            selectionBox={handlers.selectionBox}
            drawingFrame={handlers.drawingFrame}
          />
        )}

        {view !== 'data' && selectedNodeIds.length > 0 && !isReadOnly && (
          <PropertiesPanel
            className="border-l border-gray-300"
            rightPanelWidth={rightPanelWidth}
            selectedNodeIds={selectedNodeIds}
            selectedNode={selectedNodeIds.length === 1 ? coloredNodes.find(n => n.id === selectedNodeIds[0]) : undefined}
            setNodes={setNodes}
            nodes={coloredNodes}
            edges={edges}
            sections={coloredSections}
          />
        )}
      </main>
    </div>
  );
}
