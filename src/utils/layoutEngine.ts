import { Node, getNodeDimensions } from '../types';

export const calculateLayout = (nodes: Node[]): Node[] => {
  const NODE_PADDING_X = 100;
  const NODE_PADDING_Y = 250;
  const SIBLING_SPACING = 100;
  
  const childrenMap = new Map<string, Node[]>();
  nodes.forEach(n => {
    if (n.parentId) {
      if (!childrenMap.has(n.parentId)) childrenMap.set(n.parentId, []);
      childrenMap.get(n.parentId)!.push(n);
    }
  });

  const subtreeWidth = new Map<string, number>();
  const nodeHeights = new Map<string, number>();
  const depthMaxHeight = new Map<number, number>();

  function calculateWidthsAndHeights(nodeId: string, depth: number): number {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return 0;

    const dims = getNodeDimensions(node.points, node.label);
    const nodeWidth = dims.width + NODE_PADDING_X;
    nodeHeights.set(nodeId, dims.height);

    const currentMaxHeight = depthMaxHeight.get(depth) || 0;
    depthMaxHeight.set(depth, Math.max(currentMaxHeight, dims.height));

    if (node.collapsed) {
      subtreeWidth.set(nodeId, nodeWidth);
      return nodeWidth;
    }

    const children = childrenMap.get(nodeId) || [];
    if (children.length === 0) {
      subtreeWidth.set(nodeId, nodeWidth);
      return nodeWidth;
    }

    let childrenWidth = 0;
    children.forEach((child, idx) => {
      childrenWidth += calculateWidthsAndHeights(child.id, depth + 1);
      if (idx < children.length - 1) childrenWidth += SIBLING_SPACING;
    });

    const width = Math.max(nodeWidth, childrenWidth);
    subtreeWidth.set(nodeId, width);
    return width;
  }

  const positionedNodes = [...nodes].map(n => ({ ...n }));
  const depthY = new Map<number, number>();

  function assignPositions(nodeId: string, depth: number, xStart: number) {
    const node = positionedNodes.find(n => n.id === nodeId);
    if (!node) return;

    const width = subtreeWidth.get(nodeId) || 0;

    node.x = xStart + width / 2;
    node.y = depthY.get(depth) || 0;

    if (node.collapsed) return;

    const children = childrenMap.get(nodeId) || [];
    let currentX = xStart;

    for (const child of children) {
      const childWidth = subtreeWidth.get(child.id) || 0;
      assignPositions(child.id, depth + 1, currentX);
      currentX += childWidth + SIBLING_SPACING;
    }
  }

  const rootNodes = nodes.filter(n => !n.parentId);
  const TOTAL_SPACING = 300;

  // Calculate total width of all root subtrees to center them
  const rootWidths = rootNodes.map(root => calculateWidthsAndHeights(root.id, 0));
  const totalRootWidth = rootWidths.reduce((sum, w) => sum + w, 0) + (rootNodes.length - 1) * TOTAL_SPACING;

  let xOffset = -totalRootWidth / 2;

  let y = 0;
  const depths = Array.from(depthMaxHeight.keys());
  const maxDepth = depths.length > 0 ? Math.max(...depths) : 0;

  for (let i = 0; i <= maxDepth; i++) {
    depthY.set(i, y);
    y += (depthMaxHeight.get(i) || 40) + NODE_PADDING_Y;
  }

  rootNodes.forEach((root, idx) => {
    const rootWidth = rootWidths[idx];
    assignPositions(root.id, 0, xOffset);
    xOffset += rootWidth + TOTAL_SPACING;
  });

  return positionedNodes;
};
