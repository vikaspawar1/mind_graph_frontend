import React, { useState, useRef, useEffect } from 'react';
import { GripVertical, Image as ImageIcon, Heading1, Heading2, List, Bold, Italic, Underline, Link as LinkIcon, Check, Trash2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export type BlockType = 'paragraph' | 'heading1' | 'heading2' | 'bullet_list' | 'image';

export type Block = {
  id: string;
  type: BlockType;
  content: string;
};

interface BlockEditorProps {
  nodeId: string;
  initialBlocks?: Block[];
  onSave: (blocks: Block[]) => void;
}

function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

const getBlockClass = (type: BlockType) => {
  const base = "outline-none min-h-[1.5em] py-1 px-1 empty:before:content-[attr(data-placeholder)] empty:before:text-slate-300 flex-1";
  switch (type) {
    case 'heading1': return `${base} text-2xl font-bold mt-4 mb-2`;
    case 'heading2': return `${base} text-xl font-semibold mt-3 mb-1`;
    case 'bullet_list': return `${base} list-item list-disc list-inside ml-4`;
    case 'paragraph': 
    default: return `${base} text-sm text-slate-700 leading-relaxed`;
  }
};

const EditableBlock = ({ 
  block, 
  isLast, 
  onInput, 
  onKeyDown, 
  onPaste, 
  setRef 
}: { 
  block: Block, 
  isLast: boolean, 
  onInput: (e: React.FormEvent<HTMLDivElement>) => void, 
  onKeyDown: (e: React.KeyboardEvent) => void, 
  onPaste: (e: React.ClipboardEvent) => void, 
  setRef: (el: HTMLDivElement | null) => void 
}) => {
  const elementRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (elementRef.current && elementRef.current.innerHTML !== block.content) {
      elementRef.current.innerHTML = block.content;
    }
  }, [block.content]);

  return (
    <div
      ref={(el) => {
        elementRef.current = el;
        setRef(el);
      }}
      contentEditable
      suppressContentEditableWarning
      onInput={onInput}
      onKeyDown={onKeyDown}
      onPaste={onPaste}
      className={getBlockClass(block.type)}
      data-placeholder={block.type === 'paragraph' && isLast ? "Type '/' for commands" : ""}
    />
  );
};

export default function BlockEditor({ nodeId, initialBlocks, onSave }: BlockEditorProps) {
  const [blocks, setBlocks] = useState<Block[]>(() => {
    if (initialBlocks && initialBlocks.length > 0) return initialBlocks;
    return [{ id: generateId(), type: 'paragraph', content: '' }];
  });
  
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved'>('idle');
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isFirstRender = useRef(true);
  
  const blockRefs = useRef<{ [key: string]: HTMLElement | null }>({});
  const [paletteBlockId, setPaletteBlockId] = useState<string | null>(null);
  const [toolbarPos, setToolbarPos] = useState<{ top: number, left: number } | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  // Reset when nodeId changes
  useEffect(() => {
    setBlocks(initialBlocks && initialBlocks.length > 0 ? initialBlocks : [{ id: generateId(), type: 'paragraph', content: '' }]);
    setSaveStatus('idle');
    setPaletteBlockId(null);
    isFirstRender.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodeId]);

  // Auto-save
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    
    setSaveStatus('saving');
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    
    saveTimeoutRef.current = setTimeout(() => {
      onSave(blocks);
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
    }, 500);
    
    return () => {
      if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    };
  }, [blocks, onSave]);

  // Formatting toolbar positioning
  useEffect(() => {
    const handleSelectionChange = () => {
      const selection = window.getSelection();
      if (selection && !selection.isCollapsed && selection.rangeCount > 0) {
        const range = selection.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        
        let node = selection.anchorNode;
        let isInsideEditor = false;
        while (node) {
          if (node.nodeType === 1 && (node as Element).classList?.contains('block-editor-container')) {
            isInsideEditor = true;
            break;
          }
          node = node.parentNode;
        }
        
        if (isInsideEditor) {
          setToolbarPos({
            top: rect.top - 40,
            left: rect.left + rect.width / 2
          });
        } else {
          setToolbarPos(null);
        }
      } else {
        setToolbarPos(null);
      }
    };

    document.addEventListener('selectionchange', handleSelectionChange);
    return () => document.removeEventListener('selectionchange', handleSelectionChange);
  }, []);

  const focusBlock = (id: string, atEnd: boolean = false) => {
    setTimeout(() => {
      const el = blockRefs.current[id];
      if (el) {
        el.focus();
        if (atEnd && el.textContent) {
          const selection = window.getSelection();
          const range = document.createRange();
          range.selectNodeContents(el);
          range.collapse(false);
          selection?.removeAllRanges();
          selection?.addRange(range);
        }
      }
    }, 0);
  };

  const updateBlock = (id: string, updates: Partial<Block>) => {
    setBlocks(prev => prev.map(b => b.id === id ? { ...b, ...updates } : b));
  };

  const addBlock = (index: number, newBlock: Block) => {
    setBlocks(prev => {
      const newBlocks = [...prev];
      newBlocks.splice(index + 1, 0, newBlock);
      return newBlocks;
    });
  };

  const removeBlock = (id: string) => {
    setBlocks(prev => {
      if (prev.length === 1) return [{ id: generateId(), type: 'paragraph', content: '' }];
      return prev.filter(b => b.id !== id);
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number, block: Block) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const newType = block.type === 'bullet_list' ? 'bullet_list' : 'paragraph';
      const newId = generateId();
      addBlock(index, { id: newId, type: newType, content: '' });
      focusBlock(newId);
      setPaletteBlockId(null);
    } else if (e.key === 'Backspace') {
      if (block.content === '' || e.currentTarget.textContent === '') {
        e.preventDefault();
        if (block.type !== 'paragraph') {
          updateBlock(block.id, { type: 'paragraph' });
        } else {
          if (index > 0) {
            const prevBlock = blocks[index - 1];
            removeBlock(block.id);
            focusBlock(prevBlock.id, true);
          }
        }
        setPaletteBlockId(null);
      }
    } else if (e.key === 'Escape') {
      setPaletteBlockId(null);
    }
  };

  const handleInput = (e: React.FormEvent<HTMLDivElement>, id: string) => {
    const html = e.currentTarget.innerHTML;
    const text = e.currentTarget.textContent;
    
    updateBlock(id, { content: html });
    
    if (text === '/') {
      setPaletteBlockId(id);
    } else if (paletteBlockId === id) {
      setPaletteBlockId(null);
    }
  };

  const handlePaste = (e: React.ClipboardEvent, index: number, block: Block) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        e.preventDefault();
        const file = items[i].getAsFile();
        if (file) {
          const reader = new FileReader();
          reader.onload = (event) => {
            const base64 = event.target?.result as string;
            const newId = generateId();
            addBlock(index, { id: newId, type: 'image', content: base64 });
            addBlock(index + 1, { id: generateId(), type: 'paragraph', content: '' });
          };
          reader.readAsDataURL(file);
        }
        break;
      }
    }
  };

  const handleSelectCommand = (type: string) => {
    if (!paletteBlockId) return;
    const blockIndex = blocks.findIndex(b => b.id === paletteBlockId);
    
    if (type === 'image') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (event) => {
            const base64 = event.target?.result as string;
            updateBlock(paletteBlockId, { type: 'image', content: base64 });
            addBlock(blockIndex, { id: generateId(), type: 'paragraph', content: '' });
            setPaletteBlockId(null);
          };
          reader.readAsDataURL(file);
        }
      };
      input.click();
    } else {
      updateBlock(paletteBlockId, { type: type as BlockType, content: '' });
      
      // Clear the content of the div manually to remove the '/'
      const el = blockRefs.current[paletteBlockId];
      if (el) el.innerHTML = '';
      
      setPaletteBlockId(null);
      focusBlock(paletteBlockId);
    }
  };

  const formatText = (command: string, value?: string) => {
    document.execCommand(command, false, value);
  };

  return (
    <div className="block-editor-container relative flex flex-col h-full">
      {/* Save Indicator */}
      <div className="absolute top-0 right-0 z-10">
        <AnimatePresence>
          {saveStatus === 'saved' && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md shadow-sm"
            >
              <Check size={12} /> Saved
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Formatting Toolbar */}
      {toolbarPos && (
        <div 
          className="fixed z-50 flex items-center gap-1 bg-slate-800 text-white p-1 rounded-md shadow-lg transform -translate-x-1/2"
          style={{ top: toolbarPos.top, left: toolbarPos.left }}
          onMouseDown={(e) => e.preventDefault()} // Prevent losing selection
        >
          <button onClick={() => formatText('bold')} className="p-1.5 hover:bg-slate-700 rounded"><Bold size={14} /></button>
          <button onClick={() => formatText('italic')} className="p-1.5 hover:bg-slate-700 rounded"><Italic size={14} /></button>
          <button onClick={() => formatText('underline')} className="p-1.5 hover:bg-slate-700 rounded"><Underline size={14} /></button>
          <div className="w-px h-4 bg-slate-600 mx-1" />
          <button onClick={() => {
            const url = prompt('Enter link URL:');
            if (url) formatText('createLink', url);
          }} className="p-1.5 hover:bg-slate-700 rounded"><LinkIcon size={14} /></button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto pb-20">
        {blocks.map((block, index) => (
          <div 
            key={block.id}
            className="group relative flex items-start -ml-6 pl-6 py-0.5"
            draggable
            onDragStart={(e) => {
              setDraggedId(block.id);
              e.dataTransfer.effectAllowed = 'move';
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = 'move';
            }}
            onDrop={(e) => {
              e.preventDefault();
              if (draggedId && draggedId !== block.id) {
                const draggedIndex = blocks.findIndex(b => b.id === draggedId);
                const targetIndex = index;
                const newBlocks = [...blocks];
                const [draggedBlock] = newBlocks.splice(draggedIndex, 1);
                newBlocks.splice(targetIndex, 0, draggedBlock);
                setBlocks(newBlocks);
                onSave(newBlocks);
              }
              setDraggedId(null);
            }}
          >
            {/* Drag Handle */}
            <div className="absolute left-0 top-1.5 opacity-0 group-hover:opacity-100 cursor-grab active:cursor-grabbing p-1 text-slate-400 hover:text-slate-600 transition-opacity">
              <GripVertical size={14} />
            </div>

            {/* Block Content */}
            {block.type === 'image' ? (
              <div className="relative group/img my-2 w-full">
                <img src={block.content} alt="Block" className="max-w-full rounded-md border border-slate-200" />
                <button 
                  onClick={() => removeBlock(block.id)} 
                  className="absolute top-2 right-2 p-1.5 bg-white/90 backdrop-blur rounded-md shadow-sm opacity-0 group-hover/img:opacity-100 transition-opacity hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ) : (
              <div className="relative w-full">
                <EditableBlock
                  block={block}
                  isLast={index === blocks.length - 1}
                  onInput={(e) => handleInput(e, block.id)}
                  onKeyDown={(e) => handleKeyDown(e, index, block)}
                  onPaste={(e) => handlePaste(e, index, block)}
                  setRef={(el) => { blockRefs.current[block.id] = el; }}
                />
                
                {/* Command Palette */}
                {paletteBlockId === block.id && (
                  <div className="absolute left-0 top-full mt-1 z-20 bg-white border border-slate-200 shadow-lg rounded-md py-1 w-48">
                    <div className="px-3 py-1 text-xs font-semibold text-slate-400 uppercase tracking-wider">Basic Blocks</div>
                    <button onMouseDown={(e) => { e.preventDefault(); handleSelectCommand('heading1'); }} className="flex items-center gap-2 w-full px-3 py-1.5 text-sm hover:bg-slate-50 text-left">
                      <Heading1 size={16} className="text-slate-500" /> Heading 1
                    </button>
                    <button onMouseDown={(e) => { e.preventDefault(); handleSelectCommand('heading2'); }} className="flex items-center gap-2 w-full px-3 py-1.5 text-sm hover:bg-slate-50 text-left">
                      <Heading2 size={16} className="text-slate-500" /> Heading 2
                    </button>
                    <button onMouseDown={(e) => { e.preventDefault(); handleSelectCommand('bullet_list'); }} className="flex items-center gap-2 w-full px-3 py-1.5 text-sm hover:bg-slate-50 text-left">
                      <List size={16} className="text-slate-500" /> Bullet List
                    </button>
                    <div className="px-3 py-1 mt-1 text-xs font-semibold text-slate-400 uppercase tracking-wider border-t border-slate-100">Media</div>
                    <button onMouseDown={(e) => { e.preventDefault(); handleSelectCommand('image'); }} className="flex items-center gap-2 w-full px-3 py-1.5 text-sm hover:bg-slate-50 text-left">
                      <ImageIcon size={16} className="text-slate-500" /> Image
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
