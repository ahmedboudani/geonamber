import React, { useMemo, useState } from 'react';
import {
  Box,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Pause,
  Play,
  Plus,
  SendHorizontal,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  fmt,
  formatCircleEquation,
  formatLineEquation,
} from '../core/geometryEngine';
import type {
  FunctionObject,
  GeoObject,
  Language,
  SliderObject,
  Solid3DKind,
  Surface3DObject,
} from '../types/math';
import { TRANSLATIONS } from '../i18n/translations';

type FilterTab = 'all' | 'geometry' | 'functions' | 'sliders' | 'd3';

interface AlgebraSidebarProps {
  objects: GeoObject[];
  selectedId: string | null;
  language: Language;
  inputText: string;
  onInputTextChange: (v: string) => void;
  onSubmitInput: (raw: string) => void;
  onSelect: (id: string | null) => void;
  onUpdateObject: (id: string, patch: Partial<GeoObject>, pushHistory?: boolean) => void;
  onDeleteObject: (id: string) => void;
  onAddSlider: () => void;
  onAddSolid3D: (kind: Solid3DKind) => void;
  onAddSurface3D: () => void;
}

export const AlgebraSidebar: React.FC<AlgebraSidebarProps> = ({
  objects,
  selectedId,
  language,
  inputText,
  onInputTextChange,
  onSubmitInput,
  onSelect,
  onUpdateObject,
  onDeleteObject,
  onAddSlider,
  onAddSolid3D,
  onAddSurface3D,
}) => {
  const t = TRANSLATIONS[language];
  const [filter, setFilter] = useState<FilterTab>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return objects.filter((o) => {
      if (filter === 'all') return true;
      if (filter === 'functions') return o.type === 'function';
      if (filter === 'sliders') return o.type === 'slider';
      if (filter === 'd3') return o.type === 'object3d' || o.type === 'surface3d';
      return (
        o.type === 'point' ||
        o.type === 'segment' ||
        o.type === 'line' ||
        o.type === 'ray' ||
        o.type === 'vector' ||
        o.type === 'circle' ||
        o.type === 'arc' ||
        o.type === 'polygon' ||
        o.type === 'angle' ||
        o.type === 'measurement'
      );
    });
  }, [objects, filter]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSubmitInput(inputText.trim());
  };

  const chipBtn =
    'rounded-md border px-2 py-1 text-[11px] font-medium transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent-text)] whitespace-nowrap';

  return (
    <aside
      className="flex h-full w-full flex-col border-e overflow-hidden"
      style={{
        background: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Smart Input Bar */}
      <div className="border-b p-3" style={{ borderColor: 'var(--border-subtle)' }}>
        <form onSubmit={handleFormSubmit} className="relative flex items-center gap-1.5">
          <div className="relative flex-1">
            <input
              type="text"
              value={inputText}
              onChange={(e) => onInputTextChange(e.target.value)}
              placeholder={t.sidebar.inputPlaceholder}
              dir="ltr"
              className="font-mono-math w-full rounded-xl border py-2 ps-3 pe-9 text-xs outline-none transition-shadow focus:border-[var(--accent)] focus:ring-2 focus:ring-[var(--accent)]/20"
              style={{
                background: 'var(--bg-app)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            />
            <button
              type="submit"
              className="absolute inset-y-1 end-1 flex w-7 items-center justify-center rounded-lg text-white transition-opacity hover:opacity-90"
              style={{ background: 'var(--accent)' }}
              title={t.actions.addObject}
            >
              <SendHorizontal size={13} className="rtl:rotate-180" />
            </button>
          </div>
        </form>
        <p className="mt-1.5 text-[10px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          {t.sidebar.inputHint}
        </p>

        {/* Quick-add pills */}
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button
            onClick={onAddSlider}
            className={`flex items-center gap-1 ${chipBtn}`}
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
          >
            <SlidersHorizontal size={11} />
            <span>{t.sidebar.filters.sliders}</span>
          </button>
          <button
            onClick={onAddSurface3D}
            className={`flex items-center gap-1 ${chipBtn}`}
            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
          >
            <Plus size={11} />
            <span>{t.sidebar.surface3dAdd}</span>
          </button>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div
        className="flex shrink-0 items-center gap-1 overflow-x-auto border-b px-2.5 py-1.5"
        style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-app)' }}
      >
        {(['all', 'geometry', 'functions', 'sliders', 'd3'] as FilterTab[]).map((tab) => {
          const active = filter === tab;
          return (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] shadow-xs border border-[var(--border-subtle)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.sidebar.filters[tab]}
            </button>
          );
        })}
      </div>

      {/* 3D Solid Quick-Add Drawer when 3D tab is selected */}
      {filter === 'd3' && (
        <div className="border-b p-2.5" style={{ borderColor: 'var(--border-subtle)', background: 'var(--bg-surface-muted)' }}>
          <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
            <Box size={11} />
            <span>{t.sidebar.solid3dAdd}</span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(['sphere', 'cube', 'cylinder', 'cone', 'pyramid', 'plane', 'point3d'] as const).map((kind) => (
              <button
                key={kind}
                onClick={() => onAddSolid3D(kind)}
                className={chipBtn}
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                + {t.sidebar.solids[kind]}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Objects List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <div
              className="mb-3 flex h-11 w-11 items-center justify-center rounded-2xl"
              style={{ background: 'var(--bg-surface-muted)', color: 'var(--text-muted)' }}
            >
              <Box size={20} />
            </div>
            <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
              {t.sidebar.emptyTitle}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              {t.sidebar.emptyDesc}
            </p>
          </div>
        ) : (
          filtered.map((obj) => {
            const isSelected = obj.id === selectedId;
            const isExpanded = expandedId === obj.id;
            return (
              <div
                key={obj.id}
                onClick={() => onSelect(obj.id)}
                className={`group rounded-xl border p-2.5 transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50 shadow-xs'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--border-strong)]'
                }`}
              >
                {/* Header Row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0 flex-1">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onUpdateObject(obj.id, { visible: !obj.visible }, false);
                      }}
                      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-opacity"
                      style={{
                        borderColor: obj.color,
                        background: obj.visible ? obj.color : 'transparent',
                      }}
                      title={obj.visible ? 'Hide' : 'Show'}
                    >
                      {obj.visible ? (
                        <Eye size={10} className="text-white opacity-90" />
                      ) : (
                        <EyeOff size={10} style={{ color: obj.color }} />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      {obj.type === 'point' && (
                        <div className="font-mono-math text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                          {obj.name} = ({fmt(obj.x)}, {fmt(obj.y)})
                        </div>
                      )}

                      {(obj.type === 'segment' || obj.type === 'line' || obj.type === 'ray' || obj.type === 'vector') && (
                        <div>
                          <div className="font-mono-math text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                            {obj.name}: {formatLineEquation(obj)}
                          </div>
                          {obj.defined && obj.type === 'line' && obj.slope !== null && obj.slope !== undefined && (
                            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                              {t.sidebar.slope}: <span className="font-mono-math">{fmt(obj.slope)}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {obj.type === 'circle' && (
                        <div>
                          <div className="font-mono-math text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                            {obj.name}: {formatCircleEquation(obj)}
                          </div>
                          {obj.defined && (
                            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                              r = <span className="font-mono-math">{fmt(obj.r)}</span> • {t.sidebar.area} ={' '}
                              <span className="font-mono-math">{fmt(obj.area ?? 0)}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {obj.type === 'arc' && (
                        <div className="font-mono-math text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {obj.name}: L = {fmt(obj.arcLength ?? 0)}
                        </div>
                      )}

                      {obj.type === 'polygon' && (
                        <div>
                          <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {obj.name} ({obj.vertices.length})
                          </div>
                          {obj.defined && (
                            <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                              {t.sidebar.area}: <span className="font-mono-math">{fmt(obj.area ?? 0)}</span> •{' '}
                              {t.sidebar.perimeter}: <span className="font-mono-math">{fmt(obj.perimeter ?? 0)}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {obj.type === 'angle' && (
                        <div className="font-mono-math text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {obj.name} = {obj.defined ? `${fmt(obj.valueDeg, 1)}°` : '?'}
                        </div>
                      )}

                      {obj.type === 'measurement' && (
                        <div className="font-mono-math text-xs font-semibold truncate" style={{ color: 'var(--text-primary)' }}>
                          {obj.label}
                        </div>
                      )}

                      {obj.type === 'function' && (
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1 font-mono-math text-xs font-semibold">
                            <span style={{ color: obj.color }}>{obj.name}(x) =</span>
                            <input
                              type="text"
                              value={obj.expression}
                              dir="ltr"
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => onUpdateObject(obj.id, { expression: e.target.value }, false)}
                              className="min-w-0 flex-1 rounded bg-transparent px-1 py-0.5 outline-none focus:bg-[var(--bg-app)] focus:ring-1 focus:ring-[var(--accent)]"
                              style={{ color: 'var(--text-primary)' }}
                            />
                          </div>
                          {obj.error && (
                            <span className="text-[10px] font-medium" style={{ color: 'var(--danger)' }}>
                              {obj.error}
                            </span>
                          )}
                        </div>
                      )}

                      {obj.type === 'slider' && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-math text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                            {obj.name} = {fmt(obj.value, 2)}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onUpdateObject(obj.id, { playing: !obj.playing }, false);
                            }}
                            className="flex h-6 w-6 items-center justify-center rounded-full transition-colors hover:bg-[var(--bg-hover)]"
                            style={{ color: obj.color }}
                            title={obj.playing ? t.actions.pause : t.actions.play}
                          >
                            {obj.playing ? <Pause size={12} /> : <Play size={12} />}
                          </button>
                        </div>
                      )}

                      {obj.type === 'surface3d' && (
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1 font-mono-math text-xs font-semibold">
                            <span style={{ color: obj.color }}>z =</span>
                            <input
                              type="text"
                              value={obj.expression}
                              dir="ltr"
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => onUpdateObject(obj.id, { expression: e.target.value }, false)}
                              className="min-w-0 flex-1 rounded bg-transparent px-1 py-0.5 outline-none focus:bg-[var(--bg-app)] focus:ring-1 focus:ring-[var(--accent)]"
                              style={{ color: 'var(--text-primary)' }}
                            />
                          </div>
                        </div>
                      )}

                      {obj.type === 'object3d' && (
                        <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {obj.name} · {t.sidebar.solids[obj.kind3d === 'segment3d' ? 'point3d' : obj.kind3d]}{' '}
                          <span className="font-mono-math text-[10px]" style={{ color: 'var(--text-muted)' }}>
                            ({fmt(obj.x, 1)}, {fmt(obj.y, 1)}, {fmt(obj.z, 1)})
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Row Actions */}
                  <div className="flex shrink-0 items-center gap-0.5">
                    {(obj.type === 'function' || obj.type === 'slider' || obj.type === 'surface3d' || obj.type === 'object3d') && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedId(isExpanded ? null : obj.id);
                        }}
                        className="rounded p-1 hover:bg-[var(--bg-hover)]"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteObject(obj.id);
                      }}
                      className="rounded p-1 opacity-60 transition-opacity hover:opacity-100 hover:bg-[var(--danger-soft)]"
                      style={{ color: 'var(--danger)' }}
                      title={t.properties.delete}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {/* Inline Slider Bar */}
                {obj.type === 'slider' && (
                  <div className="mt-2 px-1" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="range"
                      min={obj.min}
                      max={obj.max}
                      step={obj.step}
                      value={obj.value}
                      onChange={(e) => onUpdateObject(obj.id, { value: parseFloat(e.target.value) }, false)}
                      className="geo-slider w-full"
                      style={{ '--slider-color': obj.color } as React.CSSProperties}
                    />
                    <div className="mt-0.5 flex justify-between font-mono-math text-[9px]" style={{ color: 'var(--text-muted)' }}>
                      <span>{obj.min}</span>
                      <span>{obj.max}</span>
                    </div>
                    {isExpanded && (
                      <div className="mt-2 grid grid-cols-3 gap-1.5 border-t pt-2" style={{ borderColor: 'var(--border-subtle)' }}>
                        {(['min', 'max', 'step'] as const).map((field) => (
                          <label key={field} className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                            {t.sidebar[field]}
                            <input
                              type="number"
                              value={(obj as SliderObject)[field]}
                              step={field === 'step' ? 0.05 : 1}
                              onChange={(e) =>
                                onUpdateObject(obj.id, { [field]: parseFloat(e.target.value) || (field === 'step' ? 0.1 : 0) }, false)
                              }
                              className="font-mono-math mt-0.5 w-full rounded border px-1.5 py-0.5 text-[11px]"
                              style={{
                                background: 'var(--bg-app)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--text-primary)',
                              }}
                            />
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Expanded Function Calculus Options */}
                {obj.type === 'function' && (
                  <div className="mt-2 flex flex-wrap gap-1 px-0.5" onClick={(e) => e.stopPropagation()}>
                    {(
                      [
                        ['showDerivative', "f'(x)"],
                        ['showRoots', t.sidebar.roots],
                        ['showExtrema', t.sidebar.extrema],
                        ['showIntegral', '∫'],
                        ['showTangent', t.sidebar.tangent],
                      ] as const
                    ).map(([key, label]) => {
                      const active = (obj as FunctionObject)[key];
                      return (
                        <button
                          key={key}
                          onClick={() => onUpdateObject(obj.id, { [key]: !active }, true)}
                          className={`rounded-md border px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                            active
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                              : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:bg-[var(--bg-surface-muted)]'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}

                    {(obj.showRoots || obj.showIntegral || (isExpanded && obj.showTangent)) && (
                      <div className="mt-1.5 w-full space-y-1.5 border-t pt-1.5 text-[10px]" style={{ borderColor: 'var(--border-subtle)' }}>
                        {obj.showRoots && (
                          <div style={{ color: 'var(--text-secondary)' }}>
                            {t.sidebar.rootsLabel}:{' '}
                            <span className="font-mono-math font-semibold text-red-500">
                              {obj.roots && obj.roots.length > 0
                                ? obj.roots.map((r) => fmt(r, 2)).join(', ')
                                : t.sidebar.noRoots}
                            </span>
                          </div>
                        )}
                        {obj.showIntegral && (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span style={{ color: 'var(--text-muted)' }}>[</span>
                            <input
                              type="number"
                              step="0.5"
                              value={obj.integralFrom}
                              onChange={(e) => onUpdateObject(obj.id, { integralFrom: parseFloat(e.target.value) || 0 }, false)}
                              className="font-mono-math w-14 rounded border px-1 py-0.5 text-[10px]"
                              style={{ background: 'var(--bg-app)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                            />
                            <span style={{ color: 'var(--text-muted)' }}>,</span>
                            <input
                              type="number"
                              step="0.5"
                              value={obj.integralTo}
                              onChange={(e) => onUpdateObject(obj.id, { integralTo: parseFloat(e.target.value) || 0 }, false)}
                              className="font-mono-math w-14 rounded border px-1 py-0.5 text-[10px]"
                              style={{ background: 'var(--bg-app)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                            />
                            <span style={{ color: 'var(--text-muted)' }}>] =</span>
                            <span className="font-mono-math font-bold" style={{ color: obj.color }}>
                              {obj.integralValue !== null && obj.integralValue !== undefined
                                ? fmt(obj.integralValue, 3)
                                : t.sidebar.undef}
                            </span>
                          </div>
                        )}
                        {isExpanded && obj.showTangent && (
                          <div className="flex items-center gap-1.5">
                            <span style={{ color: 'var(--text-muted)' }}>{t.sidebar.tangentAt}</span>
                            <input
                              type="number"
                              step="0.2"
                              value={obj.tangentX}
                              onChange={(e) => onUpdateObject(obj.id, { tangentX: parseFloat(e.target.value) || 0 }, false)}
                              className="font-mono-math w-16 rounded border px-1 py-0.5 text-[10px]"
                              style={{ background: 'var(--bg-app)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Expanded 3D Surface controls */}
                {obj.type === 'surface3d' && isExpanded && (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 border-t pt-2" onClick={(e) => e.stopPropagation()} style={{ borderColor: 'var(--border-subtle)' }}>
                    <button
                      onClick={() => onUpdateObject(obj.id, { wireframe: !(obj as Surface3DObject).wireframe }, true)}
                      className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${
                        obj.wireframe
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {t.actions.wireframe}
                    </button>
                    <button
                      onClick={() =>
                        onUpdateObject(obj.id, { colorMode: obj.colorMode === 'gradient' ? 'solid' : 'gradient' }, true)
                      }
                      className="rounded-md border px-2 py-0.5 text-[10px] font-medium"
                      style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                    >
                      {obj.colorMode === 'gradient' ? t.actions.gradient : t.actions.solid}
                    </button>
                  </div>
                )}

                {/* Expanded 3D Solid controls */}
                {obj.type === 'object3d' && isExpanded && (
                  <div className="mt-2 grid grid-cols-3 gap-1.5 border-t pt-2" onClick={(e) => e.stopPropagation()} style={{ borderColor: 'var(--border-subtle)' }}>
                    {(['x', 'y', 'z'] as const).map((axis) => (
                      <label key={axis} className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {axis.toUpperCase()}
                        <input
                          type="number"
                          step="0.5"
                          value={obj[axis]}
                          onChange={(e) => onUpdateObject(obj.id, { [axis]: parseFloat(e.target.value) || 0 }, false)}
                          className="font-mono-math mt-0.5 w-full rounded border px-1.5 py-0.5 text-[11px]"
                          style={{ background: 'var(--bg-app)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
                        />
                      </label>
                    ))}
                    <label className="col-span-2 text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      {t.properties.opacity}
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={obj.opacity}
                        onChange={(e) => onUpdateObject(obj.id, { opacity: parseFloat(e.target.value) }, false)}
                        className="geo-slider mt-1 w-full"
                        style={{ '--slider-color': obj.color } as React.CSSProperties}
                      />
                    </label>
                    <button
                      onClick={() => onUpdateObject(obj.id, { wireframe: !obj.wireframe }, true)}
                      className={`self-end rounded border px-1.5 py-1 text-[10px] font-medium ${
                        obj.wireframe
                          ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                          : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      Wire
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
};
