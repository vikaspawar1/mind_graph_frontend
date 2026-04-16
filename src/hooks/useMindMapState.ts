import { useState, useMemo, useEffect } from 'react';
import { Page, Node, Edge, Frame, Section, Tool } from '../types';
import { useBackendSync } from '../useBackendSync';
import { assignNodeColors, getSectionColor } from '../utils/colorUtils';
import { calculateLayout } from '../utils/layoutEngine';

const INITIAL_PAGES: Page[] = [
  { id: 'page1', name: 'Page 1', nodes: [
    { id: 'root', label: 'Central Idea', color: '#0F172A', points: 5, parentId: null, collapsed: false },
  ], edges: [], frames: [], sections: [
    { id: 'section_1', title: 'Main Concepts', color: '#0EA5E9', height: 400 }
  ] }
];

export const useMindMapState = () => {
  const [fileName, setFileName] = useState("Untitled Mind Map");
  const [pages, setPages] = useState<Page[]>(INITIAL_PAGES);
  const [activePageId, setActivePageId] = useState('page1');
  const [past, setPast] = useState<Page[][]>([]);
  const [future, setFuture] = useState<Page[][]>([]);
  const [isReadOnly, setIsReadOnly] = useState(false);

  // Tools & UI State
  const [activeTool, setActiveTool] = useState<Tool>('select');
  const [view, setView] = useState<'canvas' | 'data'>('canvas');
  const [selectedNodeIds, setSelectedNodeIds] = useState<string[]>([]);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [selectedFrameId, setSelectedFrameId] = useState<string | null>(null);
  const [editingFrameId, setEditingFrameId] = useState<string | null>(null);
  const [selectedTextId, setSelectedTextId] = useState<string | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });

  // Backend Sync
  const { isSaving, isOnline, saveNow } = useBackendSync({
    fileName,
    pages,
    activePageId,
    setPages,
    setFileName,
    setActivePageId,
  });

  const setPagesWithHistory = (updater: Page[] | ((prev: Page[]) => Page[])) => {
    setPages(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      setPast(p => [...p.slice(-49), prev]);
      setFuture([]);
      return next;
    });
  };

  const undo = () => {
    if (past.length === 0) return;
    const previous = past[past.length - 1];
    setPast(prev => prev.slice(0, -1));
    setFuture(prev => [pages, ...prev]);
    setPages(previous);
  };

  const activePage = pages.find(p => p.id === activePageId) || pages[0];
  const nodes = activePage.nodes;
  const edges = activePage.edges;
  const frames = activePage.frames || [];
  const texts = activePage.texts || [];
  const sections = activePage.sections || [];

  const setNodes = (updater: Node[] | ((prev: Node[]) => Node[])) => {
    setPagesWithHistory(prev => prev.map(p => {
      if (p.id === activePageId) {
        return { ...p, nodes: typeof updater === 'function' ? updater(p.nodes) : updater };
      }
      return p;
    }));
  };

  const setEdges = (updater: Edge[] | ((prev: Edge[]) => Edge[])) => {
    setPagesWithHistory(prev => prev.map(p => {
      if (p.id === activePageId) {
        return { ...p, edges: typeof updater === 'function' ? updater(p.edges) : updater };
      }
      return p;
    }));
  };

  const setFrames = (updater: Frame[] | ((prev: Frame[]) => Frame[])) => {
    setPagesWithHistory(prev => prev.map(p => {
      if (p.id === activePageId) {
        return { ...p, frames: typeof updater === 'function' ? updater(p.frames || []) : updater };
      }
      return p;
    }));
  };

  const setSections = (updater: Section[] | ((prev: Section[]) => Section[])) => {
    setPagesWithHistory(prev => prev.map(p => {
      if (p.id === activePageId) {
        return { ...p, sections: typeof updater === 'function' ? updater(p.sections || []) : updater };
      }
      return p;
    }));
  };

  const coloredNodes = useMemo(() => assignNodeColors(nodes), [nodes]);
  const coloredSections = useMemo(() => sections.map((s, idx) => ({
    ...s,
    color: getSectionColor(idx)
  })), [sections]);

  const layoutedNodes = useMemo(() => calculateLayout(coloredNodes), [coloredNodes]);

  return {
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
    setPagesWithHistory, undo,
    
    // Actions
    handleNewNode: () => {
      const parentId = selectedNodeIds[0] || nodes[0]?.id;
      const parentNode = nodes.find(n => n.id === parentId);
      
      const newNodeId = `node_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
      const newEdgeId = `e_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;

      setPagesWithHistory(prev => prev.map(p => {
        if (p.id === activePageId) {
          let pSections = p.sections || [];
          let targetSectionId = (pSections.length > 0 ? pSections[pSections.length - 1].id : undefined);
          
          if (!targetSectionId && pSections.length === 0) {
            const newSection = { 
              id: `section_${Date.now()}`, 
              title: 'Main Section', 
              color: '#0EA5E9', 
              height: 400 
            };
            pSections = [newSection];
            targetSectionId = newSection.id;
          }

          const newNode: Node = {
            id: newNodeId,
            label: 'New Node',
            color: '#94A3B8',
            points: 3,
            parentId,
            collapsed: false,
            sectionId: targetSectionId
          };

          const newEdge: Edge = {
            id: newEdgeId,
            sourceId: parentId,
            targetId: newNodeId,
            type: 'direct',
            color: '#94A3B8',
            sourceShape: 'none',
            targetShape: 'none'
          };

          return {
            ...p,
            sections: pSections,
            nodes: p.nodes.map(n => n.id === parentId ? { ...n, collapsed: false } : n).concat(newNode),
            edges: (p.edges || []).concat(newEdge)
          };
        }
        return p;
      }));
      
      setSelectedNodeIds([newNodeId]);
    },

    handleDeleteNode: (id?: string) => {
      const idsToDelete = id ? [id] : selectedNodeIds;
      if (idsToDelete.length === 0) return;

      const getDescendants = (nodeId: string): string[] => {
        const children = nodes.filter(n => n.parentId === nodeId).map(n => n.id);
        return [nodeId, ...children.flatMap(getDescendants)];
      };

      const toDelete = new Set(idsToDelete.flatMap(getDescendants));
      toDelete.delete('root');
      if (toDelete.size === 0) return;

      setNodes(prev => prev.filter(n => !toDelete.has(n.id)));
      setEdges(prev => prev.filter(e => !toDelete.has(e.sourceId) && !toDelete.has(e.targetId)));
      setSelectedNodeIds(prev => prev.filter(selectedId => !toDelete.has(selectedId)));
    },

    toggleCollapse: (nodeId: string) => {
      setNodes(prev => prev.map(n => n.id === nodeId ? { ...n, collapsed: !n.collapsed } : n));
    },

    updateNodePoints: (id: string, points: number) => {
      setNodes(prev => prev.map(n => n.id === id ? { ...n, points } : n));
    },

    updateNodeColor: (id: string, color: string) => {
      setNodes(prev => prev.map(n => n.id === id ? { ...n, color } : n));
    },

    updateEdgeColor: (id: string, color: string) => {
      setEdges(prev => prev.map(e => e.id === id ? { ...e, color } : e));
    },

    toggleEdgeType: (id: string) => {
      setEdges(prev => prev.map(e => e.id === id ? { ...e, type: e.type === 'direct' ? 'indirect' : 'direct' } : e));
    },

    handleReparentNode: (nodeId: string, newParentId: string | null) => {
      setNodes(prev => prev.map(n => n.id === nodeId ? { ...n, parentId: newParentId } : n));
    },

    handleAddPage: () => {
      const newPageId = `page_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
      setPages(prev => {
        const uniqueRootId = `node_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        const newPage = {
          id: newPageId,
          name: `Page ${prev.length + 1}`,
          nodes: [{ id: uniqueRootId, label: 'Central Idea', color: '#0EA5E9', points: 5, parentId: null, collapsed: false }],
          edges: [],
          frames: [],
          sections: [
            { id: `section_${Date.now()}`, title: 'Main Concepts', color: '#0EA5E9', height: 400 }
          ],
          texts: []
        };
        return [...prev, newPage];
      });
      setActivePageId(newPageId);
      setSelectedNodeIds([]);
      setSelectedEdgeId(null);
    },

    handleRenamePage: (id: string, newName: string) => {
      setPages(prev => prev.map(p => p.id === id ? { ...p, name: newName } : p));
    },

    handleDuplicatePage: (id: string) => {
      const pageToDuplicate = pages.find(p => p.id === id);
      if (!pageToDuplicate) return;

      const newPageId = `page_${Date.now()}`;
      setPages(prev => {
        const index = prev.findIndex(p => p.id === id);
        const newPages = [...prev];
        const nodeIdMap: Record<string, string> = {};
        const duplicatedNodes = pageToDuplicate.nodes.map(n => {
          const newId = `node_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
          nodeIdMap[n.id] = newId;
          return { ...n, id: newId, parentId: n.parentId ? nodeIdMap[n.parentId] : null };
        });
        const duplicatedEdges = (pageToDuplicate.edges || []).map(e => ({
          ...e,
          id: `e_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
          sourceId: nodeIdMap[e.sourceId] || e.sourceId,
          targetId: nodeIdMap[e.targetId] || e.targetId
        }));
        const duplicatedPage = {
          ...pageToDuplicate,
          id: newPageId,
          name: `${pageToDuplicate.name} Copy`,
          nodes: duplicatedNodes,
          edges: duplicatedEdges
        };
        newPages.splice(index + 1, 0, duplicatedPage);
        return newPages;
      });
      setActivePageId(newPageId);
      setSelectedNodeIds([]);
      setSelectedEdgeId(null);
    },

    handleDeletePage: (id: string) => {
      if (pages.length <= 1) return;
      setPages(prev => {
        const newPages = prev.filter(p => p.id !== id);
        if (activePageId === id) {
          setActivePageId(newPages[0].id);
          setSelectedNodeIds([]);
          setSelectedEdgeId(null);
        }
        return newPages;
      });
    },

    handleDeleteSection: (sectionId: string) => {
      setPagesWithHistory(prev => prev.map(p => {
        if (p.id === activePageId) {
          const nodesToDelete = (p.nodes || []).filter(n => n.sectionId === sectionId).map(n => n.id);
          const nodeIdsSet = new Set(nodesToDelete);
          
          return {
            ...p,
            sections: (p.sections || []).filter(s => s.id !== sectionId),
            nodes: (p.nodes || []).filter(n => n.sectionId !== sectionId),
            edges: (p.edges || []).filter(e => !nodeIdsSet.has(e.sourceId) && !nodeIdsSet.has(e.targetId))
          };
        }
        return p;
      }));
    }
  };
};
