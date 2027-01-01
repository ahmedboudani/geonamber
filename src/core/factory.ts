import {
  MATH_PALETTE,
  type AngleObject,
  type ArcObject,
  type CircleConstruction,
  type CircleObject,
  type FunctionObject,
  type GeoObject,
  type LineConstruction,
  type LineKind,
  type LineObject,
  type MeasurementObject,
  type Object3D,
  type PointConstruction,
  type PointObject,
  type PolygonObject,
  type SliderObject,
  type Solid3DKind,
  type Surface3DObject,
} from '../types/math';

let idCounter = 1;
export function genId(prefix = 'obj'): string {
  return `${prefix}_${Date.now().toString(36)}_${(idCounter++).toString(36)}`;
}

function nextName(existing: GeoObject[], candidates: string[], fallbackPrefix: string): string {
  const used = new Set(existing.map((o) => o.name));
  for (const c of candidates) {
    if (!used.has(c)) return c;
  }
  let idx = 1;
  while (used.has(`${fallbackPrefix}${idx}`)) idx++;
  return `${fallbackPrefix}${idx}`;
}

export function pickColor(existing: GeoObject[], offset = 0): string {
  return MATH_PALETTE[(existing.length + offset) % MATH_PALETTE.length];
}

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const LOWER_FUNCS = ['f', 'g', 'h', 'p', 'q', 'r', 's', 't', 'u', 'v', 'w'];
const LOWER_SLIDERS = ['a', 'b', 'c', 'k', 'm', 'n', 'd', 't'];
const LOWER_LINES = ['l', 'm', 'n', 'd', 'e', 'j', 'k'];

export function createPoint(
  existing: GeoObject[],
  x: number,
  y: number,
  construction: PointConstruction = { kind: 'free' },
  parents: string[] = [],
  opts: Partial<PointObject> = {}
): PointObject {
  const name = opts.name ?? nextName(existing, UPPER, 'P');
  return {
    id: genId('pt'),
    type: 'point',
    name,
    x,
    y,
    size: 5,
    color: construction.kind === 'free' ? '#2563eb' : '#475569',
    visible: true,
    locked: false,
    showLabel: true,
    showValue: false,
    strokeWidth: 2,
    strokeStyle: 'solid',
    opacity: 1,
    parents,
    construction,
    ...opts,
  };
}

export function createLine(
  existing: GeoObject[],
  kind: LineKind,
  construction: LineConstruction,
  parents: string[],
  opts: Partial<LineObject> = {}
): LineObject {
  const defaultPrefix = kind === 'segment' ? 's' : kind === 'vector' ? 'v' : kind === 'ray' ? 'r' : 'l';
  const name = opts.name ?? nextName(existing, LOWER_LINES, defaultPrefix);
  return {
    id: genId(kind),
    type: kind,
    name,
    x1: 0,
    y1: 0,
    x2: 1,
    y2: 1,
    color: pickColor(existing),
    visible: true,
    locked: false,
    showLabel: false,
    showValue: false,
    strokeWidth: 2.2,
    strokeStyle: 'solid',
    opacity: 1,
    parents,
    construction,
    defined: false,
    ...opts,
  };
}

export function createCircle(
  existing: GeoObject[],
  construction: CircleConstruction,
  parents: string[],
  opts: Partial<CircleObject> = {}
): CircleObject {
  const name = opts.name ?? nextName(existing, ['c', 'd', 'e', 'k'], 'c');
  return {
    id: genId('cir'),
    type: 'circle',
    name,
    cx: 0,
    cy: 0,
    r: 1,
    color: pickColor(existing, 2),
    visible: true,
    locked: false,
    showLabel: false,
    showValue: false,
    strokeWidth: 2,
    strokeStyle: 'solid',
    opacity: 0.08,
    parents,
    construction,
    defined: false,
    ...opts,
  };
}

export function createArc(
  existing: GeoObject[],
  center: string,
  startPoint: string,
  endPoint: string,
  opts: Partial<ArcObject> = {}
): ArcObject {
  const name = opts.name ?? nextName(existing, ['arc', 'arc1'], 'arc');
  return {
    id: genId('arc'),
    type: 'arc',
    name,
    center,
    startPoint,
    endPoint,
    cx: 0,
    cy: 0,
    r: 1,
    startAngle: 0,
    endAngle: Math.PI,
    color: pickColor(existing, 4),
    visible: true,
    locked: false,
    showLabel: false,
    showValue: false,
    strokeWidth: 2.4,
    strokeStyle: 'solid',
    opacity: 1,
    parents: [center, startPoint, endPoint],
    defined: false,
    ...opts,
  };
}

export function createPolygon(
  existing: GeoObject[],
  vertices: string[],
  opts: Partial<PolygonObject> = {}
): PolygonObject {
  const name = opts.name ?? nextName(existing, ['T1', 'P1', 'poly1'], 'poly');
  return {
    id: genId('poly'),
    type: 'polygon',
    name,
    vertices,
    color: pickColor(existing, 1),
    visible: true,
    locked: false,
    showLabel: false,
    showValue: false,
    strokeWidth: 2,
    strokeStyle: 'solid',
    opacity: 0.14,
    parents: [...vertices],
    defined: false,
    ...opts,
  };
}

export function createAngle(
  existing: GeoObject[],
  a: string,
  vertex: string,
  b: string,
  opts: Partial<AngleObject> = {}
): AngleObject {
  const name = opts.name ?? nextName(existing, ['α', 'β', 'γ', 'δ', 'θ', 'φ'], '∠');
  return {
    id: genId('ang'),
    type: 'angle',
    name,
    a,
    vertex,
    b,
    valueDeg: 0,
    startRad: 0,
    endRad: 0,
    ccw: true,
    vx: 0,
    vy: 0,
    color: '#059669',
    visible: true,
    locked: false,
    showLabel: true,
    showValue: true,
    strokeWidth: 2,
    strokeStyle: 'solid',
    opacity: 0.18,
    parents: [a, vertex, b],
    defined: false,
    ...opts,
  };
}

export function createMeasurement(
  existing: GeoObject[],
  measureKind: 'distance' | 'area' | 'text',
  refs: string[],
  x: number,
  y: number,
  label: string,
  opts: Partial<MeasurementObject> = {}
): MeasurementObject {
  const name = opts.name ?? nextName(existing, ['m1', 'm2', 'm3'], 'm');
  return {
    id: genId('msr'),
    type: 'measurement',
    name,
    measureKind,
    refs,
    x,
    y,
    label,
    color: '#0f172a',
    visible: true,
    locked: false,
    showLabel: true,
    showValue: true,
    strokeWidth: 1,
    strokeStyle: 'solid',
    opacity: 1,
    parents: [...refs],
    ...opts,
  };
}

export function createFunction(
  existing: GeoObject[],
  expression: string,
  opts: Partial<FunctionObject> = {}
): FunctionObject {
  const name = opts.name ?? nextName(existing, LOWER_FUNCS, 'f');
  return {
    id: genId('fn'),
    type: 'function',
    name,
    expression,
    showDerivative: false,
    showRoots: false,
    showExtrema: false,
    showIntegral: false,
    integralFrom: 0,
    integralTo: 2,
    showTangent: false,
    tangentX: 1,
    color: pickColor(existing),
    visible: true,
    locked: false,
    showLabel: true,
    showValue: false,
    strokeWidth: 2.5,
    strokeStyle: 'solid',
    opacity: 1,
    parents: [],
    ...opts,
  };
}

export function createSlider(
  existing: GeoObject[],
  value = 1,
  opts: Partial<SliderObject> = {}
): SliderObject {
  const name = opts.name ?? nextName(existing, LOWER_SLIDERS, 'a');
  const absV = Math.max(5, Math.ceil(Math.abs(value) * 2));
  return {
    id: genId('sld'),
    type: 'slider',
    name,
    value,
    min: opts.min ?? -absV,
    max: opts.max ?? absV,
    step: opts.step ?? 0.1,
    playing: false,
    speed: 1,
    direction: 1,
    color: pickColor(existing, 3),
    visible: true,
    locked: false,
    showLabel: true,
    showValue: true,
    strokeWidth: 2,
    strokeStyle: 'solid',
    opacity: 1,
    parents: [],
    ...opts,
  };
}

export function createObject3D(
  existing: GeoObject[],
  kind3d: Solid3DKind,
  opts: Partial<Object3D> = {}
): Object3D {
  const labelMap: Record<Solid3DKind, string> = {
    sphere: 'S',
    cube: 'C',
    cylinder: 'Cy',
    cone: 'Co',
    pyramid: 'Py',
    plane: 'π',
    point3d: 'P3',
    segment3d: 'Seg',
  };
  const name = opts.name ?? nextName(existing, [labelMap[kind3d]], labelMap[kind3d]);
  return {
    id: genId('o3d'),
    type: 'object3d',
    kind3d,
    name,
    x: 0,
    y: 0,
    z: kind3d === 'plane' ? 0 : kind3d === 'sphere' ? 1.5 : 1,
    radius: 1.2,
    height: 2.5,
    size: 2,
    wireframe: false,
    nx: 0,
    ny: 0,
    nz: 1,
    planeD: 0,
    color: pickColor(existing, 1),
    visible: true,
    locked: false,
    showLabel: true,
    showValue: false,
    strokeWidth: 2,
    strokeStyle: 'solid',
    opacity: kind3d === 'plane' ? 0.35 : 0.78,
    parents: [],
    ...opts,
  };
}

export function createSurface3D(
  existing: GeoObject[],
  expression: string,
  opts: Partial<Surface3DObject> = {}
): Surface3DObject {
  const name = opts.name ?? nextName(existing, ['S1', 'S2', 'S3'], 'S');
  return {
    id: genId('srf'),
    type: 'surface3d',
    name,
    expression,
    rangeMin: -4,
    rangeMax: 4,
    resolution: 48,
    wireframe: false,
    colorMode: 'gradient',
    color: '#2563eb',
    visible: true,
    locked: false,
    showLabel: true,
    showValue: false,
    strokeWidth: 1,
    strokeStyle: 'solid',
    opacity: 0.88,
    parents: [],
    ...opts,
  };
}
