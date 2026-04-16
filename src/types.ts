import { Block } from './components/BlockEditor';

export type Node = {
  id: string;
  label: string;
  color: string;
  points: number;
  parentId: string | null;
  collapsed: boolean;
  x?: number;
  y?: number;
  description?: Block[];
  sectionId?: string;
};

export type EdgeShape = 'none' | 'line-arrow' | 'triangle-arrow' | 'circle';

export type Edge = {
  id: string;
  sourceId: string;
  targetId: string;
  type: 'direct' | 'indirect';
  color: string;
  sourceShape?: EdgeShape;
  targetShape?: EdgeShape;
};

export type Frame = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  color: string;
};

export type TextAnnotation = {
  id: string;
  x: number;
  y: number;
  text: string;
  fontSize: number;
  color: string;
  fontWeight: 'normal' | 'bold';
  fontStyle: 'normal' | 'italic';
  textDecoration: 'none' | 'underline';
};

export type Section = {
  id: string;
  title: string;
  color: string;
  height: number;
  width?: number;
  x?: number;
};

export type Page = {
  id: string;
  name: string;
  nodes: Node[];
  edges: Edge[];
  frames?: Frame[];
  texts?: TextAnnotation[];
  sections?: Section[];
};

export type Tool = 'select' | 'move' | 'connect' | 'frame' | 'text';

export const COLORS = ['#0EA5E9', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#64748B'];

export const NODE_COLORS = ['#EF4444', '#F97316', '#F59E0B', '#84CC16', '#22C55E', '#06B6D4', '#3B82F6', '#6366F1', '#8B5CF6', '#D946EF', '#F43F5E'];

export const getNodeDimensions = (points: number, label: string = '') => {
  const p = Math.max(1, Math.min(10, points || 3));
  const fontSize = 10 + p * 1.5;

  // More accurate character width estimation
  const charWidth = fontSize * 0.55;
  const estimatedTextWidth = label.length * charWidth;

  const baseWidth = 80 + p * 15;
  const baseHeight = 60 + p * 4;

  const MAX_WIDTH = 400; // Increased max width for better balance
  const MIN_WIDTH = baseWidth;

  // Calculate width: stretch up to MAX_WIDTH if needed
  const width = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, estimatedTextWidth + 40));

  // Calculate height: account for wrapping
  const availableWidthForText = width - 30;
  const numLines = Math.max(1, Math.ceil(estimatedTextWidth / availableWidthForText));
  const height = Math.max(baseHeight, (numLines * fontSize * 1.4) + 24);

  return {
    width,
    height,
    fontSize
  };
};

export const getLightColor = (hex: string) => {
  hex = hex.replace(/^#/, '');
  if (hex.length === 3) hex = hex.split('').map(c => c + c).join('');
  let r = parseInt(hex.slice(0, 2), 16) || 0;
  let g = parseInt(hex.slice(2, 4), 16) || 0;
  let b = parseInt(hex.slice(4, 6), 16) || 0;

  // Mix 60% white into the colour for a visible but not washed-out fill
  const mix = 0.60;
  r = Math.round(r * (1 - mix) + 255 * mix);
  g = Math.round(g * (1 - mix) + 255 * mix);
  b = Math.round(b * (1 - mix) + 255 * mix);

  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
};
