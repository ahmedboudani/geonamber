import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  exportCanvasPng,
  exportProjectJson,
  exportSceneSvg,
  importProjectJson,
} from './core/exportUtils';
import {
  createCircle,
  createFunction,
  createLine,
  createMeasurement,
  createObject3D,
  createPoint,
  createPolygon,
  createSlider,
  createSurface3D,
} from './core/factory';
import { buildScope, recomputeScene, type Vec2 } from './core/geometryEngine';
import { evaluateExpression, parseAlgebraInput } from './core/mathParser';
import { PRESETS } from './core/presets';
import { TRANSLATIONS } from './i18n/translations';
import type {
  GeoObject,
  Language,
  PresetDefinition,
  Solid3DKind,
  Theme,
  ToolId,
  ViewMode,
  Viewport2D,
} from './types/math';
import { HeaderBar } from './components/HeaderBar';
import { ToolRibbon } from './components/ToolRibbon';
import { AlgebraSidebar } from './components/AlgebraSidebar';
import { Canvas2D } from './components/Canvas2D';
import { Canvas3D } from './components/Canvas3D';
import { PropertiesPopover } from './components/PropertiesPopover';
import { StatusBar } from './components/StatusBar';
import { InputHelpModal } from './components/InputHelpModal';

const DEFAULT_VP: Viewport2D = { offsetX: 400, offsetY: 300, scale: 56 };

interface ToastState {
  msg: string;
  kind: 'info' | 'error' | 'success';
  id: number;
}

export default function App() {
  const [language, setLanguage] = useState<Language>('ar');
  const [theme, setTheme] = useState<Theme>('light');
  const [viewMode, setViewMode] = useState<ViewMode>('2d');
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );

  const [objects, setObjects] = useState<GeoObject[]>(() => PRESETS[0].objects);
  const [history, setHistory] = useState<GeoObject[][]>(() => [PRESETS[0].objects]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [activeTool, setActiveTool] = useState<ToolId>('move');
  const [stepHint, setStepHint] = useState<string | null>(null);

  const [viewport, setViewport] = useState<Viewport2D>(DEFAULT_VP);
  const [showGrid, setShowGrid] = useState(true);
  const [showAxes, setShowAxes] = useState(true);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [cursorWorld, setCursorWorld] = useState<Vec2>({ x: 0, y: 0 });

  const [inputText, setInputText] = useState('');
  const [helpOpen, setHelpOpen] = useState(false);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [splitRatio, setSplitRatio] = useState(0.5);

  const canvas2DRef = useRef<HTMLCanvasElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const t = TRANSLATIONS[language];

  // Sync HTML dir/lang and dark class
  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  }, [language]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const showToast = useCallback((msg: string, kind: 'info' | 'error' | 'success' = 'info') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ msg, kind, id: Date.now() });
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const commitObjects = useCallback(
    (rawNext: GeoObject[], pushHistory = true) => {
      const next = recomputeScene(rawNext);
      setObjects(next);
      if (pushHistory) {
        setHistory((prev) => {
          const sliced = prev.slice(0, historyIndex + 1);
          const updated = [...sliced, next];
          return updated.length > 50 ? updated.slice(updated.length - 50) : updated;
        });
        setHistoryIndex((prev) => Math.min(49, prev + 1));
      }
    },
    [historyIndex]
  );

  const handleUndo = useCallback(() => {
    if (historyIndex <= 0) return;
    const nextIdx = historyIndex - 1;
    setHistoryIndex(nextIdx);
    setObjects(recomputeScene(history[nextIdx]));
    setSelectedId(null);
  }, [history, historyIndex]);

  const handleRedo = useCallback(() => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    setObjects(recomputeScene(history[nextIdx]));
    setSelectedId(null);
  }, [history, historyIndex]);

  const handleUpdateObject = useCallback(
    (id: string, patch: Partial<GeoObject>, pushHistory = false) => {
      const next = objects.map((o) => (o.id === id ? ({ ...o, ...patch } as GeoObject) : o));
      commitObjects(next, pushHistory);
    },
    [objects, commitObjects]
  );

  const handleDeleteObject = useCallback(
    (id: string) => {
      const toRemove = new Set<string>([id]);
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
      commitObjects(objects.filter((o) => !toRemove.has(o.id)), true);
      if (selectedId && toRemove.has(selectedId)) setSelectedId(null);
      showToast(t.toasts.deleted, 'info');
    },
    [objects, commitObjects, selectedId, showToast, t.toasts.deleted]
  );

  // Animate playing sliders via requestAnimationFrame
  const hasPlayingSlider = objects.some((o) => o.type === 'slider' && o.playing);
  useEffect(() => {
    if (!hasPlayingSlider) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setObjects((prev) =>
        recomputeScene(
          prev.map((o) => {
            if (o.type !== 'slider' || !o.playing) return o;
            const span = Math.max(0.1, o.max - o.min);
            let nextVal = o.value + o.direction * o.speed * span * 0.22 * dt;
            let nextDir = o.direction;
            if (nextVal >= o.max) {
              nextVal = o.max;
              nextDir = -1;
            } else if (nextVal <= o.min) {
              nextVal = o.min;
              nextDir = 1;
            }
            return { ...o, value: Number(nextVal.toFixed(3)), direction: nextDir };
          })
        )
      );
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [hasPlayingSlider]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if (e.key === 'Escape') {
        setActiveTool('move');
        setSelectedId(null);
        return;
      }
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedId) handleDeleteObject(selectedId);
        return;
      }
      const lower = e.key.toLowerCase();
      if (lower === 'v') setActiveTool('move');
      else if (lower === 'p') setActiveTool('point');
      else if (lower === 's') setActiveTool('segment');
      else if (lower === 'l') setActiveTool('line');
      else if (lower === 'c') setActiveTool('circleCenterPoint');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo, handleDeleteObject, selectedId]);

  // Smart Algebra Bar Command Submission
  const handleSubmitInput = useCallback(
    (raw: string) => {
      const scope = buildScope(objects);
      const parsed = parseAlgebraInput(raw, scope);
      if (parsed.kind === 'error') {
        showToast(`${t.toasts.invalidInput}: ${parsed.message}`, 'error');
        return;
      }

      if (parsed.kind === 'point') {
        const pt = createPoint(objects, parsed.x, parsed.y, { kind: 'free' }, [], {
          name: parsed.name,
        });
        commitObjects([...objects, pt], true);
        setSelectedId(pt.id);
        setInputText('');
        showToast(t.toasts.added, 'success');
        return;
      }

      if (parsed.kind === 'point3d') {
        const o3 = createObject3D(objects, 'point3d', {
          name: parsed.name,
          x: parsed.x,
          y: parsed.y,
          z: parsed.z,
          opacity: 1,
        });
        commitObjects([...objects, o3], true);
        if (viewMode === '2d') {
          setViewMode('split');
          showToast(t.toasts.need3DView, 'info');
        } else {
          showToast(t.toasts.added, 'success');
        }
        setInputText('');
        return;
      }

      if (parsed.kind === 'slider') {
        const existing = objects.find((o) => o.type === 'slider' && o.name === parsed.name);
        if (existing) {
          handleUpdateObject(existing.id, { value: parsed.value }, true);
        } else {
          const sld = createSlider(objects, parsed.value, { name: parsed.name });
          commitObjects([...objects, sld], true);
          setSelectedId(sld.id);
        }
        setInputText('');
        showToast(t.toasts.added, 'success');
        return;
      }

      if (parsed.kind === 'function') {
        const fn = createFunction(objects, parsed.expression, { name: parsed.name });
        commitObjects([...objects, fn], true);
        setSelectedId(fn.id);
        setInputText('');
        showToast(t.toasts.added, 'success');
        return;
      }

      if (parsed.kind === 'surface3d') {
        const srf = createSurface3D(objects, parsed.expression, { name: parsed.name });
        commitObjects([...objects, srf], true);
        setSelectedId(srf.id);
        if (viewMode === '2d') {
          setViewMode('split');
          showToast(t.toasts.need3DView, 'info');
        } else {
          showToast(t.toasts.added, 'success');
        }
        setInputText('');
        return;
      }

      if (parsed.kind === 'command') {
        const byName = (nm: string) => objects.find((o) => o.name === nm);
        const { action, args } = parsed;

        if (action === 'segment' || action === 'line' || action === 'ray' || action === 'vector') {
          const p1 = byName(args[0]);
          const p2 = byName(args[1]);
          if (!p1 || !p2 || p1.type !== 'point' || p2.type !== 'point') {
            showToast(t.toasts.pointNotFound, 'error');
            return;
          }
          const ln = createLine(objects, action, { kind: 'twoPoints', a: p1.id, b: p2.id }, [p1.id, p2.id]);
          commitObjects([...objects, ln], true);
          setInputText('');
          showToast(t.toasts.added, 'success');
          return;
        }
        if (action === 'midpoint') {
          const p1 = byName(args[0]);
          const p2 = byName(args[1]);
          if (!p1 || !p2 || p1.type !== 'point' || p2.type !== 'point') {
            showToast(t.toasts.pointNotFound, 'error');
            return;
          }
          const mp = createPoint(objects, 0, 0, { kind: 'midpoint', a: p1.id, b: p2.id }, [p1.id, p2.id], {
            color: '#475569',
          });
          commitObjects([...objects, mp], true);
          setInputText('');
          showToast(t.toasts.added, 'success');
          return;
        }
        if (action === 'circle') {
          const c = byName(args[0]);
          if (!c || c.type !== 'point') {
            showToast(t.toasts.pointNotFound, 'error');
            return;
          }
          const second = byName(args[1]);
          if (second && second.type === 'point') {
            const cir = createCircle(objects, { kind: 'centerPoint', center: c.id, edge: second.id }, [c.id, second.id]);
            commitObjects([...objects, cir], true);
          } else {
            const r = evaluateExpression(args[1] ?? '2', scope);
            const cir = createCircle(
              objects,
              { kind: 'centerRadius', center: c.id, radius: Number.isFinite(r) ? r : 2, radiusExpr: args[1] },
              [c.id]
            );
            commitObjects([...objects, cir], true);
          }
          setInputText('');
          showToast(t.toasts.added, 'success');
          return;
        }
        if (action === 'distance') {
          const p1 = byName(args[0]);
          const p2 = byName(args[1]);
          if (!p1 || !p2 || p1.type !== 'point' || p2.type !== 'point') {
            showToast(t.toasts.pointNotFound, 'error');
            return;
          }
          commitObjects([...objects, createMeasurement(objects, 'distance', [p1.id, p2.id], 0, 0, '')], true);
          setInputText('');
          showToast(t.toasts.added, 'success');
          return;
        }
        if (action === 'polygon') {
          const pts = args.map(byName).filter((o): o is Extract<GeoObject, { type: 'point' }> => Boolean(o && o.type === 'point'));
          if (pts.length < 3) {
            showToast(t.toasts.pointNotFound, 'error');
            return;
          }
          commitObjects([...objects, createPolygon(objects, pts.map((p) => p.id))], true);
          setInputText('');
          showToast(t.toasts.added, 'success');
          return;
        }
        if (action === 'sphere' || action === 'cube' || action === 'cone' || action === 'cylinder') {
          commitObjects([...objects, createObject3D(objects, action)], true);
          if (viewMode === '2d') setViewMode('split');
          setInputText('');
          showToast(t.toasts.added, 'success');
          return;
        }
      }

      showToast(t.toasts.invalidInput, 'error');
    },
    [objects, commitObjects, handleUpdateObject, showToast, t.toasts, viewMode]
  );

  const handleLoadPreset = (preset: PresetDefinition) => {
    const fresh = recomputeScene(preset.objects);
    setObjects(fresh);
    setHistory([fresh]);
    setHistoryIndex(0);
    setSelectedId(null);
    setViewMode(preset.recommendedView);
    setActiveTool('move');
    if (window.innerWidth < 768) setSidebarOpen(false);
    showToast(t.toasts.presetLoaded, 'success');
  };

  const handleClearAll = () => {
    if (objects.length === 0) return;
    if (!window.confirm(t.actions.clearConfirm)) return;
    commitObjects([], true);
    setSelectedId(null);
    showToast(t.toasts.cleared, 'info');
  };

  const handleResetView = () => {
    const canvas = canvas2DRef.current;
    const w = canvas ? canvas.clientWidth : 800;
    const h = canvas ? canvas.clientHeight : 600;
    setViewport({ offsetX: w / 2, offsetY: h / 2, scale: 56 });
  };

  const handleSaveJson = () => {
    exportProjectJson(objects, viewport);
    showToast(t.toasts.savedJson, 'success');
  };

  const handleLoadJsonFile = async (file: File) => {
    try {
      const data = await importProjectJson(file);
      const fresh = recomputeScene(data.objects);
      setObjects(fresh);
      setHistory([fresh]);
      setHistoryIndex(0);
      if (data.viewport) setViewport(data.viewport);
      showToast(t.toasts.loadedJson, 'success');
    } catch {
      showToast(t.toasts.loadFailed, 'error');
    }
  };

  const handleExportPng = () => {
    if (exportCanvasPng(canvas2DRef.current)) {
      showToast(t.toasts.exportedPng, 'success');
    }
  };

  const handleExportSvg = () => {
    const c = canvas2DRef.current;
    const w = c ? c.clientWidth : 1000;
    const h = c ? c.clientHeight : 700;
    exportSceneSvg(objects, viewport, w, h, showGrid, showAxes, theme === 'dark');
    showToast(t.toasts.exportedSvg, 'success');
  };

  const handleAddSlider = () => {
    const sld = createSlider(objects, 1);
    commitObjects([...objects, sld], true);
    setSelectedId(sld.id);
    showToast(t.toasts.added, 'success');
  };

  const handleAddSolid3D = (kind: Solid3DKind) => {
    const solid = createObject3D(objects, kind);
    commitObjects([...objects, solid], true);
    setSelectedId(solid.id);
    if (viewMode === '2d') {
      setViewMode('split');
      showToast(t.toasts.need3DView, 'info');
    } else {
      showToast(t.toasts.added, 'success');
    }
  };

  const handleAddSurface3D = () => {
    const srf = createSurface3D(objects, 'sin(x)*cos(y)');
    commitObjects([...objects, srf], true);
    setSelectedId(srf.id);
    if (viewMode === '2d') {
      setViewMode('split');
      showToast(t.toasts.need3DView, 'info');
    } else {
      showToast(t.toasts.added, 'success');
    }
  };

  const selectedObj = objects.find((o) => o.id === selectedId) ?? null;

  // Split divider drag handler
  const startSplitDrag = (e: React.PointerEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startRatio = splitRatio;
    const isRtl = language === 'ar';
    const onMove = (ev: PointerEvent) => {
      const dx = (isRtl ? startX - ev.clientX : ev.clientX - startX) / Math.max(400, window.innerWidth - 320);
      setSplitRatio(Math.max(0.25, Math.min(0.75, startRatio + dx)));
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div className="flex h-[100dvh] w-screen flex-col overflow-hidden" style={{ background: 'var(--bg-app)' }}>
      <HeaderBar
        language={language}
        theme={theme}
        viewMode={viewMode}
        canUndo={historyIndex > 0}
        canRedo={historyIndex < history.length - 1}
        showGrid={showGrid}
        showAxes={showAxes}
        snapToGrid={snapToGrid}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onViewModeChange={setViewMode}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onResetView={handleResetView}
        onToggleGrid={() => setShowGrid((v) => !v)}
        onToggleAxes={() => setShowAxes((v) => !v)}
        onToggleSnap={() => setSnapToGrid((v) => !v)}
        onClearAll={handleClearAll}
        onLoadPreset={handleLoadPreset}
        onSaveJson={handleSaveJson}
        onLoadJsonFile={handleLoadJsonFile}
        onExportPng={handleExportPng}
        onExportSvg={handleExportSvg}
        onOpenHelp={() => setHelpOpen(true)}
        onToggleTheme={() => setTheme((th) => (th === 'light' ? 'dark' : 'light'))}
        onToggleLanguage={() => setLanguage((lg) => (lg === 'ar' ? 'en' : 'ar'))}
      />

      {viewMode !== '3d' && (
        <ToolRibbon activeTool={activeTool} language={language} onSelectTool={setActiveTool} />
      )}

      {/* Compact Mobile View Switcher (visible only below md breakpoint / phones) */}
      <div
        className="flex md:hidden shrink-0 items-center justify-center gap-1 border-b px-2 py-1"
        style={{ background: 'var(--bg-app)', borderColor: 'var(--border-subtle)' }}
      >
        {(
          [
            { id: '2d', label: t.views.v2d },
            { id: 'split', label: t.views.split },
            { id: '3d', label: t.views.v3d },
          ] as const
        ).map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setViewMode(id)}
            className={`flex-1 rounded-lg py-1 text-[11px] font-semibold transition-colors ${
              viewMode === id
                ? 'bg-[var(--accent)] text-white shadow-xs'
                : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Main Workspace */}
      <div className="relative flex flex-1 min-h-0 overflow-hidden">
        {/* Algebra Sidebar */}
        {sidebarOpen && (
          <div className="h-full w-72 sm:w-80 shrink-0 z-10 max-md:absolute max-md:inset-y-0 max-md:start-0 max-md:shadow-2xl">
            <AlgebraSidebar
              objects={objects}
              selectedId={selectedId}
              language={language}
              inputText={inputText}
              onInputTextChange={setInputText}
              onSubmitInput={handleSubmitInput}
              onSelect={setSelectedId}
              onUpdateObject={handleUpdateObject}
              onDeleteObject={handleDeleteObject}
              onAddSlider={handleAddSlider}
              onAddSolid3D={handleAddSolid3D}
              onAddSurface3D={handleAddSurface3D}
            />
          </div>
        )}

        {/* Viewports */}
        <main className="relative flex flex-1 min-w-0 h-full overflow-hidden">
          {viewMode === '2d' && (
            <Canvas2D
              objects={objects}
              selectedId={selectedId}
              hoveredId={hoveredId}
              activeTool={activeTool}
              viewport={viewport}
              showGrid={showGrid}
              showAxes={showAxes}
              snapToGrid={snapToGrid}
              theme={theme}
              language={language}
              onViewportChange={setViewport}
              onSelect={setSelectedId}
              onHover={setHoveredId}
              onCommitObjects={commitObjects}
              onCursorWorld={setCursorWorld}
              onToolStepChange={setStepHint}
              onToast={showToast}
              onCanvasReady={(c) => {
                canvas2DRef.current = c;
              }}
              onRequestSlider={handleAddSlider}
            />
          )}

          {viewMode === '3d' && (
            <Canvas3D objects={objects} theme={theme} showGrid={showGrid} showAxes={showAxes} />
          )}

          {viewMode === 'split' && (
            <>
              <div className="h-full min-w-0" style={{ width: `${splitRatio * 100}%` }}>
                <Canvas2D
                  objects={objects}
                  selectedId={selectedId}
                  hoveredId={hoveredId}
                  activeTool={activeTool}
                  viewport={viewport}
                  showGrid={showGrid}
                  showAxes={showAxes}
                  snapToGrid={snapToGrid}
                  theme={theme}
                  language={language}
                  onViewportChange={setViewport}
                  onSelect={setSelectedId}
                  onHover={setHoveredId}
                  onCommitObjects={commitObjects}
                  onCursorWorld={setCursorWorld}
                  onToolStepChange={setStepHint}
                  onToast={showToast}
                  onCanvasReady={(c) => {
                    canvas2DRef.current = c;
                  }}
                  onRequestSlider={handleAddSlider}
                />
              </div>
              <div
                onPointerDown={startSplitDrag}
                className="w-1.5 shrink-0 cursor-col-resize transition-colors hover:bg-[var(--accent)]"
                style={{ background: 'var(--border-subtle)' }}
                title="Resize views"
              />
              <div className="h-full flex-1 min-w-0">
                <Canvas3D objects={objects} theme={theme} showGrid={showGrid} showAxes={showAxes} />
              </div>
            </>
          )}
        </main>

        {/* Properties floating inspector */}
        {selectedObj && (
          <PropertiesPopover
            object={selectedObj}
            language={language}
            onUpdate={(patch) => handleUpdateObject(selectedObj.id, patch, true)}
            onDelete={() => handleDeleteObject(selectedObj.id)}
            onClose={() => setSelectedId(null)}
          />
        )}
      </div>

      <StatusBar
        language={language}
        activeTool={activeTool}
        stepHint={stepHint}
        cursorWorld={cursorWorld}
        scale={viewport.scale}
        snapToGrid={snapToGrid}
        objectCount={objects.length}
        onToggleSnap={() => setSnapToGrid((v) => !v)}
      />

      {helpOpen && (
        <InputHelpModal
          language={language}
          onClose={() => setHelpOpen(false)}
          onInsertExample={(expr) => {
            setInputText(expr);
            setSidebarOpen(true);
          }}
        />
      )}

      {/* Toast notification */}
      {toast && (
        <div
          key={toast.id}
          className="fixed top-14 left-1/2 -translate-x-1/2 z-50 rounded-xl border px-4 py-2 text-xs font-semibold shadow-xl backdrop-blur-md transition-all"
          style={{
            background:
              toast.kind === 'error'
                ? 'var(--danger)'
                : toast.kind === 'success'
                  ? 'var(--success)'
                  : 'var(--text-primary)',
            color: '#ffffff',
            borderColor: 'transparent',
          }}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
