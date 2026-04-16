import { toPng } from 'html-to-image';
import { Node, Edge, Frame, TextAnnotation, Section, Page, getNodeDimensions } from '../types';

export const exportProjectAsJSON = (fileName: string, pages: Page[]) => {
  const data = JSON.stringify({ fileName, pages }, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileName}_project.json`;
  a.click();
  URL.revokeObjectURL(url);
};

export const exportActivePageAsJSON = (fileName: string, activePage: Page) => {
  const data = JSON.stringify({ fileName, pages: [activePage] }, null, 2);
  const blob = new Blob([data], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${activePage.name}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

export const exportAsXML = (fileName: string, activePage: Page) => {
  let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<mindmap>\n  <metadata>\n    <title>${fileName}</title>\n    <page>${activePage.name}</page>\n  </metadata>\n  <nodes>\n`;

  activePage.nodes.forEach(node => {
    xml += `    <node id="${node.id}" label="${node.label.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}" parentId="${node.parentId || ''}" color="${node.color}" />\n`;
  });

  xml += '  </nodes>\n  <edges>\n';
  activePage.edges.forEach(edge => {
    xml += `    <edge source="${edge.sourceId}" target="${edge.targetId}" type="${edge.type}" color="${edge.color}" />\n`;
  });

  xml += '  </edges>\n</mindmap>';

  const blob = new Blob([xml], { type: 'application/xml' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${activePage.name}.xml`;
  a.click();
  URL.revokeObjectURL(url);
};

export const exportAsSVG = (
  svgElement: SVGSVGElement | null,
  fileName: string,
  nodes: Node[],
  frames: Frame[],
  texts: TextAnnotation[],
  sections: Section[]
) => {
  if (!svgElement) return;

  // Calculate bounding box of all content
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  nodes.forEach(node => {
    if (node.x !== undefined && node.y !== undefined) {
      const dim = getNodeDimensions(node.points, node.label);
      minX = Math.min(minX, node.x - dim.width / 2);
      minY = Math.min(minY, node.y - dim.height / 2);
      maxX = Math.max(maxX, node.x + dim.width / 2);
      maxY = Math.max(maxY, node.y + dim.height / 2);
    }
  });

  frames.forEach(frame => {
    minX = Math.min(minX, frame.x);
    minY = Math.min(minY, frame.y);
    maxX = Math.max(maxX, frame.x + frame.width);
    maxY = Math.max(maxY, frame.y + frame.height);
  });

  texts.forEach(text => {
    const textWidth = Math.max(100, text.text.length * (text.fontSize * 0.6));
    const textHeight = text.fontSize * 1.5;
    minX = Math.min(minX, text.x - textWidth / 2);
    minY = Math.min(minY, text.y - textHeight / 2);
    maxX = Math.max(maxX, text.x + textWidth / 2);
    maxY = Math.max(maxY, text.y + textHeight / 2);
  });

  let currentYOffset = 0;
  sections.forEach(section => {
    const sectionY = currentYOffset;
    const sectionHeight = section.height;
    const sectionWidth = section.width || 2500;
    const sectionX = section.x || -sectionWidth / 2;
    
    minX = Math.min(minX, sectionX);
    minY = Math.min(minY, sectionY);
    maxX = Math.max(maxX, sectionX + sectionWidth);
    maxY = Math.max(maxY, sectionY + sectionHeight);
    
    currentYOffset += sectionHeight;
  });

  if (minX === Infinity) {
    minX = 0; minY = 0; maxX = 800; maxY = 600;
  }

  const padding = 60;
  minX -= padding;
  minY -= padding;
  maxX += padding;
  maxY += padding;

  const width = maxX - minX;
  const height = maxY - minY;

  const clonedSvg = svgElement.cloneNode(true) as SVGSVGElement;
  clonedSvg.removeAttribute('style');
  clonedSvg.setAttribute('width', width.toString());
  clonedSvg.setAttribute('height', height.toString());
  clonedSvg.setAttribute('viewBox', `${minX} ${minY} ${width} ${height}`);
  clonedSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

  const contentG = clonedSvg.querySelector('g');
  if (contentG) {
    contentG.removeAttribute('transform');
  }

  clonedSvg.querySelectorAll('foreignObject').forEach(fo => {
    const firstChild = fo.firstElementChild;
    if (firstChild) {
      firstChild.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    }
  });

  const svgData = new XMLSerializer().serializeToString(clonedSvg);
  const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileName}.svg`;
  a.click();
  URL.revokeObjectURL(url);
};

export const exportAsPNG = async (
  svgElement: SVGSVGElement | null,
  fileName: string,
  nodes: Node[],
  frames: Frame[],
  texts: TextAnnotation[]
) => {
  if (!svgElement) return;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  nodes.forEach(node => {
    if (node.x !== undefined && node.y !== undefined) {
      const dim = getNodeDimensions(node.points, node.label);
      minX = Math.min(minX, node.x - dim.width / 2);
      minY = Math.min(minY, node.y - dim.height / 2);
      maxX = Math.max(maxX, node.x + dim.width / 2);
      maxY = Math.max(maxY, node.y + dim.height / 2);
    }
  });

  frames.forEach(frame => {
    minX = Math.min(minX, frame.x);
    minY = Math.min(minY, frame.y);
    maxX = Math.max(maxX, frame.x + frame.width);
    maxY = Math.max(maxY, frame.y + frame.height);
  });

  texts.forEach(text => {
    const textWidth = Math.max(100, text.text.length * (text.fontSize * 0.6));
    const textHeight = text.fontSize * 1.5;
    minX = Math.min(minX, text.x - textWidth / 2);
    minY = Math.min(minY, text.y - textHeight / 2);
    maxX = Math.max(maxX, text.x + textWidth / 2);
    maxY = Math.max(maxY, text.y + textHeight / 2);
  });

  if (minX === Infinity) {
    minX = 0; minY = 0; maxX = 800; maxY = 600;
  }

  const padding = 40;
  minX -= padding; minY -= padding; maxX += padding; maxY += padding;

  const width = maxX - minX;
  const height = maxY - minY;
  const scale = 2;

  const container = document.createElement('div');
  Object.assign(container.style, {
    position: 'absolute', top: '0', left: '0',
    width: `${width * scale}px`, height: `${height * scale}px`,
    zIndex: '-9999', pointerEvents: 'none', backgroundColor: '#F8FAFC'
  });
  document.body.appendChild(container);

  try {
    const clonedSvg = svgElement.cloneNode(true) as SVGSVGElement;
    const innerG = clonedSvg.querySelector('g');
    if (innerG) innerG.removeAttribute('transform');

    clonedSvg.setAttribute('viewBox', `${minX} ${minY} ${width} ${height}`);
    clonedSvg.setAttribute('width', `${width * scale}px`);
    clonedSvg.setAttribute('height', `${height * scale}px`);
    clonedSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

    clonedSvg.querySelectorAll('foreignObject').forEach(fo => {
      fo.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    });

    container.appendChild(clonedSvg);

    const dataUrl = await toPng(container, {
      pixelRatio: 1,
      backgroundColor: '#F8FAFC',
    });

    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `${fileName}.png`;
    a.click();
  } catch (err) {
    console.error('Failed to export canvas', err);
  } finally {
    document.body.removeChild(container);
  }
};

export const exportAsMarkdown = (fileName: string, nodes: Node[]) => {
  let md = `# ${fileName}\n\n`;

  const processNode = (nodeId: string, level: number) => {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    const indent = '  '.repeat(level);
    md += `${indent}- ${node.label}\n`;

    if (node.description) {
      node.description.forEach(block => {
        if (block.type === 'paragraph') {
          md += `${indent}  ${block.content}\n`;
        } else if (block.type.startsWith('heading')) {
          md += `${indent}  **${block.content}**\n`;
        } else if (block.type === 'bullet_list') {
          md += `${indent}  * ${block.content}\n`;
        }
      });
    }

    const children = nodes.filter(n => n.parentId === nodeId);
    children.forEach(child => processNode(child.id, level + 1));
  };

  const rootNodes = nodes.filter(n => n.parentId === null);
  rootNodes.forEach(root => processNode(root.id, 0));

  const blob = new Blob([md], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${fileName}.md`;
  a.click();
};

export const handleExportFrame = async (svgElement: SVGSVGElement | null, frame: Frame, mode: 'copy' | 'download') => {
  if (!svgElement) return;

  const scale = 3;
  const width = frame.width * scale;
  const height = frame.height * scale;

  const container = document.createElement('div');
  Object.assign(container.style, {
    position: 'absolute', top: '0', left: '0',
    width: `${width}px`, height: `${height}px`,
    zIndex: '-9999', pointerEvents: 'none', backgroundColor: '#F8FAFC'
  });
  document.body.appendChild(container);

  try {
    const clonedSvg = svgElement.cloneNode(true) as SVGSVGElement;
    const innerG = clonedSvg.querySelector('g');
    if (innerG) innerG.removeAttribute('transform');

    clonedSvg.setAttribute('viewBox', `${frame.x} ${frame.y} ${frame.width} ${frame.height}`);
    clonedSvg.setAttribute('width', `${width}px`);
    clonedSvg.setAttribute('height', `${height}px`);
    clonedSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');

    clonedSvg.querySelectorAll('foreignObject').forEach(fo => {
      fo.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    });

    container.appendChild(clonedSvg);

    const dataUrl = await toPng(container, {
      pixelRatio: 1,
      backgroundColor: '#F8FAFC',
    });

    if (mode === 'download') {
      const link = document.createElement('a');
      link.download = `${frame.label || 'frame'}.png`;
      link.href = dataUrl;
      link.click();
    } else if (mode === 'copy') {
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob })
      ]);
    }
  } catch (err) {
    console.error('Failed to export frame', err);
  } finally {
    document.body.removeChild(container);
  }
};
