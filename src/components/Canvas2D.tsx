import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  buildScope,
  computeIntersections,
  dist,
  distPointToLine,
  distPointToRay,
  distPointToSegment,
  fmt,
  pointInPolygon,
  polygonCentroid,
  rotatePoint,
  tangentPointsFromPoint,
  type Vec2,
} from '../core/geometryEngine';
import {
  createAngle,
  createArc,
  createCircle,
  createLine,
  createMeasurement,
  createPoint,
  createPolygon,
} from '../core/factory';
import { compileExpression, findExtrema, numericalDerivative } from '../core/mathParser';
import type {
  CircleObject,
  GeoObject,
  Language,
  LineObject,
  PointObject,
  PolygonObject,
  StrokeStyle,
  Theme,
  ToolId,
  Viewport2D,
} from '../types/math';
import { TRANSLATIONS } from '../i18n/translations';

interface Canvas2DProps {
  objects: GeoObject[];
  selectedId: string | null;
  hoveredId: string | null;
  activeTool: ToolId;
  viewport: Viewport2D;
  showGrid: boolean;
  showAxes: boolean;
  snapToGrid: boolean;
  theme: Theme;
  language: Language;
  onViewportChange: (vp: Viewport2D) => void;
  onSelect: (id: string | null) => void;
  onHover: (id: string | null) => void;
  onCommitObjects: (next: GeoObject[], pushHistory?: boolean) => void;
  onCursorWorld: (pt: Vec2) => void;
  onToolStepChange: (hint: string | null) => void;
  onToast: (msg: string, kind?: 'info' | 'error' | 'success') => void;
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
  onRequestSlider?: () => void;
}

function getGridStep(scale: number): number {
  const raw = 76 / scale;
  const pow10 = Math.pow(10, Math.floor(Math.log10(raw)));
  const norm = raw / pow10;
  if (norm < 1.5) return pow10;
  if (norm < 3.5) return 2 * pow10;
  if (norm < 7.5) return 5 * pow10;
  return 10 * pow10;
}

function setDash(ctx: CanvasRenderingContext2D, style: StrokeStyle) {
  if (style === 'dashed') ctx.setLineDash([7, 5]);
  else if (style === 'dotted') ctx.setLineDash([2.5, 4.5]);
  else ctx.setLineDash([]);
}

function drawArrowhead(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, size = 10) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - size * Math.cos(angle - Math.PI / 6), y2 - size * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(x2 - size * Math.cos(angle + Math.PI / 6), y2 - size * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
}

function drawLabelHalo(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  bgColor: string,
  font = '600 12.5px "Inter", "IBM Plex Sans Arabic", sans-serif'
) {
  ctx.save();
  ctx.font = font;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = bgColor;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function isLineLike(o: GeoObject): o is LineObject {
  return o.type === 'segment' || o.type === 'line' || o.type === 'ray' || o.type === 'vector';
}

export const Canvas2D: React.FC<Canvas2DProps> = ({
  objects,
  selectedId,
  hoveredId,
  activeTool,
  viewport,
  showGrid,
  showAxes,
  snapToGrid,
  theme,
  language,
  onViewportChange,
  onSelect,
  onHover,
  onCommitObjects,
  onCursorWorld,
  onToolStepChange,
  onToast,
  onCanvasReady,
  onRequestSlider,
}) => {
  const t = TRANSLATIONS[language];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });

  // Multi-step tool pending selections (object IDs)
  const [pendingIds, setPendingIds] = useState<string[]>([]);
  const [cursorWorld, setCursorWorld] = useState<Vec2>({ x: 0, y: 0 });
  const dragRef = useRef<
    | null
    | { mode: 'pan'; startSX: number; startSY: number; origOX: number; origOY: number }
    | { mode: 'point'; id: string; moved: boolean }
    | { mode: 'tangent'; funcId: string; moved: boolean }
  >(null);

  // Reset pending selections when tool changes
  useEffect(() => {
    setPendingIds([]);
    onToolStepChange(null);
  }, [activeTool, onToolStepChange]);

  // Expose canvas for PNG export
  useEffect(() => {
    onCanvasReady?.(canvasRef.current);
    return () => onCanvasReady?.(null);
  }, [onCanvasReady]);

  // Observe container resize
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(100, Math.floor(entry.contentRect.width));
        const h = Math.max(100, Math.floor(entry.contentRect.height));
        setSize((prev) => {
          if (prev.w === w && prev.h === h) return prev;
          // Keep origin roughly centered if this is the initial resize
          if (prev.w === 800 && prev.h === 600 && viewport.offsetX === 400 && viewport.offsetY === 300) {
            onViewportChange({ ...viewport, offsetX: w / 2, offsetY: h / 2 });
          }
          return { w, h };
        });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [onViewportChange, viewport]);

  const toSX = useCallback((wx: number) => viewport.offsetX + wx * viewport.scale, [viewport]);
  const toSY = useCallback((wy: number) => viewport.offsetY - wy * viewport.scale, [viewport]);
  const toWX = useCallback((sx: number) => (sx - viewport.offsetX) / viewport.scale, [viewport]);
  const toWY = useCallback((sy: number) => (viewport.offsetY - sy) / viewport.scale, [viewport]);

  const snapWorld = useCallback(
    (raw: Vec2): Vec2 => {
      if (!snapToGrid) return raw;
      const step = getGridStep(viewport.scale) / 2;
      return {
        x: Math.round(raw.x / step) * step,
        y: Math.round(raw.y / step) * step,
      };
    },
    [snapToGrid, viewport.scale]
  );

  // Hit-testing helper in screen pixels
  const hitTest = useCallback(
    (sx: number, sy: number, filter?: 'point' | 'line' | 'circle' | 'shape' | 'any') => {
      const worldPt = { x: toWX(sx), y: toWY(sy) };
      const px = (dWorld: number) => dWorld * viewport.scale;

      // 1. Points (highest priority)
      if (!filter || filter === 'point' || filter === 'any') {
        let best: PointObject | null = null;
        let bestD = 14;
        for (const o of objects) {
          if (!o.visible || o.type !== 'point') continue;
          const d = Math.hypot(toSX(o.x) - sx, toSY(o.y) - sy);
          if (d < bestD) {
            bestD = d;
            best = o;
          }
        }
        if (best) return best;
        if (filter === 'point') return null;
      }

      // 2. Lines / Segments / Rays / Vectors
      if (!filter || filter === 'line' || filter === 'shape' || filter === 'any') {
        let best: LineObject | null = null;
        let bestD = 9;
        for (const o of objects) {
          if (!o.visible || !isLineLike(o) || !o.defined) continue;
          const a = { x: o.x1, y: o.y1 };
          const b = { x: o.x2, y: o.y2 };
          const dw =
            o.type === 'line'
              ? distPointToLine(worldPt, a, b)
              : o.type === 'ray'
                ? distPointToRay(worldPt, a, b)
                : distPointToSegment(worldPt, a, b);
          const ds = px(dw);
          if (ds < bestD) {
            bestD = ds;
            best = o;
          }
        }
        if (best) return best;
        if (filter === 'line') return null;
      }

      // 3. Circles
      if (!filter || filter === 'circle' || filter === 'shape' || filter === 'any') {
        let best: CircleObject | null = null;
        let bestD = 9;
        for (const o of objects) {
          if (!o.visible || o.type !== 'circle' || !o.defined) continue;
          const ds = Math.abs(px(dist(worldPt, { x: o.cx, y: o.cy }) - o.r));
          if (ds < bestD) {
            bestD = ds;
            best = o;
          }
        }
        if (best) return best;
        if (filter === 'circle') return null;
      }

      if (filter === 'shape') return null;

      // 4. Functions (curve hit)
      const scope = buildScope(objects);
      for (const o of objects) {
        if (!o.visible || o.type !== 'function' || o.error) continue;
        const { compiled } = compileExpression(o.expression);
        if (!compiled) continue;
        const yVal = compiled.evaluate({ ...scope, x: worldPt.x });
        if (Number.isFinite(yVal) && Math.abs(toSY(yVal) - sy) < 9) {
          return o;
        }
      }

      // 5. Polygons (inside hit)
      const byId = new Map(objects.map((o) => [o.id, o]));
      for (const o of objects) {
        if (!o.visible || o.type !== 'polygon' || !o.defined) continue;
        const pts = o.vertices
          .map((id) => byId.get(id))
          .filter((p): p is PointObject => Boolean(p && p.type === 'point'));
        if (pts.length >= 3 && pointInPolygon(worldPt, pts)) {
          return o;
        }
      }

      // 6. Angles / measurements
      for (const o of objects) {
        if (!o.visible) continue;
        if (o.type === 'measurement') {
          if (Math.hypot(toSX(o.x) - sx, toSY(o.y) - sy) < 22) return o;
        } else if (o.type === 'angle' && o.defined) {
          if (Math.hypot(toSX(o.vx) - sx, toSY(o.vy) - sy) < 36) return o;
        }
      }

      return null;
    },
    [objects, toSX, toSY, toWX, toWY, viewport.scale]
  );

  /** Helper: get existing point at cursor, or create a new free point there */
  const getOrCreatePoint = useCallback(
    (sx: number, sy: number, baseList: GeoObject[]): { point: PointObject; list: GeoObject[]; created: boolean } => {
      const hit = hitTest(sx, sy, 'point');
      if (hit && hit.type === 'point') {
        return { point: hit, list: baseList, created: false };
      }
      const w = snapWorld({ x: toWX(sx), y: toWY(sy) });
      const pt = createPoint(baseList, w.x, w.y);
      return { point: pt, list: [...baseList, pt], created: true };
    },
    [hitTest, snapWorld, toWX, toWY]
  );

  // Render scene to HiDPI canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(size.w * dpr);
    canvas.height = Math.floor(size.h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = theme === 'dark';
    const bg = isDark ? '#0f172a' : '#ffffff';
    const gridMajor = isDark ? '#1e293b' : '#e2e8f0';
    const gridMinor = isDark ? '#162033' : '#f1f5f9';
    const axisColor = isDark ? '#94a3b8' : '#334155';
    const tickText = isDark ? '#94a3b8' : '#64748b';
    const labelColor = isDark ? '#f1f5f9' : '#0f172a';
    const accentGlow = isDark ? 'rgba(96, 165, 250, 0.35)' : 'rgba(37, 99, 235, 0.25)';

    // Clear background
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size.w, size.h);

    const step = getGridStep(viewport.scale);
    const minorStep = step / 4;
    const xMinW = toWX(0);
    const xMaxW = toWX(size.w);
    const yMinW = toWY(size.h);
    const yMaxW = toWY(0);

    // 1. Grid
    if (showGrid) {
      ctx.lineWidth = 1;
      // Minor
      ctx.strokeStyle = gridMinor;
      ctx.beginPath();
      for (let x = Math.floor(xMinW / minorStep) * minorStep; x <= xMaxW; x += minorStep) {
        const sx = Math.round(toSX(x)) + 0.5;
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, size.h);
      }
      for (let y = Math.floor(yMinW / minorStep) * minorStep; y <= yMaxW; y += minorStep) {
        const sy = Math.round(toSY(y)) + 0.5;
        ctx.moveTo(0, sy);
        ctx.lineTo(size.w, sy);
      }
      ctx.stroke();

      // Major
      ctx.strokeStyle = gridMajor;
      ctx.beginPath();
      for (let x = Math.floor(xMinW / step) * step; x <= xMaxW; x += step) {
        const sx = Math.round(toSX(x)) + 0.5;
        ctx.moveTo(sx, 0);
        ctx.lineTo(sx, size.h);
      }
      for (let y = Math.floor(yMinW / step) * step; y <= yMaxW; y += step) {
        const sy = Math.round(toSY(y)) + 0.5;
        ctx.moveTo(0, sy);
        ctx.lineTo(size.w, sy);
      }
      ctx.stroke();
    }

    // 2. Axes & Ticks
    if (showAxes) {
      const ox = toSX(0);
      const oy = toSY(0);
      ctx.strokeStyle = axisColor;
      ctx.fillStyle = axisColor;
      ctx.lineWidth = 1.5;

      // X axis
      if (oy >= -20 && oy <= size.h + 20) {
        ctx.beginPath();
        ctx.moveTo(0, oy);
        ctx.lineTo(size.w - 4, oy);
        ctx.stroke();
        drawArrowhead(ctx, size.w - 20, oy, size.w - 2, oy, 8);
      }
      // Y axis
      if (ox >= -20 && ox <= size.w + 20) {
        ctx.beginPath();
        ctx.moveTo(ox, size.h);
        ctx.lineTo(ox, 4);
        ctx.stroke();
        drawArrowhead(ctx, ox, 20, ox, 2, 8);
      }

      // Tick numbers
      ctx.font = '500 11px "JetBrains Mono", monospace';
      ctx.fillStyle = tickText;
      const axisYClamped = Math.max(14, Math.min(size.h - 18, oy));
      const axisXClamped = Math.max(6, Math.min(size.w - 34, ox));

      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      for (let x = Math.floor(xMinW / step) * step; x <= xMaxW; x += step) {
        if (Math.abs(x) < step * 0.01) continue;
        const sx = toSX(x);
        if (sx < 14 || sx > size.w - 14) continue;
        ctx.fillText(fmt(x, step < 1 ? 2 : 0), sx, axisYClamped + 5);
      }

      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let y = Math.floor(yMinW / step) * step; y <= yMaxW; y += step) {
        if (Math.abs(y) < step * 0.01) continue;
        const sy = toSY(y);
        if (sy < 14 || sy > size.h - 14) continue;
        ctx.fillText(fmt(y, step < 1 ? 2 : 0), axisXClamped - 6, sy);
      }

      // Axis labels x / y
      drawLabelHalo(ctx, 'x', size.w - 16, axisYClamped - 14, axisColor, bg, 'italic 600 13px "JetBrains Mono", serif');
      drawLabelHalo(ctx, 'y', axisXClamped + 14, 14, axisColor, bg, 'italic 600 13px "JetBrains Mono", serif');
    }

    const byId = new Map(objects.map((o) => [o.id, o]));
    const scope = buildScope(objects);

    // 3. Definite Integral shading under functions (behind geometry & curves)
    for (const obj of objects) {
      if (!obj.visible || obj.type !== 'function' || !obj.showIntegral || obj.error) continue;
      const { compiled } = compileExpression(obj.expression);
      if (!compiled) continue;
      const lo = Math.min(obj.integralFrom, obj.integralTo);
      const hi = Math.max(obj.integralFrom, obj.integralTo);
      if (hi - lo < 1e-6) continue;
      const steps = 160;
      const dx = (hi - lo) / steps;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(toSX(lo), toSY(0));
      for (let i = 0; i <= steps; i++) {
        const x = lo + i * dx;
        const y = compiled.evaluate({ ...scope, x });
        if (Number.isFinite(y)) ctx.lineTo(toSX(x), toSY(y));
      }
      ctx.lineTo(toSX(hi), toSY(0));
      ctx.closePath();
      ctx.fillStyle = obj.color;
      ctx.globalAlpha = 0.18;
      ctx.fill();
      ctx.globalAlpha = 0.65;
      ctx.strokeStyle = obj.color;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(toSX(lo), toSY(0));
      ctx.lineTo(toSX(lo), toSY(compiled.evaluate({ ...scope, x: lo }) || 0));
      ctx.moveTo(toSX(hi), toSY(0));
      ctx.lineTo(toSX(hi), toSY(compiled.evaluate({ ...scope, x: hi }) || 0));
      ctx.stroke();
      ctx.restore();

      if (obj.integralValue !== null && obj.integralValue !== undefined) {
        const midX = (lo + hi) / 2;
        const midY = compiled.evaluate({ ...scope, x: midX });
        if (Number.isFinite(midY)) {
          drawLabelHalo(
            ctx,
            `∫ = ${fmt(obj.integralValue, 3)}`,
            toSX(midX) - 24,
            toSY(midY * 0.45),
            obj.color,
            bg,
            '600 11.5px "JetBrains Mono", monospace'
          );
        }
      }
    }

    // 4. Polygons
    for (const obj of objects) {
      if (!obj.visible || obj.type !== 'polygon' || !obj.defined) continue;
      const pts = obj.vertices
        .map((id) => byId.get(id))
        .filter((p): p is PointObject => Boolean(p && p.type === 'point'));
      if (pts.length < 3) continue;
      const active = obj.id === selectedId || obj.id === hoveredId;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(toSX(pts[0].x), toSY(pts[0].y));
      for (let i = 1; i < pts.length; i++) ctx.lineTo(toSX(pts[i].x), toSY(pts[i].y));
      ctx.closePath();
      ctx.fillStyle = obj.color;
      ctx.globalAlpha = active ? Math.min(0.4, obj.opacity + 0.08) : obj.opacity;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = obj.color;
      ctx.lineWidth = active ? obj.strokeWidth + 1.2 : obj.strokeWidth;
      setDash(ctx, obj.strokeStyle);
      ctx.stroke();
      ctx.restore();

      if (obj.showLabel || obj.showValue) {
        const c = polygonCentroid(pts);
        const text = obj.showValue ? `${obj.name}: ${fmt(obj.area ?? 0)}` : obj.name;
        drawLabelHalo(ctx, text, toSX(c.x) - 18, toSY(c.y), obj.color, bg, '600 11.5px "JetBrains Mono", monospace');
      }
    }

    // 5. Circles & Arcs
    for (const obj of objects) {
      if (!obj.visible) continue;
      if (obj.type === 'circle' && obj.defined) {
        const sx = toSX(obj.cx);
        const sy = toSY(obj.cy);
        const sr = obj.r * viewport.scale;
        const active = obj.id === selectedId || obj.id === hoveredId;
        ctx.save();
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0, sr), 0, Math.PI * 2);
        if (obj.opacity > 0.01) {
          ctx.fillStyle = obj.color;
          ctx.globalAlpha = obj.opacity;
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.strokeStyle = obj.color;
        ctx.lineWidth = active ? obj.strokeWidth + 1.2 : obj.strokeWidth;
        setDash(ctx, obj.strokeStyle);
        ctx.stroke();
        ctx.restore();
        if (obj.showLabel) {
          const text = obj.showValue ? `${obj.name} (r=${fmt(obj.r)})` : obj.name;
          drawLabelHalo(ctx, text, sx + sr * 0.72 + 4, sy - sr * 0.72 - 4, obj.color, bg);
        }
      } else if (obj.type === 'arc' && obj.defined) {
        const sx = toSX(obj.cx);
        const sy = toSY(obj.cy);
        const sr = obj.r * viewport.scale;
        ctx.save();
        ctx.beginPath();
        // Canvas Y axis is inverted relative to world Y
        ctx.arc(sx, sy, sr, -obj.startAngle, -obj.endAngle, true);
        ctx.strokeStyle = obj.color;
        ctx.lineWidth = obj.strokeWidth;
        setDash(ctx, obj.strokeStyle);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 6. Functions, Derivatives, Tangents, Roots & Extrema
    const samples = Math.min(900, Math.max(300, size.w));
    const dxW = (xMaxW - xMinW) / samples;
    for (const obj of objects) {
      if (!obj.visible || obj.type !== 'function' || obj.error) continue;
      const { compiled } = compileExpression(obj.expression);
      if (!compiled) continue;
      const fn = (x: number) => compiled.evaluate({ ...scope, x });
      const active = obj.id === selectedId || obj.id === hoveredId;

      const plotCurve = (
        evalFn: (x: number) => number,
        color: string,
        lineWidth: number,
        style: StrokeStyle,
        alpha = 1
      ) => {
        ctx.save();
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.globalAlpha = alpha;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        setDash(ctx, style);
        let penDown = false;
        let prevY = NaN;
        for (let i = 0; i <= samples; i++) {
          const x = xMinW + i * dxW;
          const y = evalFn(x);
          const valid = Number.isFinite(y) && Math.abs(y) < 1e6;
          if (!valid || (penDown && Math.abs(y - prevY) * viewport.scale > size.h * 1.4)) {
            penDown = false;
            prevY = y;
            continue;
          }
          const sx = toSX(x);
          const sy = toSY(y);
          if (!penDown) {
            ctx.moveTo(sx, sy);
            penDown = true;
          } else {
            ctx.lineTo(sx, sy);
          }
          prevY = y;
        }
        ctx.stroke();
        ctx.restore();
      };

      // Derivative curve f'(x)
      if (obj.showDerivative) {
        plotCurve(
          (x) => numericalDerivative(fn, x, Math.max(1e-4, dxW * 0.1)),
          obj.color,
          1.7,
          'dashed',
          0.65
        );
      }

      // Main curve f(x)
      plotCurve(fn, obj.color, active ? obj.strokeWidth + 1.4 : obj.strokeWidth, obj.strokeStyle, 1);

      // Label near visible center-right of curve
      if (obj.showLabel) {
        const probeX = xMinW + (xMaxW - xMinW) * 0.62;
        const probeY = fn(probeX);
        if (Number.isFinite(probeY) && toSY(probeY) > 24 && toSY(probeY) < size.h - 24) {
          drawLabelHalo(
            ctx,
            `${obj.name}(x)`,
            toSX(probeX) + 6,
            toSY(probeY) - 12,
            obj.color,
            bg,
            'italic 600 12.5px "JetBrains Mono", monospace'
          );
        }
      }

      // Tangent line at draggable x0
      if (obj.showTangent) {
        const x0 = obj.tangentX;
        const y0 = fn(x0);
        const slope = numericalDerivative(fn, x0, 1e-4);
        if (Number.isFinite(y0) && Number.isFinite(slope)) {
          const tdx = 2.8;
          ctx.save();
          ctx.strokeStyle = isDark ? '#fbbf24' : '#d97706';
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 4]);
          ctx.beginPath();
          ctx.moveTo(toSX(x0 - tdx), toSY(y0 - slope * tdx));
          ctx.lineTo(toSX(x0 + tdx), toSY(y0 + slope * tdx));
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = isDark ? '#fbbf24' : '#d97706';
          ctx.beginPath();
          ctx.arc(toSX(x0), toSY(y0), 5.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = bg;
          ctx.lineWidth = 1.8;
          ctx.stroke();
          ctx.restore();
          drawLabelHalo(
            ctx,
            `m = ${fmt(slope, 2)}`,
            toSX(x0) + 10,
            toSY(y0) - 12,
            isDark ? '#fbbf24' : '#b45309',
            bg,
            '600 11.5px "JetBrains Mono", monospace'
          );
        }
      }

      // Roots
      if (obj.showRoots && obj.roots) {
        for (const r of obj.roots) {
          const sx = toSX(r);
          const sy = toSY(0);
          if (sx < -20 || sx > size.w + 20) continue;
          ctx.save();
          ctx.fillStyle = bg;
          ctx.strokeStyle = '#dc2626';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          drawLabelHalo(ctx, fmt(r, 2), sx - 10, sy + 16, '#dc2626', bg, '600 10.5px "JetBrains Mono", monospace');
        }
      }

      // Extrema
      if (obj.showExtrema) {
        const exts = findExtrema(fn, xMinW, xMaxW, 240);
        for (const ex of exts) {
          const sx = toSX(ex.x);
          const sy = toSY(ex.y);
          if (sy < -20 || sy > size.h + 20) continue;
          ctx.save();
          ctx.fillStyle = '#7c3aed';
          ctx.strokeStyle = bg;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(sx, sy, 4.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          drawLabelHalo(
            ctx,
            `(${fmt(ex.x, 1)}, ${fmt(ex.y, 1)})`,
            sx + 8,
            sy + (ex.kind === 'max' ? -12 : 13),
            '#7c3aed',
            bg,
            '600 10.5px "JetBrains Mono", monospace'
          );
        }
      }
    }

    // 7. Lines / Segments / Rays / Vectors
    for (const obj of objects) {
      if (!obj.visible || !isLineLike(obj) || !obj.defined) continue;
      const sx1 = toSX(obj.x1);
      const sy1 = toSY(obj.y1);
      const sx2 = toSX(obj.x2);
      const sy2 = toSY(obj.y2);
      const dx = sx2 - sx1;
      const dy = sy2 - sy1;
      const len = Math.hypot(dx, dy);
      if (len < 0.1) continue;

      let p1x = sx1;
      let p1y = sy1;
      let p2x = sx2;
      let p2y = sy2;
      if (obj.type === 'line') {
        const ext = Math.max(size.w, size.h) * 2.5;
        p1x -= (dx / len) * ext;
        p1y -= (dy / len) * ext;
        p2x += (dx / len) * ext;
        p2y += (dy / len) * ext;
      } else if (obj.type === 'ray') {
        const ext = Math.max(size.w, size.h) * 2.5;
        p2x += (dx / len) * ext;
        p2y += (dy / len) * ext;
      }

      const active = obj.id === selectedId || obj.id === hoveredId;
      ctx.save();
      ctx.strokeStyle = obj.color;
      ctx.fillStyle = obj.color;
      ctx.lineWidth = active ? obj.strokeWidth + 1.4 : obj.strokeWidth;
      ctx.globalAlpha = obj.opacity;
      setDash(ctx, obj.strokeStyle);
      ctx.beginPath();
      ctx.moveTo(p1x, p1y);
      ctx.lineTo(p2x, p2y);
      ctx.stroke();
      ctx.setLineDash([]);
      if (obj.type === 'vector') {
        drawArrowhead(ctx, sx1, sy1, sx2, sy2, 11);
      }
      ctx.restore();

      if (obj.showLabel || (obj.showValue && obj.type === 'segment')) {
        const mx = (sx1 + sx2) / 2;
        const my = (sy1 + sy2) / 2;
        const txt = obj.showValue && obj.type === 'segment' ? `${fmt(obj.length ?? 0)}` : obj.name;
        drawLabelHalo(ctx, txt, mx + 6, my - 10, obj.color, bg, '600 11.5px "JetBrains Mono", monospace');
      }
    }

    // 8. Angles (with automatic 90° right-angle square!)
    for (const obj of objects) {
      if (!obj.visible || obj.type !== 'angle' || !obj.defined) continue;
      const vx = toSX(obj.vx);
      const vy = toSY(obj.vy);
      const rPx = 28;
      const isRight = Math.abs(obj.valueDeg - 90) < 0.8;
      ctx.save();
      if (isRight) {
        const s = 18;
        const p1 = { x: vx + s * Math.cos(-obj.startRad), y: vy + s * Math.sin(-obj.startRad) };
        const p2 = { x: vx + s * Math.cos(-obj.endRad), y: vy + s * Math.sin(-obj.endRad) };
        const corner = { x: p1.x + (p2.x - vx), y: p1.y + (p2.y - vy) };
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(corner.x, corner.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.closePath();
        ctx.fillStyle = obj.color;
        ctx.globalAlpha = obj.opacity;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = obj.color;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.arc(vx, vy, rPx, -obj.startRad, -obj.endRad, true);
        ctx.closePath();
        ctx.fillStyle = obj.color;
        ctx.globalAlpha = obj.opacity;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.strokeStyle = obj.color;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(vx, vy, rPx, -obj.startRad, -obj.endRad, true);
        ctx.stroke();
      }
      ctx.restore();
      if (obj.showLabel || obj.showValue) {
        const midAngle = obj.startRad + ((obj.valueDeg * Math.PI) / 180) * 0.5;
        const lx = vx + (rPx + 14) * Math.cos(-midAngle);
        const ly = vy + (rPx + 14) * Math.sin(-midAngle);
        const txt = obj.showValue ? `${fmt(obj.valueDeg, 1)}°` : obj.name;
        drawLabelHalo(ctx, txt, lx - 10, ly, obj.color, bg, '600 11px "JetBrains Mono", monospace');
      }
    }

    // 9. Measurements & text notes
    for (const obj of objects) {
      if (!obj.visible || obj.type !== 'measurement') continue;
      const sx = toSX(obj.x);
      const sy = toSY(obj.y);
      ctx.save();
      ctx.font = '600 12px "JetBrains Mono", "IBM Plex Sans Arabic", sans-serif';
      const w = ctx.measureText(obj.label).width;
      ctx.fillStyle = isDark ? 'rgba(30, 41, 59, 0.9)' : 'rgba(255, 255, 255, 0.92)';
      ctx.strokeStyle = obj.id === selectedId ? '#2563eb' : isDark ? '#334155' : '#cbd5e1';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(sx - w / 2 - 8, sy - 12, w + 16, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = labelColor;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(obj.label, sx, sy);
      ctx.restore();
    }

    // 10. Rubber-band live preview for active construction
    if (pendingIds.length > 0 && activeTool !== 'move') {
      const pFirst = byId.get(pendingIds[0]);
      if (pFirst && pFirst.type === 'point') {
        const sx1 = toSX(pFirst.x);
        const sy1 = toSY(pFirst.y);
        const sx2 = toSX(cursorWorld.x);
        const sy2 = toSY(cursorWorld.y);
        ctx.save();
        ctx.strokeStyle = '#2563eb';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 4]);
        if (
          activeTool === 'segment' ||
          activeTool === 'line' ||
          activeTool === 'ray' ||
          activeTool === 'vector' ||
          activeTool === 'perpBisector' ||
          activeTool === 'regularPolygon' ||
          activeTool === 'distance'
        ) {
          ctx.beginPath();
          ctx.moveTo(sx1, sy1);
          ctx.lineTo(sx2, sy2);
          ctx.stroke();
        } else if (activeTool === 'circleCenterPoint') {
          const r = Math.hypot(sx2 - sx1, sy2 - sy1);
          ctx.beginPath();
          ctx.arc(sx1, sy1, r, 0, Math.PI * 2);
          ctx.stroke();
        } else if (activeTool === 'polygon') {
          ctx.beginPath();
          ctx.moveTo(sx1, sy1);
          for (let i = 1; i < pendingIds.length; i++) {
            const pv = byId.get(pendingIds[i]);
            if (pv && pv.type === 'point') ctx.lineTo(toSX(pv.x), toSY(pv.y));
          }
          ctx.lineTo(sx2, sy2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // 11. Points (top layer)
    for (const obj of objects) {
      if (!obj.visible || obj.type !== 'point') continue;
      const sx = toSX(obj.x);
      const sy = toSY(obj.y);
      const isPending = pendingIds.includes(obj.id);
      const isSelected = obj.id === selectedId;
      const isHovered = obj.id === hoveredId;

      if (isSelected || isHovered || isPending) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(sx, sy, obj.size + 6, 0, Math.PI * 2);
        ctx.fillStyle = isPending ? 'rgba(5, 150, 105, 0.25)' : accentGlow;
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, sy, obj.size, 0, Math.PI * 2);
      ctx.fillStyle = obj.construction.kind === 'free' ? obj.color : isDark ? '#94a3b8' : '#475569';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = bg;
      ctx.stroke();
      ctx.restore();

      if (obj.showLabel) {
        const text = obj.showValue ? `${obj.name} (${fmt(obj.x)}, ${fmt(obj.y)})` : obj.name;
        drawLabelHalo(ctx, text, sx + obj.size + 5, sy - obj.size - 5, obj.color, bg);
      }
    }
  }, [objects, size, viewport, showGrid, showAxes, theme, selectedId, hoveredId, pendingIds, cursorWorld, activeTool, toSX, toSY, toWX, toWY]);

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { sx: e.clientX - rect.left, sy: e.clientY - rect.top };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button === 2) return;
    const { sx, sy } = getPointerPos(e);
    e.currentTarget.setPointerCapture(e.pointerId);

    // Middle button always pans
    if (e.button === 1) {
      dragRef.current = { mode: 'pan', startSX: sx, startSY: sy, origOX: viewport.offsetX, origOY: viewport.offsetY };
      return;
    }

    // Move / Select mode
    if (activeTool === 'move') {
      // Check tangent handles first
      const scope = buildScope(objects);
      for (const o of objects) {
        if (!o.visible || o.type !== 'function' || !o.showTangent || o.error) continue;
        const { compiled } = compileExpression(o.expression);
        if (!compiled) continue;
        const ty = compiled.evaluate({ ...scope, x: o.tangentX });
        if (Number.isFinite(ty) && Math.hypot(toSX(o.tangentX) - sx, toSY(ty) - sy) < 12) {
          onSelect(o.id);
          dragRef.current = { mode: 'tangent', funcId: o.id, moved: false };
          return;
        }
      }

      const hit = hitTest(sx, sy, 'any');
      if (hit) {
        onSelect(hit.id);
        if (hit.type === 'point' && hit.construction.kind === 'free' && !hit.locked) {
          dragRef.current = { mode: 'point', id: hit.id, moved: false };
          return;
        }
      } else {
        onSelect(null);
      }
      dragRef.current = { mode: 'pan', startSX: sx, startSY: sy, origOX: viewport.offsetX, origOY: viewport.offsetY };
      return;
    }

    // Delete tool
    if (activeTool === 'delete') {
      const hit = hitTest(sx, sy, 'any');
      if (hit) {
        // Cascade delete dependents
        const toRemove = new Set<string>([hit.id]);
        let changed = true;
        while (changed) {
          changed = false;
          for (const o of objects) {
            if (!toRemove.has(o.id) && o.parents.some((pid) => toRemove.has(pid))) {
              toRemove.add(o.id);
              changed = true;
            }
          }
        }
        onCommitObjects(objects.filter((o) => !toRemove.has(o.id)), true);
        if (selectedId && toRemove.has(selectedId)) onSelect(null);
        onToast(t.toasts.deleted, 'info');
      }
      return;
    }

    // Slider tool shortcut
    if (activeTool === 'slider') {
      onRequestSlider?.();
      return;
    }

    // Point tool
    if (activeTool === 'point') {
      const w = snapWorld({ x: toWX(sx), y: toWY(sy) });
      const pt = createPoint(objects, w.x, w.y);
      onCommitObjects([...objects, pt], true);
      onSelect(pt.id);
      return;
    }

    // Text label tool
    if (activeTool === 'text') {
      const text = window.prompt(t.dialogs.textPrompt);
      if (text && text.trim()) {
        const w = snapWorld({ x: toWX(sx), y: toWY(sy) });
        const m = createMeasurement(objects, 'text', [], w.x, w.y, text.trim());
        onCommitObjects([...objects, m], true);
        onSelect(m.id);
      }
      return;
    }

    // Area tool
    if (activeTool === 'area') {
      const hit = hitTest(sx, sy, 'any');
      if (hit && (hit.type === 'polygon' || hit.type === 'circle')) {
        const m = createMeasurement(objects, 'area', [hit.id], 0, 0, '');
        onCommitObjects([...objects, m], true);
        onSelect(m.id);
      }
      return;
    }

    // Two-point tools: segment, line, ray, vector, midpoint, perpBisector, circleCenterPoint, distance, regularPolygon, reflectPoint
    if (
      activeTool === 'segment' ||
      activeTool === 'line' ||
      activeTool === 'ray' ||
      activeTool === 'vector' ||
      activeTool === 'midpoint' ||
      activeTool === 'perpBisector' ||
      activeTool === 'circleCenterPoint' ||
      activeTool === 'distance' ||
      activeTool === 'regularPolygon' ||
      activeTool === 'reflectPoint' ||
      activeTool === 'rotate'
    ) {
      const { point, list } = getOrCreatePoint(sx, sy, objects);
      if (pendingIds.length === 0) {
        onCommitObjects(list, false);
        setPendingIds([point.id]);
        onToolStepChange(`${t.status.stepOf} 2/2`);
        return;
      }
      const firstId = pendingIds[0];
      if (firstId === point.id) return;

      let next = [...list];
      if (activeTool === 'segment' || activeTool === 'line' || activeTool === 'ray' || activeTool === 'vector') {
        const ln = createLine(next, activeTool, { kind: 'twoPoints', a: firstId, b: point.id }, [firstId, point.id]);
        next.push(ln);
      } else if (activeTool === 'midpoint') {
        const mp = createPoint(
          next,
          0,
          0,
          { kind: 'midpoint', a: firstId, b: point.id },
          [firstId, point.id],
          { color: '#475569' }
        );
        next.push(mp);
      } else if (activeTool === 'perpBisector') {
        const ln = createLine(
          next,
          'line',
          { kind: 'perpBisector', a: firstId, b: point.id },
          [firstId, point.id],
          { strokeStyle: 'dashed', strokeWidth: 1.7 }
        );
        next.push(ln);
      } else if (activeTool === 'circleCenterPoint') {
        const cir = createCircle(next, { kind: 'centerPoint', center: firstId, edge: point.id }, [firstId, point.id]);
        next.push(cir);
      } else if (activeTool === 'distance') {
        const m = createMeasurement(next, 'distance', [firstId, point.id], 0, 0, '');
        next.push(m);
      } else if (activeTool === 'reflectPoint') {
        const rp = createPoint(
          next,
          0,
          0,
          { kind: 'reflectPoint', source: firstId, center: point.id },
          [firstId, point.id],
          { color: '#7c3aed' }
        );
        next.push(rp);
      } else if (activeTool === 'rotate') {
        const rawAng = window.prompt(t.dialogs.rotatePrompt, '90');
        const deg = rawAng ? parseFloat(rawAng) : NaN;
        if (!Number.isFinite(deg)) {
          onToast(t.toasts.needRotateAngle, 'error');
          setPendingIds([]);
          onToolStepChange(null);
          return;
        }
        const rp = createPoint(
          next,
          0,
          0,
          { kind: 'rotate', source: firstId, center: point.id, angleDeg: deg },
          [firstId, point.id],
          { color: '#7c3aed' }
        );
        next.push(rp);
      } else if (activeTool === 'regularPolygon') {
        const rawN = window.prompt(t.dialogs.sidesPrompt, '5');
        const n = rawN ? Math.round(parseFloat(rawN)) : 0;
        if (n >= 3 && n <= 12) {
          const pA = next.find((o) => o.id === firstId) as PointObject | undefined;
          const pB = next.find((o) => o.id === point.id) as PointObject | undefined;
          if (pA && pB) {
            const verts: string[] = [pA.id, pB.id];
            let prev = { x: pA.x, y: pA.y };
            let curr = { x: pB.x, y: pB.y };
            const turn = 180 - ((n - 2) * 180) / n;
            for (let i = 2; i < n; i++) {
              const nextPtWorld = rotatePoint(prev, curr, -turn);
              const np = createPoint(next, nextPtWorld.x, nextPtWorld.y);
              next.push(np);
              verts.push(np.id);
              prev = curr;
              curr = nextPtWorld;
            }
            const poly = createPolygon(next, verts, { isRegular: true });
            next.push(poly);
          }
        }
      }
      onCommitObjects(next, true);
      setPendingIds([]);
      onToolStepChange(null);
      return;
    }

    // Circle center + radius
    if (activeTool === 'circleCenterRadius') {
      const { point, list } = getOrCreatePoint(sx, sy, objects);
      const rawR = window.prompt(t.dialogs.radiusPrompt, '2');
      if (rawR && rawR.trim()) {
        const num = parseFloat(rawR);
        const isSlider = Number.isNaN(num);
        const cir = createCircle(
          list,
          isSlider
            ? { kind: 'centerRadius', center: point.id, radius: 1, radiusExpr: rawR.trim() }
            : { kind: 'centerRadius', center: point.id, radius: Math.max(0.1, num) },
          [point.id]
        );
        onCommitObjects([...list, cir], true);
        onSelect(cir.id);
      }
      return;
    }

    // Three-point tools: angle, angleBisector, arc
    if (activeTool === 'angle' || activeTool === 'angleBisector' || activeTool === 'arc') {
      const { point, list } = getOrCreatePoint(sx, sy, objects);
      if (pendingIds.length < 2) {
        onCommitObjects(list, false);
        const nextPending = [...pendingIds, point.id];
        setPendingIds(nextPending);
        onToolStepChange(`${t.status.stepOf} ${nextPending.length + 1}/3`);
        return;
      }
      const [id1, id2] = pendingIds;
      const next = [...list];
      if (activeTool === 'angle') {
        next.push(createAngle(next, id1, id2, point.id));
      } else if (activeTool === 'angleBisector') {
        next.push(
          createLine(next, 'line', { kind: 'angleBisector', a: id1, vertex: id2, b: point.id }, [id1, id2, point.id], {
            strokeStyle: 'dashed',
            strokeWidth: 1.6,
          })
        );
      } else if (activeTool === 'arc') {
        next.push(createArc(next, id1, id2, point.id));
      }
      onCommitObjects(next, true);
      setPendingIds([]);
      onToolStepChange(null);
      return;
    }

    // Polygon (click vertices, click first vertex to close)
    if (activeTool === 'polygon') {
      const hitPt = hitTest(sx, sy, 'point');
      if (hitPt && hitPt.type === 'point' && pendingIds.length >= 3 && hitPt.id === pendingIds[0]) {
        const poly = createPolygon(objects, [...pendingIds]);
        onCommitObjects([...objects, poly], true);
        setPendingIds([]);
        onToolStepChange(null);
        return;
      }
      const { point, list } = getOrCreatePoint(sx, sy, objects);
      if (pendingIds.includes(point.id)) return;
      onCommitObjects(list, false);
      const nextPending = [...pendingIds, point.id];
      setPendingIds(nextPending);
      onToolStepChange(`${t.status.stepOf} ${nextPending.length}`);
      return;
    }

    // Point + Line tools: perpendicular, parallel, reflectLine, translate
    if (activeTool === 'perpendicular' || activeTool === 'parallel' || activeTool === 'reflectLine' || activeTool === 'translate') {
      if (pendingIds.length === 0) {
        const { point, list } = getOrCreatePoint(sx, sy, objects);
        onCommitObjects(list, false);
        setPendingIds([point.id]);
        onToolStepChange(`${t.status.stepOf} 2/2`);
        return;
      }
      const hitLn = hitTest(sx, sy, 'line');
      if (!hitLn || !isLineLike(hitLn)) return;
      const ptId = pendingIds[0];
      const next = [...objects];
      if (activeTool === 'perpendicular') {
        next.push(createLine(next, 'line', { kind: 'perpendicular', point: ptId, line: hitLn.id }, [ptId, hitLn.id]));
      } else if (activeTool === 'parallel') {
        next.push(createLine(next, 'line', { kind: 'parallel', point: ptId, line: hitLn.id }, [ptId, hitLn.id]));
      } else if (activeTool === 'reflectLine') {
        next.push(createPoint(next, 0, 0, { kind: 'reflectLine', source: ptId, line: hitLn.id }, [ptId, hitLn.id], { color: '#7c3aed' }));
      } else if (activeTool === 'translate') {
        next.push(createPoint(next, 0, 0, { kind: 'translate', source: ptId, vector: hitLn.id }, [ptId, hitLn.id], { color: '#7c3aed' }));
      }
      onCommitObjects(next, true);
      setPendingIds([]);
      onToolStepChange(null);
      return;
    }

    // Tangent tool (point + circle)
    if (activeTool === 'tangent') {
      if (pendingIds.length === 0) {
        const { point, list } = getOrCreatePoint(sx, sy, objects);
        onCommitObjects(list, false);
        setPendingIds([point.id]);
        onToolStepChange(`${t.status.stepOf} 2/2`);
        return;
      }
      const hitCir = hitTest(sx, sy, 'circle');
      if (!hitCir || hitCir.type !== 'circle') return;
      const ptId = pendingIds[0];
      const ptObj = objects.find((o) => o.id === ptId) as PointObject | undefined;
      if (!ptObj) return;
      const tps = tangentPointsFromPoint(ptObj, { x: hitCir.cx, y: hitCir.cy }, hitCir.r);
      if (tps.length === 0) {
        setPendingIds([]);
        onToolStepChange(null);
        return;
      }
      const next = [...objects];
      tps.forEach((_, idx) => {
        next.push(
          createLine(next, 'line', { kind: 'tangent', point: ptId, circle: hitCir.id, index: idx }, [ptId, hitCir.id], {
            strokeStyle: 'solid',
            strokeWidth: 1.8,
          })
        );
      });
      onCommitObjects(next, true);
      setPendingIds([]);
      onToolStepChange(null);
      return;
    }

    // Intersect tool (two lines/circles)
    if (activeTool === 'intersect') {
      const hit = hitTest(sx, sy, 'shape');
      if (!hit) return;
      if (pendingIds.length === 0) {
        setPendingIds([hit.id]);
        onToolStepChange(`${t.status.stepOf} 2/2`);
        return;
      }
      const first = objects.find((o) => o.id === pendingIds[0]);
      if (first && first.id !== hit.id) {
        const pts = computeIntersections(first, hit);
        if (pts.length > 0) {
          const next = [...objects];
          pts.forEach((p, idx) => {
            next.push(
              createPoint(
                next,
                p.x,
                p.y,
                { kind: 'intersect', obj1: first.id, obj2: hit.id, index: idx },
                [first.id, hit.id],
                { color: '#dc2626', size: 4.5 }
              )
            );
          });
          onCommitObjects(next, true);
        }
      }
      setPendingIds([]);
      onToolStepChange(null);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { sx, sy } = getPointerPos(e);
    const w = snapWorld({ x: toWX(sx), y: toWY(sy) });
    setCursorWorld(w);
    onCursorWorld({ x: toWX(sx), y: toWY(sy) });

    const drag = dragRef.current;
    if (drag) {
      if (drag.mode === 'pan') {
        onViewportChange({
          ...viewport,
          offsetX: drag.origOX + (sx - drag.startSX),
          offsetY: drag.origOY + (sy - drag.startSY),
        });
      } else if (drag.mode === 'point') {
        drag.moved = true;
        const next = objects.map((o) => (o.id === drag.id && o.type === 'point' ? { ...o, x: w.x, y: w.y } : o));
        onCommitObjects(next, false);
      } else if (drag.mode === 'tangent') {
        drag.moved = true;
        const next = objects.map((o) =>
          o.id === drag.funcId && o.type === 'function' ? { ...o, tangentX: Number(toWX(sx).toFixed(2)) } : o
        );
        onCommitObjects(next, false);
      }
      return;
    }

    const hit = hitTest(sx, sy, 'any');
    onHover(hit ? hit.id : null);
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (drag && (drag.mode === 'point' || drag.mode === 'tangent') && drag.moved) {
      onCommitObjects(objects, true);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
    const nextScale = Math.max(8, Math.min(400, viewport.scale * factor));
    const wx = (sx - viewport.offsetX) / viewport.scale;
    const wy = (viewport.offsetY - sy) / viewport.scale;
    onViewportChange({
      scale: nextScale,
      offsetX: sx - wx * nextScale,
      offsetY: sy + wy * nextScale,
    });
  };

  const cursorClass =
    activeTool === 'move'
      ? hoveredId
        ? 'cursor-grab active:cursor-grabbing'
        : 'cursor-default active:cursor-grabbing'
      : activeTool === 'delete'
        ? 'cursor-not-allowed'
        : 'cursor-crosshair';

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        className={`block h-full w-full touch-none ${cursorClass}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
      />
    </div>
  );
};
