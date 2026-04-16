import { Node, getNodeDimensions } from '../types';

export const getInterframePoint = (node: Node, targetX: number, targetY: number) => {
  const nx = node.x || 0;
  const ny = node.y || 0;
  const dims = getNodeDimensions(node.points, node.label);
  const w = dims.width / 2 + 1; // Add 1px padding for stroke
  const h = dims.height / 2 + 1;

  const dx = targetX - nx;
  const dy = targetY - ny;

  if (dx === 0 && dy === 0) return { x: nx, y: ny };

  // Calculate interframe with rectangle
  const tanTheta = dy / dx;
  const tanPhi = h / w;

  let ix, iy;
  if (Math.abs(tanTheta) > tanPhi) {
    // Intersects top or bottom
    iy = dy > 0 ? h : -h;
    ix = iy / tanTheta;
  } else {
    // Intersects left or right
    ix = dx > 0 ? w : -w;
    iy = ix * tanTheta;
  }

  return { x: nx + ix, y: ny + iy };
};

export const getEdgeData = (
  source: Node,
  target: Node,
  layoutedNodes: Node[],
  edgeType?: 'direct' | 'indirect'
) => {
  const sx = source.x || 0;
  const sy = source.y || 0;
  const tx = target.x || 0;
  const ty = target.y || 0;

  const midX = (sx + tx) / 2;
  const midY = (sy + ty) / 2;

  let offset = 0;
  if (edgeType === 'indirect') {
    for (const node of layoutedNodes) {
      if (node.id === source.id || node.id === target.id) continue;
      const nx = node.x || 0;
      const ny = node.y || 0;
      const dist = Math.sqrt((nx - midX) ** 2 + (ny - midY) ** 2);
      if (dist < 60) {
        offset = 80;
        break;
      }
    }
  }

  if (offset > 0) {
    const angle = Math.atan2(ty - sy, tx - sx);
    const perpAngle = angle + Math.PI / 2;
    const cx = midX + Math.cos(perpAngle) * offset;
    const cy = midY + Math.sin(perpAngle) * offset;

    const start = getInterframePoint(source, cx, cy);
    const end = getInterframePoint(target, cx, cy);

    const startAngle = Math.atan2(cy - start.y, cx - start.x);
    const endAngle = Math.atan2(end.y - cy, end.x - cx);

    return {
      path: `M ${start.x} ${start.y} Q ${cx} ${cy} ${end.x} ${end.y}`,
      start,
      end,
      startAngle,
      endAngle
    };
  }

  const cp1x = sx;
  const cp1y = sy + (ty - sy) * 0.5;
  const cp2x = tx;
  const cp2y = ty - (ty - sy) * 0.5;

  const start = getInterframePoint(source, cp1x, cp1y);
  const end = getInterframePoint(target, cp2x, cp2y);

  const startAngle = Math.atan2(cp1y - start.y, cp1x - start.x);
  const endAngle = Math.atan2(end.y - cp2y, end.x - cp2x);

  return {
    path: `M ${start.x} ${start.y} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${end.x} ${end.y}`,
    start,
    end,
    startAngle,
    endAngle
  };
};
