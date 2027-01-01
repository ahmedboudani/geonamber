import type { GeoObject, ProjectFile, Viewport2D } from '../types/math';
import { buildScope, fmt } from './geometryEngine';
import { compileExpression } from './mathParser';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportProjectJson(objects: GeoObject[], viewport: Viewport2D, name = 'geonombre-project') {
  const payload: ProjectFile = {
    version: '1.0.0',
    app: 'GeoNombre',
    name,
    savedAt: new Date().toISOString(),
    viewport,
    objects,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  downloadBlob(blob, `${name}.json`);
}

export function importProjectJson(file: File): Promise<ProjectFile> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ProjectFile;
        if (!parsed || !Array.isArray(parsed.objects)) {
          reject(new Error('Invalid project file'));
          return;
        }
        resolve(parsed);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}

export function exportCanvasPng(canvas: HTMLCanvasElement | null, filename = 'geonombre-scene.png') {
  if (!canvas) return false;
  canvas.toBlob((blob) => {
    if (blob) downloadBlob(blob, filename);
  }, 'image/png');
  return true;
}

function escapeXml(str: string): string {
  return str.replace(/[<>&'"]/g, (ch) => {
    switch (ch) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case "'": return '&apos;';
      case '"': return '&quot;';
      default: return ch;
    }
  });
}

export function exportSceneSvg(
  objects: GeoObject[],
  viewport: Viewport2D,
  width: number,
  height: number,
  showGrid: boolean,
  showAxes: boolean,
  dark: boolean,
  filename = 'geonombre-scene.svg'
) {
  const toSX = (wx: number) => viewport.offsetX + wx * viewport.scale;
  const toSY = (wy: number) => viewport.offsetY - wy * viewport.scale;
  const toWX = (sx: number) => (sx - viewport.offsetX) / viewport.scale;
  const toWY = (sy: number) => (viewport.offsetY - sy) / viewport.scale;

  const bg = dark ? '#0f172a' : '#ffffff';
  const gridCol = dark ? '#1e293b' : '#e2e8f0';
  const axisCol = dark ? '#94a3b8' : '#334155';
  const textCol = dark ? '#e2e8f0' : '#0f172a';

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`,
    `<rect width="${width}" height="${height}" fill="${bg}"/>`,
  ];

  const rawStep = 80 / viewport.scale;
  const pow10 = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const norm = rawStep / pow10;
  const step = (norm < 2 ? 1 : norm < 5 ? 2 : 5) * pow10;

  if (showGrid) {
    const xStart = Math.floor(toWX(0) / step) * step;
    const xEnd = Math.ceil(toWX(width) / step) * step;
    const yStart = Math.floor(toWY(height) / step) * step;
    const yEnd = Math.ceil(toWY(0) / step) * step;
    for (let x = xStart; x <= xEnd; x += step) {
      const sx = toSX(x);
      parts.push(`<line x1="${sx}" y1="0" x2="${sx}" y2="${height}" stroke="${gridCol}" stroke-width="1"/>`);
    }
    for (let y = yStart; y <= yEnd; y += step) {
      const sy = toSY(y);
      parts.push(`<line x1="0" y1="${sy}" x2="${width}" y2="${sy}" stroke="${gridCol}" stroke-width="1"/>`);
    }
  }

  if (showAxes) {
    const ox = toSX(0);
    const oy = toSY(0);
    parts.push(`<line x1="0" y1="${oy}" x2="${width}" y2="${oy}" stroke="${axisCol}" stroke-width="1.5"/>`);
    parts.push(`<line x1="${ox}" y1="0" x2="${ox}" y2="${height}" stroke="${axisCol}" stroke-width="1.5"/>`);
  }

  const byId = new Map(objects.map((o) => [o.id, o]));
  const scope = buildScope(objects);

  const dashAttr = (style: string) =>
    style === 'dashed' ? ' stroke-dasharray="7 5"' : style === 'dotted' ? ' stroke-dasharray="2 4"' : '';

  // Polygons
  for (const obj of objects) {
    if (!obj.visible || obj.type !== 'polygon' || !obj.defined) continue;
    const pts = obj.vertices
      .map((id) => byId.get(id))
      .filter((o): o is Extract<GeoObject, { type: 'point' }> => Boolean(o && o.type === 'point'))
      .map((p) => `${toSX(p.x)},${toSY(p.y)}`)
      .join(' ');
    parts.push(
      `<polygon points="${pts}" fill="${obj.color}" fill-opacity="${obj.opacity}" stroke="${obj.color}" stroke-width="${obj.strokeWidth}"${dashAttr(obj.strokeStyle)}/>`
    );
  }

  // Circles
  for (const obj of objects) {
    if (!obj.visible || obj.type !== 'circle' || !obj.defined) continue;
    parts.push(
      `<circle cx="${toSX(obj.cx)}" cy="${toSY(obj.cy)}" r="${obj.r * viewport.scale}" fill="${obj.color}" fill-opacity="${obj.opacity}" stroke="${obj.color}" stroke-width="${obj.strokeWidth}"${dashAttr(obj.strokeStyle)}/>`
    );
  }

  // Functions
  const xMin = toWX(0);
  const xMax = toWX(width);
  for (const obj of objects) {
    if (!obj.visible || obj.type !== 'function' || obj.error) continue;
    const { compiled } = compileExpression(obj.expression);
    if (!compiled) continue;
    let d = '';
    let drawing = false;
    const samples = Math.min(600, Math.max(200, Math.floor(width)));
    const dx = (xMax - xMin) / samples;
    let prevY = NaN;
    for (let i = 0; i <= samples; i++) {
      const wx = xMin + i * dx;
      const wy = compiled.evaluate({ ...scope, x: wx });
      if (!Number.isFinite(wy) || Math.abs(wy) > 1e5 || (drawing && Math.abs(wy - prevY) * viewport.scale > height * 1.5)) {
        drawing = false;
        prevY = wy;
        continue;
      }
      const sx = toSX(wx);
      const sy = toSY(wy);
      d += drawing ? ` L ${sx.toFixed(2)} ${sy.toFixed(2)}` : ` M ${sx.toFixed(2)} ${sy.toFixed(2)}`;
      drawing = true;
      prevY = wy;
    }
    if (d) {
      parts.push(`<path d="${d.trim()}" fill="none" stroke="${obj.color}" stroke-width="${obj.strokeWidth}" stroke-linecap="round"${dashAttr(obj.strokeStyle)}/>`);
    }
  }

  // Lines / Segments / Rays / Vectors
  for (const obj of objects) {
    if (!obj.visible || (obj.type !== 'line' && obj.type !== 'segment' && obj.type !== 'ray' && obj.type !== 'vector') || !obj.defined) continue;
    let sx1 = toSX(obj.x1);
    let sy1 = toSY(obj.y1);
    let sx2 = toSX(obj.x2);
    let sy2 = toSY(obj.y2);
    const dx = sx2 - sx1;
    const dy = sy2 - sy1;
    const len = Math.hypot(dx, dy);
    if (len > 1e-6) {
      if (obj.type === 'line') {
        const ext = Math.max(width, height) * 2;
        sx1 -= (dx / len) * ext;
        sy1 -= (dy / len) * ext;
        sx2 += (dx / len) * ext;
        sy2 += (dy / len) * ext;
      } else if (obj.type === 'ray') {
        const ext = Math.max(width, height) * 2;
        sx2 += (dx / len) * ext;
        sy2 += (dy / len) * ext;
      }
    }
    parts.push(`<line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="${obj.color}" stroke-width="${obj.strokeWidth}"${dashAttr(obj.strokeStyle)}/>`);
  }

  // Points & Labels
  for (const obj of objects) {
    if (!obj.visible || obj.type !== 'point') continue;
    const sx = toSX(obj.x);
    const sy = toSY(obj.y);
    parts.push(`<circle cx="${sx}" cy="${sy}" r="${obj.size}" fill="${obj.color}" stroke="${bg}" stroke-width="1.5"/>`);
    if (obj.showLabel) {
      const label = obj.showValue ? `${obj.name} (${fmt(obj.x)}, ${fmt(obj.y)})` : obj.name;
      parts.push(`<text x="${sx + 9}" y="${sy - 8}" font-family="Inter, sans-serif" font-size="13" font-weight="600" fill="${textCol}">${escapeXml(label)}</text>`);
    }
  }

  parts.push('</svg>');
  const blob = new Blob([parts.join('\n')], { type: 'image/svg+xml;charset=utf-8' });
  downloadBlob(blob, filename);
  return true;
}
