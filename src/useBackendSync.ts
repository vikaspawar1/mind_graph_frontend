/**
 * useBackendSync – connects the MindGraph frontend state to the Django backend.
 *
 * Features:
 * - Loads the last saved mind-map from the backend on first mount.
 * - Auto-saves after every state change (debounced 1.5 s).
 * - Provides `isSaving` and `isOnline` indicators for the UI.
 * - Falls back gracefully to local-only mode when the backend is unreachable.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { Page } from './types';
import {
  healthCheck,
  listMindMaps,
  createMindMap,
  saveMindMap,
  getMindMap,
  MindMapMeta,
  MindMapFull,
} from './api';

const DEBOUNCE_MS = 1500;        // wait 1.5 s after last change before saving
const STORAGE_KEY = 'mindgraph_map_id';   // localStorage key for current map id

// ─── public interface ──────────────────────────────────────────────────────

interface UseSyncOptions {
  fileName: string;
  pages: Page[];
  activePageId: string;
  setPages: (pages: Page[]) => void;
  setFileName: (name: string) => void;
  setActivePageId: (id: string) => void;
}

interface UseSyncReturn {
  isSaving: boolean;
  isOnline: boolean;
  mindMapId: string | null;
  allMindMaps: MindMapMeta[];
  loadMindMap: (id: string) => Promise<void>;
  saveNow: () => Promise<void>;
}

// ─── hook ──────────────────────────────────────────────────────────────────

export function useBackendSync({
  fileName,
  pages,
  activePageId,
  setPages,
  setFileName,
  setActivePageId,
}: UseSyncOptions): UseSyncReturn {
  const [isSaving, setIsSaving] = useState(false);
  const [isOnline, setIsOnline] = useState(false);
  const [isReady, setIsReady] = useState(false); // Track if initial load is done
  const [mindMapId, setMindMapId] = useState<string | null>(null);
  const [allMindMaps, setAllMindMaps] = useState<MindMapMeta[]>([]);

  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Track whether we've already done the initial load attempt
  const loadAttempted = useRef(false);
  
  // Ref to track the last JSON state that was either loaded or saved
  // to avoid infinite loops when we update state from the backend.
  const lastSavedJsonRef = useRef<string>('');

  // Track refs so debounced callback always sees latest values
  const pagesRef = useRef(pages);
  const fileNameRef = useRef(fileName);
  const activePageIdRef = useRef(activePageId);
  pagesRef.current = pages;
  fileNameRef.current = fileName;
  activePageIdRef.current = activePageId;

  // ── helpers ─────────────────────────────────────────────────────────────

  // Ensure all pages have frames, sections, and texts arrays
  function normalizePages(pages: Page[]): Page[] {
    return pages.map(p => ({
      ...p,
      frames: p.frames ?? [],
      sections: p.sections ?? [],
      texts: p.texts ?? [],
    }));
  }

  const doSave = useCallback(async (id: string | null) => {
    if (!isOnline || !isReady) return;
    
    // Check if anything actually changed since last save/load
    const currentJson = JSON.stringify({ fileName: fileNameRef.current, pages: pagesRef.current });
    if (currentJson === lastSavedJsonRef.current) {
      console.log('[sync] no changes, skipping save');
      return;
    }

    setIsSaving(true);
    try {
      const oldPages = pagesRef.current;
      const oldActiveId = activePageIdRef.current;
      
      let result: MindMapFull;
      const normalizedPages = normalizePages(oldPages);
      if (id) {
        result = await saveMindMap(id, fileNameRef.current, normalizedPages);
      } else {
        result = await createMindMap(fileNameRef.current, normalizedPages);
        setMindMapId(result.id);
        localStorage.setItem(STORAGE_KEY, result.id);
      }
      
      // Update our "last seen" state
      lastSavedJsonRef.current = JSON.stringify({ fileName: result.name, pages: result.pages });
      
      // If we just saved and the backend returned different IDs (e.g. converted temp IDs to UUIDs),
      // we need to update activePageId if it corresponds to one of the renamed pages.
      if (oldPages.length === result.pages.length) {
        const activeIdx = oldPages.findIndex(p => p.id === oldActiveId);
        if (activeIdx !== -1) {
          const newActiveId = result.pages[activeIdx].id;
          if (newActiveId !== oldActiveId) {
            console.log('[sync] updating activePageId:', oldActiveId, '→', newActiveId);
            setActivePageId(newActiveId);
          }
        }
      }

      // Sync data back to the main state
      setPages(result.pages);
      
      console.log('[sync] saved →', result.id);
    } catch (err) {
      console.warn('[sync] save failed:', err);
    } finally {
      setIsSaving(false);
    }
  }, [isOnline, isReady, setPages, setActivePageId]);

  const saveNow = useCallback(async () => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
      debounceTimer.current = null;
    }
    await doSave(mindMapId);
  }, [doSave, mindMapId]);

  const loadMindMap = useCallback(async (id: string) => {
    try {
      const mm = await getMindMap(id);
      
      // Update our "last seen" state BEFORE updating the component state
      // so the auto-save useEffect sees it's already in sync.
      lastSavedJsonRef.current = JSON.stringify({ fileName: mm.name, pages: mm.pages });
      
      setFileName(mm.name);
      setPages(mm.pages);
      setMindMapId(mm.id);
      localStorage.setItem(STORAGE_KEY, mm.id);
      if (mm.pages.length > 0) {
        setActivePageId(mm.pages[0].id);
      }
      setIsReady(true);
    } catch (err) {
      console.warn('[sync] failed to load mind map', id, err);
      setIsReady(true);
    }
  }, [setFileName, setPages, setActivePageId]);

  // ── initial boot ─────────────────────────────────────────────────────────

  useEffect(() => {
    if (loadAttempted.current) return;
    loadAttempted.current = true;

    (async () => {
      const online = await healthCheck();
      setIsOnline(online);
      if (!online) {
        console.info('[sync] backend offline – running in local-only mode');
        setIsReady(true);
        return;
      }

      try {
        const maps = await listMindMaps();
        setAllMindMaps(maps);

        const savedId = localStorage.getItem(STORAGE_KEY);
        const targetId = savedId && maps.find(m => m.id === savedId)
          ? savedId
          : maps[0]?.id ?? null;

        if (targetId) {
          await loadMindMap(targetId);
        } else {
          setIsReady(true);
        }
      } catch (err) {
        console.warn('[sync] initialisation failed:', err);
        setIsReady(true);
      }
    })();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── auto-save on every state change ─────────────────────────────────────

  useEffect(() => {
    if (!isOnline || !isReady) return;

    // Fast check: is local state already identical to what we last saved?
    const currentJson = JSON.stringify({ fileName, pages });
    if (currentJson === lastSavedJsonRef.current) return;

    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => {
      doSave(mindMapId);
    }, DEBOUNCE_MS);

    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current);
    };
  }, [pages, fileName, isOnline, isReady, doSave, mindMapId]);

  return { isSaving, isOnline, mindMapId, allMindMaps, loadMindMap, saveNow };
}
