export type Language = 'ar' | 'en';
export type Theme = 'light' | 'dark';
export type ViewMode = '2d' | '3d' | 'split';

export type StrokeStyle = 'solid' | 'dashed' | 'dotted';

export type ToolId =
  | 'move'
  | 'point'
  | 'midpoint'
  | 'intersect'
  | 'segment'
  | 'line'
  | 'ray'
  | 'vector'
  | 'perpendicular'
  | 'parallel'
  | 'perpBisector'
  | 'angleBisector'
  | 'circleCenterPoint'
  | 'circleCenterRadius'
  | 'arc'
  | 'tangent'
  | 'polygon'
  | 'regularPolygon'
  | 'angle'
  | 'distance'
  | 'area'
  | 'reflectLine'
  | 'reflectPoint'
  | 'rotate'
  | 'translate'
  | 'slider'
  | 'text'
  | 'delete';

export interface BaseObject {
  id: string;
  name: string;
  color: string;
  visible: boolean;
  locked: boolean;
  showLabel: boolean;
  showValue: boolean;
  strokeWidth: number;
  strokeStyle: StrokeStyle;
  opacity: number;
  /** Parent object IDs this object depends on for DAG recomputation */
  parents: string[];
  /** Human-readable symbolic definition string */
  definition?: string;
}

export type PointConstruction =
  | { kind: 'free' }
  | { kind: 'midpoint'; a: string; b: string }
  | { kind: 'intersect'; obj1: string; obj2: string; index: number }
  | { kind: 'reflectPoint'; source: string; center: string }
  | { kind: 'reflectLine'; source: string; line: string }
  | { kind: 'rotate'; source: string; center: string; angleDeg: number }
  | { kind: 'translate'; source: string; vector: string }
  | { kind: 'onFunction'; funcId: string };

export interface PointObject extends BaseObject {
  type: 'point';
  x: number;
  y: number;
  size: number;
  construction: PointConstruction;
}

export type LineKind = 'segment' | 'line' | 'ray' | 'vector';

export type LineConstruction =
  | { kind: 'twoPoints'; a: string; b: string }
  | { kind: 'perpendicular'; point: string; line: string }
  | { kind: 'parallel'; point: string; line: string }
  | { kind: 'perpBisector'; a: string; b: string }
  | { kind: 'angleBisector'; a: string; vertex: string; b: string }
  | { kind: 'tangent'; point: string; circle: string; index: number };

export interface LineObject extends BaseObject {
  type: LineKind;
  /** Computed canonical points/direction in world coordinates */
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  construction: LineConstruction;
  /** Computed length for segments/vectors */
  length?: number;
  slope?: number | null;
  defined: boolean;
}

export type CircleConstruction =
  | { kind: 'centerPoint'; center: string; edge: string }
  | { kind: 'centerRadius'; center: string; radius: number; radiusExpr?: string };

export interface CircleObject extends BaseObject {
  type: 'circle';
  cx: number;
  cy: number;
  r: number;
  construction: CircleConstruction;
  circumference?: number;
  area?: number;
  defined: boolean;
}

export interface ArcObject extends BaseObject {
  type: 'arc';
  center: string;
  startPoint: string;
  endPoint: string;
  cx: number;
  cy: number;
  r: number;
  startAngle: number;
  endAngle: number;
  arcLength?: number;
  defined: boolean;
}

export interface PolygonObject extends BaseObject {
  type: 'polygon';
  vertices: string[];
  area?: number;
  perimeter?: number;
  isRegular?: boolean;
  defined: boolean;
}

export interface AngleObject extends BaseObject {
  type: 'angle';
  a: string;
  vertex: string;
  b: string;
  /** Angle in degrees [0, 180] */
  valueDeg: number;
  /** Directed start/end radians for drawing */
  startRad: number;
  endRad: number;
  ccw: boolean;
  vx: number;
  vy: number;
  defined: boolean;
}

export interface MeasurementObject extends BaseObject {
  type: 'measurement';
  measureKind: 'distance' | 'area' | 'text';
  refs: string[];
  x: number;
  y: number;
  value?: number;
  label: string;
}

export interface FunctionObject extends BaseObject {
  type: 'function';
  /** Expression string in terms of x and slider names, e.g. "a * x^2 + b * x + c" */
  expression: string;
  showDerivative: boolean;
  showRoots: boolean;
  showExtrema: boolean;
  showIntegral: boolean;
  integralFrom: number;
  integralTo: number;
  showTangent: boolean;
  tangentX: number;
  /** Cached analysis results */
  roots?: number[];
  integralValue?: number | null;
  error?: string;
}

export interface SliderObject extends BaseObject {
  type: 'slider';
  value: number;
  min: number;
  max: number;
  step: number;
  playing: boolean;
  speed: number;
  direction: 1 | -1;
}

export type Solid3DKind = 'sphere' | 'cube' | 'cylinder' | 'cone' | 'pyramid' | 'plane' | 'point3d' | 'segment3d';

export interface Object3D extends BaseObject {
  type: 'object3d';
  kind3d: Solid3DKind;
  x: number;
  y: number;
  z: number;
  /** Secondary coords for segment3d or size params */
  x2?: number;
  y2?: number;
  z2?: number;
  radius?: number;
  height?: number;
  size?: number;
  wireframe?: boolean;
  /** Optional plane normal or constant for ax + by + cz = d */
  nx?: number;
  ny?: number;
  nz?: number;
  planeD?: number;
}

export interface Surface3DObject extends BaseObject {
  type: 'surface3d';
  /** Expression z = f(x, y) */
  expression: string;
  rangeMin: number;
  rangeMax: number;
  resolution: number;
  wireframe: boolean;
  colorMode: 'gradient' | 'solid';
  error?: string;
}

export type GeoObject =
  | PointObject
  | LineObject
  | CircleObject
  | ArcObject
  | PolygonObject
  | AngleObject
  | MeasurementObject
  | FunctionObject
  | SliderObject
  | Object3D
  | Surface3DObject;

export interface Viewport2D {
  /** World origin position in canvas CSS pixels */
  offsetX: number;
  offsetY: number;
  /** Pixels per world unit */
  scale: number;
}

export interface ProjectFile {
  version: '1.0.0';
  app: 'GeoNombre';
  name: string;
  savedAt: string;
  viewport: Viewport2D;
  objects: GeoObject[];
}

export interface PresetDefinition {
  id: string;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
  recommendedView: ViewMode;
  viewport?: Partial<Viewport2D>;
  objects: GeoObject[];
}

export const MATH_PALETTE = [
  '#2563eb', // cobalt
  '#059669', // emerald
  '#dc2626', // crimson
  '#7c3aed', // violet
  '#d97706', // amber
  '#0d9488', // teal
  '#e11d48', // rose
  '#4f46e5', // indigo
  '#0284c7', // sky
  '#475569', // slate
];
