import type {
  AngleObject,
  ArcObject,
  CircleObject,
  FunctionObject,
  GeoObject,
  LineObject,
  MeasurementObject,
  PointObject,
  PolygonObject,
} from '../types/math';
import {
  compileExpression,
  evaluateExpression,
  findRoots,
  numericalIntegral,
} from './mathParser';

export interface Vec2 {
  x: number;
  y: number;
}

const EPS = 1e-9;

export function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

export function fmt(n: number, decimals = 2): string {
  if (!Number.isFinite(n)) return '—';
  const cleaned = Math.abs(n) < 1e-9 ? 0 : n;
  return Number(cleaned.toFixed(decimals)).toString();
}

export function normalizeAngle(rad: number): number {
  let a = rad % (Math.PI * 2);
  if (a < 0) a += Math.PI * 2;
  return a;
}

/** Reflect point P across line defined by A->B */
export function reflectPointAcrossLine(p: Vec2, a: Vec2, b: Vec2): Vec2 {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 < EPS) return { ...p };
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
  const footX = a.x + t * dx;
  const footY = a.y + t * dy;
  return { x: 2 * footX - p.x, y: 2 * footY - p.y };
}

/** Rotate point P around center C by angle in degrees (counter-clockwise) */
export function rotatePoint(p: Vec2, center: Vec2, angleDeg: number): Vec2 {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = p.x - center.x;
  const dy = p.y - center.y;
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  };
}

/** Intersect two infinite lines defined by (p1, p2) and (p3, p4) */
export function intersectLines(p1: Vec2, p2: Vec2, p3: Vec2, p4: Vec2): Vec2 | null {
  const d = (p1.x - p2.x) * (p3.y - p4.y) - (p1.y - p2.y) * (p3.x - p4.x);
  if (Math.abs(d) < EPS) return null;
  const t = ((p1.x - p3.x) * (p3.y - p4.y) - (p1.y - p3.y) * (p3.x - p4.x)) / d;
  return { x: p1.x + t * (p2.x - p1.x), y: p1.y + t * (p2.y - p1.y) };
}

/** Intersect infinite line (p1, p2) with circle (c, r) */
export function intersectLineCircle(p1: Vec2, p2: Vec2, c: Vec2, r: number): Vec2[] {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const fx = p1.x - c.x;
  const fy = p1.y - c.y;
  const a = dx * dx + dy * dy;
  if (a < EPS) return [];
  const b = 2 * (fx * dx + fy * dy);
  const cc = fx * fx + fy * fy - r * r;
  let disc = b * b - 4 * a * cc;
  if (disc < -1e-7) return [];
  if (disc < 0) disc = 0;
  const sqrtD = Math.sqrt(disc);
  const t1 = (-b - sqrtD) / (2 * a);
  const t2 = (-b + sqrtD) / (2 * a);
  const pts: Vec2[] = [{ x: p1.x + t1 * dx, y: p1.y + t1 * dy }];
  if (Math.abs(t2 - t1) > 1e-6) {
    pts.push({ x: p1.x + t2 * dx, y: p1.y + t2 * dy });
  }
  return pts;
}

/** Intersect two circles */
export function intersectCircles(c1: Vec2, r1: number, c2: Vec2, r2: number): Vec2[] {
  const d = dist(c1, c2);
  if (d < EPS || d > r1 + r2 + 1e-7 || d < Math.abs(r1 - r2) - 1e-7) return [];
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const h2 = Math.max(0, r1 * r1 - a * a);
  const h = Math.sqrt(h2);
  const px = c1.x + (a * (c2.x - c1.x)) / d;
  const py = c1.y + (a * (c2.y - c1.y)) / d;
  if (h < 1e-7) return [{ x: px, y: py }];
  const rx = (-(c2.y - c1.y) * h) / d;
  const ry = ((c2.x - c1.x) * h) / d;
  return [
    { x: px + rx, y: py + ry },
    { x: px - rx, y: py - ry },
  ];
}

/** Compute tangent points on circle (c, r) from external point p */
export function tangentPointsFromPoint(p: Vec2, c: Vec2, r: number): Vec2[] {
  const d = dist(p, c);
  if (d < r - 1e-7) return [];
  if (Math.abs(d - r) < 1e-6) return [{ x: p.x, y: p.y }];
  const dx = p.x - c.x;
  const dy = p.y - c.y;
  const baseAngle = Math.atan2(dy, dx);
  const offset = Math.acos(Math.min(1, r / d));
  return [
    { x: c.x + r * Math.cos(baseAngle + offset), y: c.y + r * Math.sin(baseAngle + offset) },
    { x: c.x + r * Math.cos(baseAngle - offset), y: c.y + r * Math.sin(baseAngle - offset) },
  ];
}

/** Generic pairwise intersections between two geometry objects (lines/circles) */
export function computeIntersections(a: GeoObject, b: GeoObject): Vec2[] {
  const isLineLike = (o: GeoObject): o is LineObject =>
    o.type === 'line' || o.type === 'segment' || o.type === 'ray' || o.type === 'vector';

  if (isLineLike(a) && isLineLike(b)) {
    const pt = intersectLines(
      { x: a.x1, y: a.y1 },
      { x: a.x2, y: a.y2 },
      { x: b.x1, y: b.y1 },
      { x: b.x2, y: b.y2 }
    );
    return pt ? [pt] : [];
  }
  if (isLineLike(a) && b.type === 'circle') {
    return intersectLineCircle({ x: a.x1, y: a.y1 }, { x: a.x2, y: a.y2 }, { x: b.cx, y: b.cy }, b.r);
  }
  if (a.type === 'circle' && isLineLike(b)) {
    return intersectLineCircle({ x: b.x1, y: b.y1 }, { x: b.x2, y: b.y2 }, { x: a.cx, y: a.cy }, a.r);
  }
  if (a.type === 'circle' && b.type === 'circle') {
    return intersectCircles({ x: a.cx, y: a.cy }, a.r, { x: b.cx, y: b.cy }, b.r);
  }
  return [];
}

/** Shoelace polygon area */
export function polygonArea(pts: Vec2[]): number {
  if (pts.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    sum += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
  }
  return Math.abs(sum) * 0.5;
}

export function polygonPerimeter(pts: Vec2[]): number {
  if (pts.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < pts.length; i++) {
    total += dist(pts[i], pts[(i + 1) % pts.length]);
  }
  return total;
}

export function polygonCentroid(pts: Vec2[]): Vec2 {
  if (pts.length === 0) return { x: 0, y: 0 };
  let sx = 0;
  let sy = 0;
  for (const p of pts) {
    sx += p.x;
    sy += p.y;
  }
  return { x: sx / pts.length, y: sy / pts.length };
}

/** Distance from point P to a line segment [A, B] */
export function distPointToSegment(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 < EPS) return dist(p, a);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return dist(p, { x: a.x + t * dx, y: a.y + t * dy });
}

/** Distance from point P to infinite line (A, B) */
export function distPointToLine(p: Vec2, a: Vec2, b: Vec2): number {
  const len = dist(a, b);
  if (len < EPS) return dist(p, a);
  return Math.abs((b.y - a.y) * p.x - (b.x - a.x) * p.y + b.x * a.y - b.y * a.x) / len;
}

/** Distance from point P to ray starting at A through B */
export function distPointToRay(p: Vec2, a: Vec2, b: Vec2): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  if (len2 < EPS) return dist(p, a);
  const t = Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2);
  return dist(p, { x: a.x + t * dx, y: a.y + t * dy });
}

export function pointInPolygon(p: Vec2, verts: Vec2[]): boolean {
  let inside = false;
  for (let i = 0, j = verts.length - 1; i < verts.length; j = i++) {
    const xi = verts[i].x, yi = verts[i].y;
    const xj = verts[j].x, yj = verts[j].y;
    const intersect = yi > p.y !== yj > p.y && p.x < ((xj - xi) * (p.y - yi)) / (yj - yi + EPS) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** Build numerical scope map from all sliders */
export function buildScope(objects: GeoObject[]): Record<string, number> {
  const scope: Record<string, number> = {};
  for (const obj of objects) {
    if (obj.type === 'slider') {
      scope[obj.name] = obj.value;
    }
  }
  return scope;
}

/** Recompute all dependent objects in topological DAG order (with cycle safety) */
export function recomputeScene(objects: GeoObject[]): GeoObject[] {
  const byId = new Map<string, GeoObject>();
  const cloned = objects.map((o) => ({ ...o }));
  for (const o of cloned) byId.set(o.id, o);

  // Topological sort via DFS
  const visited = new Set<string>();
  const visiting = new Set<string>();
  const ordered: GeoObject[] = [];

  const visit = (obj: GeoObject) => {
    if (visited.has(obj.id) || visiting.has(obj.id)) return;
    visiting.add(obj.id);
    for (const pid of obj.parents) {
      const parent = byId.get(pid);
      if (parent) visit(parent);
    }
    visiting.delete(obj.id);
    visited.add(obj.id);
    ordered.push(obj);
  };
  for (const o of cloned) visit(o);

  const scope = buildScope(cloned);

  const getPoint = (id: string): PointObject | undefined => {
    const o = byId.get(id);
    return o && o.type === 'point' ? o : undefined;
  };
  const getLine = (id: string): LineObject | undefined => {
    const o = byId.get(id);
    return o && (o.type === 'line' || o.type === 'segment' || o.type === 'ray' || o.type === 'vector')
      ? o
      : undefined;
  };
  const getCircle = (id: string): CircleObject | undefined => {
    const o = byId.get(id);
    return o && o.type === 'circle' ? o : undefined;
  };

  for (const obj of ordered) {
    switch (obj.type) {
      case 'point': {
        const c = obj.construction;
        if (c.kind === 'midpoint') {
          const a = getPoint(c.a);
          const b = getPoint(c.b);
          if (a && b) {
            obj.x = (a.x + b.x) / 2;
            obj.y = (a.y + b.y) / 2;
          }
        } else if (c.kind === 'intersect') {
          const o1 = byId.get(c.obj1);
          const o2 = byId.get(c.obj2);
          if (o1 && o2) {
            const pts = computeIntersections(o1, o2);
            const chosen = pts[c.index] ?? pts[0];
            if (chosen) {
              obj.x = chosen.x;
              obj.y = chosen.y;
            }
          }
        } else if (c.kind === 'reflectPoint') {
          const src = getPoint(c.source);
          const ctr = getPoint(c.center);
          if (src && ctr) {
            obj.x = 2 * ctr.x - src.x;
            obj.y = 2 * ctr.y - src.y;
          }
        } else if (c.kind === 'reflectLine') {
          const src = getPoint(c.source);
          const ln = getLine(c.line);
          if (src && ln && ln.defined) {
            const rp = reflectPointAcrossLine(src, { x: ln.x1, y: ln.y1 }, { x: ln.x2, y: ln.y2 });
            obj.x = rp.x;
            obj.y = rp.y;
          }
        } else if (c.kind === 'rotate') {
          const src = getPoint(c.source);
          const ctr = getPoint(c.center);
          if (src && ctr) {
            const rp = rotatePoint(src, ctr, c.angleDeg);
            obj.x = rp.x;
            obj.y = rp.y;
          }
        } else if (c.kind === 'translate') {
          const src = getPoint(c.source);
          const vec = getLine(c.vector);
          if (src && vec && vec.defined) {
            obj.x = src.x + (vec.x2 - vec.x1);
            obj.y = src.y + (vec.y2 - vec.y1);
          }
        }
        break;
      }

      case 'segment':
      case 'line':
      case 'ray':
      case 'vector': {
        const c = obj.construction;
        obj.defined = false;
        if (c.kind === 'twoPoints') {
          const a = getPoint(c.a);
          const b = getPoint(c.b);
          if (a && b) {
            obj.x1 = a.x;
            obj.y1 = a.y;
            obj.x2 = b.x;
            obj.y2 = b.y;
            obj.defined = true;
          }
        } else if (c.kind === 'perpendicular') {
          const p = getPoint(c.point);
          const ln = getLine(c.line);
          if (p && ln && ln.defined) {
            const dx = ln.x2 - ln.x1;
            const dy = ln.y2 - ln.y1;
            if (Math.hypot(dx, dy) > EPS) {
              obj.x1 = p.x;
              obj.y1 = p.y;
              obj.x2 = p.x - dy;
              obj.y2 = p.y + dx;
              obj.defined = true;
            }
          }
        } else if (c.kind === 'parallel') {
          const p = getPoint(c.point);
          const ln = getLine(c.line);
          if (p && ln && ln.defined) {
            const dx = ln.x2 - ln.x1;
            const dy = ln.y2 - ln.y1;
            if (Math.hypot(dx, dy) > EPS) {
              obj.x1 = p.x;
              obj.y1 = p.y;
              obj.x2 = p.x + dx;
              obj.y2 = p.y + dy;
              obj.defined = true;
            }
          }
        } else if (c.kind === 'perpBisector') {
          const a = getPoint(c.a);
          const b = getPoint(c.b);
          if (a && b) {
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            if (Math.hypot(dx, dy) > EPS) {
              obj.x1 = mx;
              obj.y1 = my;
              obj.x2 = mx - dy;
              obj.y2 = my + dx;
              obj.defined = true;
            }
          }
        } else if (c.kind === 'angleBisector') {
          const a = getPoint(c.a);
          const v = getPoint(c.vertex);
          const b = getPoint(c.b);
          if (a && v && b) {
            const d1 = dist(v, a);
            const d2 = dist(v, b);
            if (d1 > EPS && d2 > EPS) {
              const u1x = (a.x - v.x) / d1;
              const u1y = (a.y - v.y) / d1;
              const u2x = (b.x - v.x) / d2;
              const u2y = (b.y - v.y) / d2;
              let bx = u1x + u2x;
              let by = u1y + u2y;
              if (Math.hypot(bx, by) < EPS) {
                bx = -u1y;
                by = u1x;
              }
              obj.x1 = v.x;
              obj.y1 = v.y;
              obj.x2 = v.x + bx;
              obj.y2 = v.y + by;
              obj.defined = true;
            }
          }
        } else if (c.kind === 'tangent') {
          const p = getPoint(c.point);
          const cir = getCircle(c.circle);
          if (p && cir && cir.defined) {
            const tps = tangentPointsFromPoint(p, { x: cir.cx, y: cir.cy }, cir.r);
            const tp = tps[c.index];
            if (tp) {
              if (dist(p, tp) < EPS) {
                const nx = tp.x - cir.cx;
                const ny = tp.y - cir.cy;
                obj.x1 = tp.x;
                obj.y1 = tp.y;
                obj.x2 = tp.x - ny;
                obj.y2 = tp.y + nx;
              } else {
                obj.x1 = p.x;
                obj.y1 = p.y;
                obj.x2 = tp.x;
                obj.y2 = tp.y;
              }
              obj.defined = true;
            }
          }
        }

        if (obj.defined) {
          obj.length = dist({ x: obj.x1, y: obj.y1 }, { x: obj.x2, y: obj.y2 });
          const dx = obj.x2 - obj.x1;
          obj.slope = Math.abs(dx) < EPS ? null : (obj.y2 - obj.y1) / dx;
        }
        break;
      }

      case 'circle': {
        const c = obj.construction;
        obj.defined = false;
        if (c.kind === 'centerPoint') {
          const ctr = getPoint(c.center);
          const edge = getPoint(c.edge);
          if (ctr && edge) {
            obj.cx = ctr.x;
            obj.cy = ctr.y;
            obj.r = dist(ctr, edge);
            obj.defined = true;
          }
        } else if (c.kind === 'centerRadius') {
          const ctr = getPoint(c.center);
          if (ctr) {
            const rad = c.radiusExpr ? evaluateExpression(c.radiusExpr, scope) : c.radius;
            if (Number.isFinite(rad) && rad >= 0) {
              obj.cx = ctr.x;
              obj.cy = ctr.y;
              obj.r = rad;
              obj.defined = true;
            }
          }
        }
        if (obj.defined) {
          obj.circumference = 2 * Math.PI * obj.r;
          obj.area = Math.PI * obj.r * obj.r;
        }
        break;
      }

      case 'arc': {
        const ctr = getPoint(obj.center);
        const sp = getPoint(obj.startPoint);
        const ep = getPoint(obj.endPoint);
        if (ctr && sp && ep) {
          obj.cx = ctr.x;
          obj.cy = ctr.y;
          obj.r = dist(ctr, sp);
          obj.startAngle = Math.atan2(sp.y - ctr.y, sp.x - ctr.x);
          obj.endAngle = Math.atan2(ep.y - ctr.y, ep.x - ctr.x);
          const sweep = normalizeAngle(obj.endAngle - obj.startAngle);
          obj.arcLength = sweep * obj.r;
          obj.defined = obj.r > EPS;
        } else {
          obj.defined = false;
        }
        break;
      }

      case 'polygon': {
        const pts = obj.vertices.map(getPoint).filter((p): p is PointObject => Boolean(p));
        if (pts.length >= 3) {
          obj.area = polygonArea(pts);
          obj.perimeter = polygonPerimeter(pts);
          obj.defined = true;
        } else {
          obj.defined = false;
        }
        break;
      }

      case 'angle': {
        const a = getPoint(obj.a);
        const v = getPoint(obj.vertex);
        const b = getPoint(obj.b);
        if (a && v && b && dist(v, a) > EPS && dist(v, b) > EPS) {
          const a1 = Math.atan2(a.y - v.y, a.x - v.x);
          const a2 = Math.atan2(b.y - v.y, b.x - v.x);
          let diff = normalizeAngle(a2 - a1);
          let startRad = a1;
          let endRad = a2;
          if (diff > Math.PI) {
            diff = Math.PI * 2 - diff;
            startRad = a2;
            endRad = a1;
          }
          obj.vx = v.x;
          obj.vy = v.y;
          obj.startRad = startRad;
          obj.endRad = endRad;
          obj.ccw = true;
          obj.valueDeg = (diff * 180) / Math.PI;
          obj.defined = true;
        } else {
          obj.defined = false;
        }
        break;
      }

      case 'measurement': {
        const m = obj as MeasurementObject;
        if (m.measureKind === 'distance' && m.refs.length === 2) {
          const p1 = getPoint(m.refs[0]);
          const p2 = getPoint(m.refs[1]);
          if (p1 && p2) {
            m.value = dist(p1, p2);
            m.x = (p1.x + p2.x) / 2;
            m.y = (p1.y + p2.y) / 2;
            m.label = `${p1.name}${p2.name} = ${fmt(m.value)}`;
          }
        } else if (m.measureKind === 'area' && m.refs.length === 1) {
          const poly = byId.get(m.refs[0]);
          if (poly && poly.type === 'polygon' && poly.defined) {
            const pts = poly.vertices.map(getPoint).filter((p): p is PointObject => Boolean(p));
            const c = polygonCentroid(pts);
            m.value = poly.area ?? 0;
            m.x = c.x;
            m.y = c.y;
            m.label = `Area(${poly.name}) = ${fmt(m.value)}`;
          } else if (poly && poly.type === 'circle' && poly.defined) {
            m.value = poly.area ?? 0;
            m.x = poly.cx;
            m.y = poly.cy;
            m.label = `Area(${poly.name}) = ${fmt(m.value)}`;
          }
        }
        break;
      }

      case 'function': {
        const fnObj = obj as FunctionObject;
        const { compiled, error } = compileExpression(fnObj.expression);
        if (error || !compiled) {
          fnObj.error = error;
          fnObj.roots = [];
          fnObj.integralValue = null;
        } else {
          fnObj.error = undefined;
          const fn = (x: number) => compiled.evaluate({ ...scope, x });
          if (fnObj.showRoots) {
            fnObj.roots = findRoots(fn, -20, 20, 500);
          } else {
            fnObj.roots = undefined;
          }
          if (fnObj.showIntegral) {
            fnObj.integralValue = numericalIntegral(fn, fnObj.integralFrom, fnObj.integralTo, 200);
          } else {
            fnObj.integralValue = null;
          }
        }
        break;
      }

      default:
        break;
    }
  }

  return ordered;
}

/** Format a human-readable equation for a line object */
export function formatLineEquation(obj: LineObject): string {
  if (!obj.defined) return '?';
  if (obj.type === 'segment') return `L = ${fmt(obj.length ?? 0)}`;
  if (obj.type === 'vector') {
    return `(${fmt(obj.x2 - obj.x1)}, ${fmt(obj.y2 - obj.y1)})`;
  }
  const dx = obj.x2 - obj.x1;
  if (Math.abs(dx) < EPS) {
    return `x = ${fmt(obj.x1)}`;
  }
  const m = (obj.y2 - obj.y1) / dx;
  const b = obj.y1 - m * obj.x1;
  const mStr = Math.abs(m) < EPS ? '' : Math.abs(m - 1) < EPS ? 'x' : Math.abs(m + 1) < EPS ? '-x' : `${fmt(m)}x`;
  if (!mStr) return `y = ${fmt(b)}`;
  if (Math.abs(b) < EPS) return `y = ${mStr}`;
  return `y = ${mStr} ${b >= 0 ? '+' : '−'} ${fmt(Math.abs(b))}`;
}

/** Format a circle equation (x - h)² + (y - k)² = r² */
export function formatCircleEquation(obj: CircleObject): string {
  if (!obj.defined) return '?';
  const hx = Math.abs(obj.cx) < EPS ? 'x²' : `(x ${obj.cx > 0 ? '−' : '+'} ${fmt(Math.abs(obj.cx))})²`;
  const ky = Math.abs(obj.cy) < EPS ? 'y²' : `(y ${obj.cy > 0 ? '−' : '+'} ${fmt(Math.abs(obj.cy))})²`;
  return `${hx} + ${ky} = ${fmt(obj.r * obj.r)}`;
}
