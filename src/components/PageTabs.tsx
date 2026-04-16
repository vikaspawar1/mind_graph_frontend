import React, { useState, useEffect, useRef } from 'react';
import { Plus } from 'lucide-react';
import { Page } from '../types';

interface PageTabsProps {
  pages: Page[];
  activePageId: string;
  onSelectPage: (id: string) => void;
  onAddPage: () => void;
  onRenamePage: (id: string, newName: string) => void;
  onDuplicatePage: (id: string) => void;
  onDeletePage: (id: string) => void;
  isReadOnly?: boolean;
}

export default function PageTabs({ pages, activePageId, onSelectPage, onAddPage, onRenamePage, onDuplicatePage, onDeletePage, isReadOnly = false }: PageTabsProps) {
  const [contextMenu, setContextMenu] = useState<{ id: string, x: number, y: number } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = () => setContextMenu(null);
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  // Auto-scroll to active tab
  useEffect(() => {
    if (scrollRef.current) {
      const activeTab = scrollRef.current.querySelector(`[data-active="true"]`);
      if (activeTab) {
        activeTab.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }, [activePageId, pages.length]);

  return (
    <div className="flex items-center h-10 border-b border-slate-200 shrink-0 bg-slate-50 relative group">
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
      
      <div 
        ref={scrollRef}
        className="flex-1 flex overflow-x-auto no-scrollbar scroll-smooth h-full"
      >
        <div className="flex items-center h-full">
          {pages.map(page => (
            <div 
              key={page.id}
              data-active={activePageId === page.id}
              onContextMenu={(e) => {
                if (!isReadOnly) {
                  e.preventDefault();
                  setContextMenu({ id: page.id, x: e.clientX, y: e.clientY });
                }
              }}
              onClick={() => {
                if (editingId !== page.id) onSelectPage(page.id);
              }}
              className={`flex items-center h-full px-4 border-r border-slate-200 text-sm font-semibold cursor-pointer shrink-0 transition-all ${
                activePageId === page.id 
                  ? 'bg-white text-blue-600 border-b-2 border-b-blue-600' 
                  : 'text-slate-500 hover:bg-slate-100 border-b-2 border-b-transparent'
              }`}
            >
              {editingId === page.id ? (
                <input
                  autoFocus
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  onBlur={() => {
                    if (editName.trim()) onRenamePage(page.id, editName.trim());
                    setEditingId(null);
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      if (editName.trim()) onRenamePage(page.id, editName.trim());
                      setEditingId(null);
                    } else if (e.key === 'Escape') {
                      setEditingId(null);
                    }
                  }}
                  className="w-24 bg-transparent border-none focus:outline-none focus:ring-1 focus:ring-blue-500 rounded px-1 text-blue-600"
                />
              ) : (
                <span>{page.name}</span>
              )}
            </div>
          ))}
          
          {!isReadOnly && (
            <button 
              onClick={onAddPage}
              title="Add New Page"
              className="sticky right-0 flex items-center justify-center w-10 h-full text-slate-500 hover:text-blue-600 hover:bg-slate-100 transition-all shrink-0 bg-slate-50 border-l border-slate-200 z-10"
            >
              <Plus size={18} strokeWidth={2.5} />
            </button>
          )}
        </div>
      </div>

      {contextMenu && (
        <div 
          className="fixed z-50 bg-white border border-slate-200 shadow-xl rounded-xl py-1 w-36 overflow-hidden animate-in fade-in zoom-in duration-150"
          style={{ top: contextMenu.y, left: contextMenu.x }}
        >
          <button 
            className="w-full text-left px-4 py-2 text-xs font-semibold hover:bg-slate-50 text-slate-700 transition-colors"
            onClick={() => {
              setEditingId(contextMenu.id);
              setEditName(pages.find(p => p.id === contextMenu.id)?.name || '');
            }}
          >
            Rename
          </button>
          <button 
            className="w-full text-left px-4 py-2 text-xs font-semibold hover:bg-slate-50 text-slate-700 transition-colors"
            onClick={() => onDuplicatePage(contextMenu.id)}
          >
            Duplicate
          </button>
          <div className="h-px bg-slate-100 my-1" />
          <button 
            className="w-full text-left px-4 py-2 text-xs font-semibold hover:bg-red-50 text-red-600 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
            disabled={pages.length === 1}
            onClick={() => onDeletePage(contextMenu.id)}
          >
            Delete
          </button>
        </div>
      )}
    </div>
  );
}
