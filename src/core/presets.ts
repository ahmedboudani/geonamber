import type { PresetDefinition } from '../types/math';
import { recomputeScene } from './geometryEngine';

export const PRESETS: PresetDefinition[] = [
  {
    id: 'quadratic-explorer',
    titleAr: 'الدالة التربيعية والمنزلقات',
    titleEn: 'Quadratic & Sliders Explorer',
    descAr: 'تحكم بالمعاملات a و b و c وشاهد الجذور والمشتقة والمماس لحظياً',
    descEn: 'Drag sliders a, b, c and inspect roots, derivative, and tangent live',
    recommendedView: '2d',
    objects: recomputeScene([
      {
        id: 'sld_a', type: 'slider', name: 'a', value: 0.5, min: -3, max: 3, step: 0.1,
        playing: false, speed: 1, direction: 1, color: '#2563eb', visible: true, locked: false,
        showLabel: true, showValue: true, strokeWidth: 2, strokeStyle: 'solid', opacity: 1, parents: [],
      },
      {
        id: 'sld_b', type: 'slider', name: 'b', value: -1, min: -5, max: 5, step: 0.1,
        playing: false, speed: 1, direction: 1, color: '#7c3aed', visible: true, locked: false,
        showLabel: true, showValue: true, strokeWidth: 2, strokeStyle: 'solid', opacity: 1, parents: [],
      },
      {
        id: 'sld_c', type: 'slider', name: 'c', value: -2, min: -5, max: 5, step: 0.1,
        playing: false, speed: 1, direction: 1, color: '#059669', visible: true, locked: false,
        showLabel: true, showValue: true, strokeWidth: 2, strokeStyle: 'solid', opacity: 1, parents: [],
      },
      {
        id: 'fn_quad', type: 'function', name: 'f', expression: 'a*x^2 + b*x + c',
        showDerivative: true, showRoots: true, showExtrema: true, showIntegral: false,
        integralFrom: -1, integralTo: 3, showTangent: true, tangentX: 2,
        color: '#2563eb', visible: true, locked: false, showLabel: true, showValue: false,
        strokeWidth: 2.8, strokeStyle: 'solid', opacity: 1, parents: [],
      },
      {
        id: 'fn_sin', type: 'function', name: 'g', expression: 'sin(x)',
        showDerivative: false, showRoots: false, showExtrema: false, showIntegral: true,
        integralFrom: 0, integralTo: 3.14, showTangent: false, tangentX: 1,
        color: '#dc2626', visible: false, locked: false, showLabel: true, showValue: false,
        strokeWidth: 2.4, strokeStyle: 'solid', opacity: 1, parents: [],
      },
    ]),
  },
  {
    id: 'triangle-geometry',
    titleAr: 'مثلث ديناميكي والدائرة المحيطة',
    titleEn: 'Dynamic Triangle & Geometry',
    descAr: 'اسحب الرؤوس A و B و C وتابع الزوايا والمساحة والمنتصفات والمحاور تلقائياً',
    descEn: 'Drag vertices A, B, C and watch angles, area, midpoints, and bisectors update live',
    recommendedView: '2d',
    objects: recomputeScene([
      {
        id: 'pt_A', type: 'point', name: 'A', x: -3, y: -1, size: 5.5, color: '#2563eb',
        visible: true, locked: false, showLabel: true, showValue: true, strokeWidth: 2, strokeStyle: 'solid', opacity: 1,
        parents: [], construction: { kind: 'free' },
      },
      {
        id: 'pt_B', type: 'point', name: 'B', x: 3, y: -1, size: 5.5, color: '#2563eb',
        visible: true, locked: false, showLabel: true, showValue: true, strokeWidth: 2, strokeStyle: 'solid', opacity: 1,
        parents: [], construction: { kind: 'free' },
      },
      {
        id: 'pt_C', type: 'point', name: 'C', x: 0.5, y: 3.2, size: 5.5, color: '#2563eb',
        visible: true, locked: false, showLabel: true, showValue: true, strokeWidth: 2, strokeStyle: 'solid', opacity: 1,
        parents: [], construction: { kind: 'free' },
      },
      {
        id: 'poly_T', type: 'polygon', name: 'ABC', vertices: ['pt_A', 'pt_B', 'pt_C'],
        color: '#2563eb', visible: true, locked: false, showLabel: false, showValue: true, strokeWidth: 2.2,
        strokeStyle: 'solid', opacity: 0.14, parents: ['pt_A', 'pt_B', 'pt_C'], defined: false,
      },
      {
        id: 'ln_bisAB', type: 'line', name: 'm1', x1: 0, y1: 0, x2: 1, y2: 1,
        color: '#7c3aed', visible: true, locked: false, showLabel: false, showValue: false,
        strokeWidth: 1.5, strokeStyle: 'dashed', opacity: 0.75,
        parents: ['pt_A', 'pt_B'], construction: { kind: 'perpBisector', a: 'pt_A', b: 'pt_B' }, defined: false,
      },
      {
        id: 'ln_bisBC', type: 'line', name: 'm2', x1: 0, y1: 0, x2: 1, y2: 1,
        color: '#7c3aed', visible: true, locked: false, showLabel: false, showValue: false,
        strokeWidth: 1.5, strokeStyle: 'dashed', opacity: 0.75,
        parents: ['pt_B', 'pt_C'], construction: { kind: 'perpBisector', a: 'pt_B', b: 'pt_C' }, defined: false,
      },
      {
        id: 'pt_O', type: 'point', name: 'O', x: 0, y: 0, size: 4.5, color: '#dc2626',
        visible: true, locked: false, showLabel: true, showValue: false, strokeWidth: 2, strokeStyle: 'solid', opacity: 1,
        parents: ['ln_bisAB', 'ln_bisBC'],
        construction: { kind: 'intersect', obj1: 'ln_bisAB', obj2: 'ln_bisBC', index: 0 },
      },
      {
        id: 'cir_O', type: 'circle', name: 'c', cx: 0, cy: 0, r: 1, color: '#dc2626',
        visible: true, locked: false, showLabel: false, showValue: false, strokeWidth: 2, strokeStyle: 'solid',
        opacity: 0.05, parents: ['pt_O', 'pt_A'], construction: { kind: 'centerPoint', center: 'pt_O', edge: 'pt_A' }, defined: false,
      },
      {
        id: 'ang_A', type: 'angle', name: 'α', a: 'pt_B', vertex: 'pt_A', b: 'pt_C',
        valueDeg: 0, startRad: 0, endRad: 0, ccw: true, vx: 0, vy: 0, color: '#059669',
        visible: true, locked: false, showLabel: true, showValue: true, strokeWidth: 2, strokeStyle: 'solid',
        opacity: 0.2, parents: ['pt_B', 'pt_A', 'pt_C'], defined: false,
      },
      {
        id: 'ang_B', type: 'angle', name: 'β', a: 'pt_C', vertex: 'pt_B', b: 'pt_A',
        valueDeg: 0, startRad: 0, endRad: 0, ccw: true, vx: 0, vy: 0, color: '#d97706',
        visible: true, locked: false, showLabel: true, showValue: true, strokeWidth: 2, strokeStyle: 'solid',
        opacity: 0.2, parents: ['pt_C', 'pt_B', 'pt_A'], defined: false,
      },
      {
        id: 'ang_C', type: 'angle', name: 'γ', a: 'pt_A', vertex: 'pt_C', b: 'pt_B',
        valueDeg: 0, startRad: 0, endRad: 0, ccw: true, vx: 0, vy: 0, color: '#0d9488',
        visible: true, locked: false, showLabel: true, showValue: true, strokeWidth: 2, strokeStyle: 'solid',
        opacity: 0.2, parents: ['pt_A', 'pt_C', 'pt_B'], defined: false,
      },
    ]),
  },
  {
    id: 'calculus-integral',
    titleAr: 'التفاضل والتكامل المحدد',
    titleEn: 'Calculus: Derivative & Integral',
    descAr: 'دالة مثلثية مع تظليل المساحة تحت المنحنى وحساب التكامل المحدد والمماس',
    descEn: 'Trigonometric wave with shaded definite integral, tangent line, and live parameter',
    recommendedView: '2d',
    objects: recomputeScene([
      {
        id: 'sld_k', type: 'slider', name: 'k', value: 1, min: 0.5, max: 3, step: 0.1,
        playing: false, speed: 1, direction: 1, color: '#0d9488', visible: true, locked: false,
        showLabel: true, showValue: true, strokeWidth: 2, strokeStyle: 'solid', opacity: 1, parents: [],
      },
      {
        id: 'fn_wave', type: 'function', name: 'f', expression: '2*sin(k*x) + 1.5',
        showDerivative: true, showRoots: false, showExtrema: true, showIntegral: true,
        integralFrom: 0, integralTo: 3.14, showTangent: true, tangentX: 1,
        color: '#0d9488', visible: true, locked: false, showLabel: true, showValue: false,
        strokeWidth: 2.8, strokeStyle: 'solid', opacity: 1, parents: [],
      },
    ]),
  },
  {
    id: 'surface-3d-showcase',
    titleAr: 'سطوح ومجسمات ثلاثية الأبعاد',
    titleEn: '3D Wave Surface & Solids',
    descAr: 'سطح z = a·sin(x)·cos(y) متفاعل مع منزلق السعة مع مجسمات هندسية',
    descEn: 'Interactive wave surface z = a*sin(x)*cos(y) driven by slider plus 3D solids',
    recommendedView: '3d',
    objects: recomputeScene([
      {
        id: 'sld_amp', type: 'slider', name: 'a', value: 1.5, min: 0, max: 3, step: 0.1,
        playing: false, speed: 1, direction: 1, color: '#7c3aed', visible: true, locked: false,
        showLabel: true, showValue: true, strokeWidth: 2, strokeStyle: 'solid', opacity: 1, parents: [],
      },
      {
        id: 'srf_wave', type: 'surface3d', name: 'S1', expression: 'a*sin(x)*cos(y)',
        rangeMin: -4, rangeMax: 4, resolution: 52, wireframe: false, colorMode: 'gradient',
        color: '#2563eb', visible: true, locked: false, showLabel: true, showValue: false,
        strokeWidth: 1, strokeStyle: 'solid', opacity: 0.88, parents: [],
      },
      {
        id: 'obj_sphere', type: 'object3d', kind3d: 'sphere', name: 'K', x: 0, y: 0, z: 2.3,
        radius: 0.75, wireframe: false, color: '#dc2626', visible: true, locked: false,
        showLabel: true, showValue: false, strokeWidth: 1, strokeStyle: 'solid', opacity: 0.9, parents: [],
      },
      {
        id: 'obj_plane', type: 'object3d', kind3d: 'plane', name: 'π', x: 0, y: 0, z: 0,
        nx: 0, ny: 0, nz: 1, planeD: 0, size: 8, color: '#64748b', visible: false, locked: false,
        showLabel: true, showValue: false, strokeWidth: 1, strokeStyle: 'solid', opacity: 0.28, parents: [],
      },
    ]),
  },
  {
    id: 'split-2d-3d',
    titleAr: 'الربط بين 2D و 3D',
    titleEn: '2D + 3D Split Explorer',
    descAr: 'مشاهدة الدالة ثنائية الأبعاد مع سطح مكافئ ثلاثي الأبعاد في آن واحد',
    descEn: 'Explore a 2D parabola and 3D paraboloid together controlled by the same slider',
    recommendedView: 'split',
    objects: recomputeScene([
      {
        id: 'sld_r', type: 'slider', name: 'a', value: 0.4, min: -1.5, max: 1.5, step: 0.05,
        playing: false, speed: 0.8, direction: 1, color: '#2563eb', visible: true, locked: false,
        showLabel: true, showValue: true, strokeWidth: 2, strokeStyle: 'solid', opacity: 1, parents: [],
      },
      {
        id: 'fn_parab', type: 'function', name: 'f', expression: 'a*x^2 - 1',
        showDerivative: false, showRoots: true, showExtrema: true, showIntegral: false,
        integralFrom: -2, integralTo: 2, showTangent: false, tangentX: 1,
        color: '#2563eb', visible: true, locked: false, showLabel: true, showValue: false,
        strokeWidth: 2.6, strokeStyle: 'solid', opacity: 1, parents: [],
      },
      {
        id: 'srf_parab', type: 'surface3d', name: 'P', expression: 'a*(x^2 + y^2) - 1',
        rangeMin: -3, rangeMax: 3, resolution: 44, wireframe: false, colorMode: 'gradient',
        color: '#059669', visible: true, locked: false, showLabel: true, showValue: false,
        strokeWidth: 1, strokeStyle: 'solid', opacity: 0.86, parents: [],
      },
    ]),
  },
];
