import { Node } from '../types';

// Section Color System


const SECTION_PALETTE_HSL: [number, number, number][] = [
  [217, 91, 60],  // Blue
  [152, 68, 43],  // Emerald
  [38, 92, 50],   // Amber
  [4, 86, 58],    // Red
  [262, 83, 65],  // Violet
  [330, 82, 60],  // Pink
  [190, 91, 43],  // Cyan
  [25, 94, 53],   // Orange
];


export const hslToHex = (h: number, s: number, l: number): string => {
  l /= 100;
  const a = (s * Math.min(l, 1 - l)) / 100;
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
};

export const getSectionColor = (index: number): string => {
  const [h, s, l] = SECTION_PALETTE_HSL[index % SECTION_PALETTE_HSL.length];
  return hslToHex(h, s, l);
};

interface TreeNode extends Node {
  children: TreeNode[];
}


export const buildTree = (nodes: Node[]): TreeNode[] => {
  const map = new Map<string, TreeNode>();
  const roots: TreeNode[] = [];

  nodes.forEach(n => map.set(n.id, { ...n, children: [] }));

  nodes.forEach(n => {
    const treeNode = map.get(n.id)!;
    if (n.parentId && map.has(n.parentId)) {
      map.get(n.parentId)!.children.push(treeNode);
    } else {
      roots.push(treeNode);
    }
  });

  return roots;
};


export const assignNodeColors = (nodes: Node[]): Node[] => {
  if (nodes.length === 0) return nodes;

  const tree = buildTree(nodes);
  // Map from id → assigned colour so we can reconstruct the flat list
  const colorMap = new Map<string, string>();


  const traverse = (
    node: TreeNode,
    hue: number,
    depth: number,
    hueStep: number,
    groupIndex: number
  ) => {

    const lightness = Math.min(58, 35 + depth * 8);
    // Keep saturation strong, only slightly soft at depth
    const saturation = Math.max(65, 88 - depth * 6);

    colorMap.set(node.id, hslToHex(hue, saturation, lightness));

    node.children.forEach((child, idx) => {
      const isNewParent = child.children.length > 0;

      if (isNewParent) {
        // New parent — shift the hue to start a fresh colour group.
        const newHue = (hue + hueStep + idx * (hueStep / 2)) % 360;
        traverse(child, newHue, depth + 1, hueStep, idx);
      } else {
        // Leaf child — inherit the current hue (same colour family, slightly lighter)
        traverse(child, hue, depth + 1, hueStep, idx);
      }
    });
  };

  // Distribute root hues evenly around the colour wheel (golden angle-inspired)
  const rootCount = tree.length;
  const baseStep = rootCount > 1 ? 360 / rootCount : 150;

  tree.forEach((root, idx) => {
    const rootHue = (idx * baseStep) % 360;
    traverse(root, rootHue, 0, 60, idx);
  });

  // Reconstruct the flat list preserving original order, with updated colours
  return nodes.map(n => ({
    ...n,
    color: colorMap.get(n.id) ?? n.color,
  }));
};
