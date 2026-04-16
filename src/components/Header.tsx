import React from 'react';
import { Pencil, ChevronDown, Cloud, CloudOff, RefreshCw, Download } from 'lucide-react';

interface HeaderProps {
  fileName: string;
  setFileName: (name: string) => void;
  isEditingFileName: boolean;
  setIsEditingFileName: (isEditing: boolean) => void;
  editFileName: string;
  setEditFileName: (name: string) => void;
  showExport: boolean;
  setShowExport: (show: boolean) => void;
  exportActivePageAsJSON: () => void;
  exportAsSVG: () => void;
  exportAsXML: () => void;
  onImportClick: () => void;
  fileInputRef: React.RefObject<HTMLInputElement>;
  handleImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
  view: 'canvas' | 'data';
  setView: (view: 'canvas' | 'data') => void;
  isSaving?: boolean;
  isOnline?: boolean;
  onSaveNow?: () => void;
  isReadOnly?: boolean;
}

export default function Header({
  fileName,
  setFileName,
  isEditingFileName,
  setIsEditingFileName,
  editFileName,
  setEditFileName,
  showExport,
  setShowExport,
  exportAsSVG,
  exportActivePageAsJSON,
  exportAsXML,
  onImportClick,
  fileInputRef,
  handleImport,
  view,
  setView,
  isSaving = false,
  isOnline = false,
  onSaveNow,
  isReadOnly = false
}: HeaderProps) {
  return (
    <header className="flex items-center justify-between h-16 px-4 border-b border-gray-300 shrink-0 bg-white shadow-sm z-50">
      <div className="flex items-center gap-4 flex-1">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#0EA5E9] flex items-center justify-center text-white font-bold text-sm shadow-sm">M</div>
          <span className="font-bold text-base text-slate-800 tracking-tight">MindMapper</span>
        </div>
        
        <div className="h-6 w-px bg-slate-200 mx-2" />

        <div className="flex items-center gap-1 whitespace-nowrap">
          {isEditingFileName && !isReadOnly ? (
            <input
              autoFocus
              type="text"
              value={editFileName}
              onChange={(e) => setEditFileName(e.target.value)}
              onBlur={() => {
                if (editFileName.trim()) setFileName(editFileName.trim());
                setIsEditingFileName(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  if (editFileName.trim()) setFileName(editFileName.trim());
                  setIsEditingFileName(false);
                } else if (e.key === 'Escape') {
                  setIsEditingFileName(false);
                }
              }}
              className="text-sm font-medium bg-slate-50 border border-slate-200 focus:outline-none focus:ring-1 focus:ring-[#0EA5E9] rounded px-2 py-0.5 w-48 transition-all"
            />
          ) : (
            <div
              onClick={() => {
                if (!isReadOnly) {
                  setEditFileName(fileName);
                  setIsEditingFileName(true);
                }
              }}
              className={`flex items-center gap-2 text-sm font-medium px-2 py-1 rounded group transition-all ${isReadOnly ? 'cursor-default' : 'cursor-pointer hover:bg-slate-50'}`}
            >
              <span className="truncate max-w-[200px] text-slate-600">{fileName}</span>
              {!isReadOnly && <Pencil size={14} className="text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />}
            </div>
          )}
        </div>

        {/* Sync Status Badge / Read Only Badge */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 border border-slate-100 text-[10px] font-bold tracking-tight uppercase select-none">
          {isReadOnly ? (
            <>
              <div className="w-1.5 h-1.5 rounded-full bg-blue-400" />
              <span className="text-blue-600">View Only</span>
            </>
          ) : isOnline ? (
            <>
              <div className={`w-1.5 h-1.5 rounded-full transition-colors ${isSaving ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'}`} />
              <span className={isSaving ? 'text-amber-600' : 'text-emerald-600'}>
                {isSaving ? 'Saving...' : 'Synced'}
              </span>
              {onSaveNow && !isSaving && (
                <button 
                  onClick={onSaveNow} 
                  title="Save now"
                  className="ml-0.5 text-slate-400 hover:text-[#0EA5E9] transition-colors p-0.5"
                >
                  <RefreshCw size={10} />
                </button>
              )}
            </>
          ) : (
            <>
              <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />
              <span className="text-slate-500">Offline</span>
              <CloudOff size={10} className="ml-1 text-slate-300" />
            </>
          )}
        </div>
      </div>

      <div className="flex items-center justify-center flex-1">
        {!isReadOnly && (
          <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200 shadow-inner">
            <button 
              onClick={() => setView('canvas')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all ${
                view === 'canvas' 
                  ? 'bg-white text-sky-600 shadow-sm' 
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Canvas
            </button>
            <button 
              onClick={() => setView('data')}
              className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-all ${
                view === 'data' 
                  ? 'bg-white text-sky-600 shadow-sm' 
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Data Input
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 flex-1 relative">
        <button
          onClick={onImportClick}
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded hover:bg-slate-200 transition-colors"
        >
          <Download size={16} className="rotate-180" />
          <span>Import</span>
        </button>
        <input type="file" accept=".json,.xml" ref={fileInputRef} onChange={handleImport} className="hidden" />

        <div className="relative">
          <button
            onClick={() => setShowExport(!showExport)}
            className="flex items-center gap-1.5 px-4 py-1.5 text-sm font-bold text-white bg-[#0EA5E9] rounded-lg shadow-sm hover:bg-sky-600 transition-colors"
          >
            <span>Download</span>
            <ChevronDown size={16} />
          </button>

          {showExport && (
            <div className="absolute top-full right-0 mt-2 w-48 bg-white border border-slate-200 shadow-xl rounded-xl py-2 z-50 animate-in fade-in zoom-in duration-150">
              <div className="px-4 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-widest border-b border-slate-50 mb-1">Formats</div>
              <button onClick={exportActivePageAsJSON} className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 flex items-center justify-between group">
                <span className="font-medium">JSON Data</span>
                <span className="text-[9px] bg-blue-50 text-blue-500 px-1.5 py-0.5 rounded font-bold">.json</span>
              </button>
              <button onClick={exportAsXML} className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 flex items-center justify-between group">
                <span className="font-medium">XML Format</span>
                <span className="text-[9px] bg-amber-50 text-amber-500 px-1.5 py-0.5 rounded font-bold">.xml</span>
              </button>
              <button onClick={exportAsSVG} className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 flex items-center justify-between group">
                <span className="font-medium">SVG Vector</span>
                <span className="text-[9px] bg-purple-50 text-purple-500 px-1.5 py-0.5 rounded font-bold">.svg</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
