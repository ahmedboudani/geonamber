import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildScope } from '../core/geometryEngine';
import { compileExpression } from '../core/mathParser';
import type { GeoObject, Object3D, Surface3DObject, Theme } from '../types/math';

interface Canvas3DProps {
  objects: GeoObject[];
  theme: Theme;
  showGrid: boolean;
  showAxes: boolean;
}

function makeTextSprite(text: string, color: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.font = 'bold 34px Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, 32, 32);
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(0.65, 0.65, 0.65);
  return sprite;
}

/** Viridis-inspired color mapping from normalized height t in [0, 1] */
function heightToColor(t: number, out: THREE.Color) {
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped < 0.25) {
    out.setRGB(0.15 + clamped * 0.4, 0.25 + clamped * 1.4, 0.72 + clamped * 0.6);
  } else if (clamped < 0.55) {
    const k = (clamped - 0.25) / 0.3;
    out.setRGB(0.12 + k * 0.08, 0.6 + k * 0.2, 0.85 - k * 0.35);
  } else if (clamped < 0.8) {
    const k = (clamped - 0.55) / 0.25;
    out.setRGB(0.2 + k * 0.75, 0.8 - k * 0.05, 0.5 - k * 0.35);
  } else {
    const k = (clamped - 0.8) / 0.2;
    out.setRGB(0.95, 0.75 - k * 0.38, 0.15 + k * 0.05);
  }
}

export const Canvas3D: React.FC<Canvas3DProps> = ({ objects, theme, showGrid, showAxes }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const dynamicGroupRef = useRef<THREE.Group | null>(null);
  const envGroupRef = useRef<THREE.Group | null>(null);

  // Initialize Three.js scene once
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(theme === 'dark' ? '#0f172a' : '#f8fafc');
    sceneRef.current = scene;

    // Mathematical Z-up orientation
    const camera = new THREE.PerspectiveCamera(45, Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight), 0.1, 200);
    camera.up.set(0, 0, 1);
    camera.position.set(8.5, -9, 6.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.target.set(0, 0, 0);
    controls.update();

    // Lighting
    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dir1 = new THREE.DirectionalLight(0xffffff, 0.9);
    dir1.position.set(10, -10, 15);
    scene.add(dir1);
    const dir2 = new THREE.DirectionalLight(0x93c5fd, 0.35);
    dir2.position.set(-10, 10, -8);
    scene.add(dir2);

    const envGroup = new THREE.Group();
    scene.add(envGroup);
    envGroupRef.current = envGroup;

    const dynGroup = new THREE.Group();
    scene.add(dynGroup);
    dynamicGroupRef.current = dynGroup;

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(10, entry.contentRect.width);
        const h = Math.max(10, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    ro.observe(container);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update background, grid, and axes when theme/toggles change
  useEffect(() => {
    const scene = sceneRef.current;
    const env = envGroupRef.current;
    if (!scene || !env) return;

    const isDark = theme === 'dark';
    scene.background = new THREE.Color(isDark ? '#0f172a' : '#f8fafc');

    // Clear old env
    while (env.children.length > 0) {
      const child = env.children.pop()!;
      if ((child as THREE.Mesh).geometry) (child as THREE.Mesh).geometry.dispose();
      const mat = (child as THREE.Mesh).material;
      if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
      else if (mat) mat.dispose();
    }

    if (showGrid) {
      const grid = new THREE.GridHelper(12, 12, isDark ? 0x334155 : 0xcbd5e1, isDark ? 0x1e293b : 0xe2e8f0);
      grid.rotation.x = Math.PI / 2; // Place in XY plane
      env.add(grid);
    }

    if (showAxes) {
      const makeAxis = (to: THREE.Vector3, color: string, label: string) => {
        const pts = [new THREE.Vector3(-to.x, -to.y, -to.z), to];
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const mat = new THREE.LineBasicMaterial({ color });
        env.add(new THREE.Line(geo, mat));
        const sp = makeTextSprite(label, color);
        sp.position.copy(to).multiplyScalar(1.08);
        env.add(sp);
      };
      makeAxis(new THREE.Vector3(6, 0, 0), '#ef4444', 'x');
      makeAxis(new THREE.Vector3(0, 6, 0), '#22c55e', 'y');
      makeAxis(new THREE.Vector3(0, 0, 5), '#3b82f6', 'z');
    }
  }, [theme, showGrid, showAxes]);

  // Rebuild dynamic 3D objects & surfaces when scene or sliders update
  useEffect(() => {
    const group = dynamicGroupRef.current;
    if (!group) return;

    // Dispose previous meshes
    while (group.children.length > 0) {
      const child = group.children.pop()!;
      child.traverse((node) => {
        const mesh = node as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const mat = mesh.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else if (mat) mat.dispose();
      });
    }

    const scope = buildScope(objects);

    for (const obj of objects) {
      if (!obj.visible) continue;

      if (obj.type === 'surface3d') {
        const surf = obj as Surface3DObject;
        const { compiled } = compileExpression(surf.expression);
        if (!compiled) continue;

        const n = Math.max(12, Math.min(80, surf.resolution));
        const min = surf.rangeMin;
        const max = surf.rangeMax;
        const span = max - min;

        const positions: number[] = [];
        const indices: number[] = [];
        const zs: number[] = [];
        let zMin = Infinity;
        let zMax = -Infinity;

        for (let iy = 0; iy <= n; iy++) {
          const y = min + (iy / n) * span;
          for (let ix = 0; ix <= n; ix++) {
            const x = min + (ix / n) * span;
            let z = compiled.evaluate({ ...scope, x, y });
            if (!Number.isFinite(z)) z = NaN;
            else {
              z = Math.max(-12, Math.min(12, z));
              if (z < zMin) zMin = z;
              if (z > zMax) zMax = z;
            }
            positions.push(x, y, Number.isFinite(z) ? z : 0);
            zs.push(z);
          }
        }

        const stride = n + 1;
        for (let iy = 0; iy < n; iy++) {
          for (let ix = 0; ix < n; ix++) {
            const a = iy * stride + ix;
            const b = a + 1;
            const c = (iy + 1) * stride + ix;
            const d = c + 1;
            if (
              Number.isFinite(zs[a]) &&
              Number.isFinite(zs[b]) &&
              Number.isFinite(zs[c]) &&
              Number.isFinite(zs[d])
            ) {
              indices.push(a, b, d, a, d, c);
            }
          }
        }

        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        geo.setIndex(indices);

        if (surf.colorMode === 'gradient') {
          const colors: number[] = [];
          const col = new THREE.Color();
          const zRange = Math.max(0.001, zMax - zMin);
          for (let i = 0; i < zs.length; i++) {
            const t = Number.isFinite(zs[i]) ? (zs[i] - zMin) / zRange : 0.5;
            heightToColor(t, col);
            colors.push(col.r, col.g, col.b);
          }
          geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        }

        geo.computeVertexNormals();
        const mat = new THREE.MeshStandardMaterial({
          vertexColors: surf.colorMode === 'gradient',
          color: surf.colorMode === 'solid' ? new THREE.Color(surf.color) : 0xffffff,
          side: THREE.DoubleSide,
          roughness: 0.42,
          metalness: 0.08,
          transparent: surf.opacity < 0.99,
          opacity: surf.opacity,
          wireframe: surf.wireframe,
        });
        const mesh = new THREE.Mesh(geo, mat);
        group.add(mesh);
      } else if (obj.type === 'object3d') {
        const o3 = obj as Object3D;
        const baseMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(o3.color),
          roughness: 0.35,
          metalness: 0.12,
          transparent: o3.opacity < 0.99,
          opacity: o3.opacity,
          wireframe: Boolean(o3.wireframe),
          side: o3.kind3d === 'plane' ? THREE.DoubleSide : THREE.FrontSide,
        });

        let mesh: THREE.Object3D | null = null;
        if (o3.kind3d === 'sphere') {
          mesh = new THREE.Mesh(new THREE.SphereGeometry(o3.radius ?? 1.2, 32, 24), baseMat);
          mesh.position.set(o3.x, o3.y, o3.z);
        } else if (o3.kind3d === 'cube') {
          const s = o3.size ?? 2;
          mesh = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), baseMat);
          mesh.position.set(o3.x, o3.y, o3.z);
        } else if (o3.kind3d === 'cylinder') {
          const g = new THREE.CylinderGeometry(o3.radius ?? 1, o3.radius ?? 1, o3.height ?? 2.4, 32);
          g.rotateX(Math.PI / 2);
          mesh = new THREE.Mesh(g, baseMat);
          mesh.position.set(o3.x, o3.y, o3.z);
        } else if (o3.kind3d === 'cone') {
          const g = new THREE.ConeGeometry(o3.radius ?? 1.2, o3.height ?? 2.5, 32);
          g.rotateX(Math.PI / 2);
          mesh = new THREE.Mesh(g, baseMat);
          mesh.position.set(o3.x, o3.y, o3.z);
        } else if (o3.kind3d === 'pyramid') {
          const g = new THREE.ConeGeometry(o3.radius ?? 1.4, o3.height ?? 2.4, 4);
          g.rotateX(Math.PI / 2);
          g.rotateZ(Math.PI / 4);
          mesh = new THREE.Mesh(g, baseMat);
          mesh.position.set(o3.x, o3.y, o3.z);
        } else if (o3.kind3d === 'plane') {
          const s = o3.size ?? 8;
          const g = new THREE.PlaneGeometry(s, s);
          mesh = new THREE.Mesh(g, baseMat);
          const normal = new THREE.Vector3(o3.nx ?? 0, o3.ny ?? 0, o3.nz ?? 1).normalize();
          mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
          mesh.position.set(o3.x, o3.y, o3.z);
        } else if (o3.kind3d === 'point3d') {
          mesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 16), baseMat);
          mesh.position.set(o3.x, o3.y, o3.z);
        } else if (o3.kind3d === 'segment3d') {
          baseMat.dispose();
          const pts = [
            new THREE.Vector3(o3.x, o3.y, o3.z),
            new THREE.Vector3(o3.x2 ?? 0, o3.y2 ?? 0, o3.z2 ?? 0),
          ];
          const lg = new THREE.BufferGeometry().setFromPoints(pts);
          mesh = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: o3.color }));
        }

        if (mesh) group.add(mesh);
      }
    }
  }, [objects]);

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden"
      aria-label="3D WebGL Viewport"
    >
      <div
        className="pointer-events-none absolute top-3 left-3 rounded-lg px-2.5 py-1 text-[11px] font-medium backdrop-blur-md"
        style={{
          background: theme === 'dark' ? 'rgba(15,23,42,0.72)' : 'rgba(255,255,255,0.78)',
          color: 'var(--text-secondary)',
          border: '1px solid var(--border-subtle)',
        }}
      >
        WebGL 3D • Drag to Orbit
      </div>
    </div>
  );
};
