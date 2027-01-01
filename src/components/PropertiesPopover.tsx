import React from 'react';
import { Lock, Trash2, Unlock, X } from 'lucide-react';
import { MATH_PALETTE, type GeoObject, type Language, type StrokeStyle } from '../types/math';
import { TRANSLATIONS } from '../i18n/translations';

interface PropertiesPopoverProps {
  object: GeoObject;
  language: Language;
  onUpdate: (patch: Partial<GeoObject>) => void;
  onDelete: () => void;
  onClose: () => void;
}

export const PropertiesPopover: React.FC<PropertiesPopoverProps> = ({
  object,
  language,
  onUpdate,
  onDelete,
  onClose,
}) => {
  const t = TRANSLATIONS[language];
  const isShape =
    object.type === 'line' ||
    object.type === 'segment' ||
    object.type === 'ray' ||
    object.type === 'vector' ||
    object.type === 'circle' ||
    object.type === 'arc' ||
    object.type === 'polygon' ||
    object.type === 'function';

  return (
    <div
      className="fixed bottom-10 end-4 z-40 w-64 rounded-xl border p-3 shadow-2xl backdrop-blur-md"
      style={{
        background: 'var(--bg-surface)',
        borderColor: 'var(--border-strong)',
      }}
    >
      <div className="mb-2.5 flex items-center justify-between border-b pb-2" style={{ borderColor: 'var(--border-subtle)' }}>
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: object.color }} />
          <span className="truncate text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
            {t.properties.title}: <span className="font-mono-math">{object.name}</span>
          </span>
        </div>
        <button onClick={onClose} className="rounded p-1 hover:bg-[var(--bg-surface-muted)]" style={{ color: 'var(--text-muted)' }}>
          <X size={14} />
        </button>
      </div>

      {/* Color swatches */}
      <div className="mb-2.5">
        <div className="mb-1 text-[10px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>
          {t.properties.color}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {MATH_PALETTE.map((hex) => (
            <button
              key={hex}
              onClick={() => onUpdate({ color: hex })}
              className={`h-5 w-5 rounded-full border-2 transition-transform hover:scale-110 ${
                object.color === hex ? 'border-[var(--text-primary)] scale-110' : 'border-transparent'
              }`}
              style={{ background: hex }}
            />
          ))}
        </div>
      </div>

      {/* Name */}
      <div className="mb-2.5">
        <label className="mb-1 block text-[10px] font-semibold uppercase" style={{ color: 'var(--text-muted)' }}>
          {t.properties.name}
        </label>
        <input
          type="text"
          value={object.name}
          onChange={(e) => onUpdate({ name: e.target.value })}
          className="font-mono-math w-full rounded-lg border px-2 py-1 text-xs outline-none focus:border-[var(--accent)]"
          style={{
            background: 'var(--bg-app)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-primary)',
          }}
        />
      </div>

      {/* Stroke width & style */}
      {isShape && (
        <>
          <div className="mb-2">
            <div className="mb-1 flex justify-between text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
              <span>{t.properties.strokeWidth}</span>
              <span className="font-mono-math">{object.strokeWidth}px</span>
            </div>
            <input
              type="range"
              min={1}
              max={6}
              step={0.5}
              value={object.strokeWidth}
              onChange={(e) => onUpdate({ strokeWidth: parseFloat(e.target.value) })}
              className="geo-slider w-full"
              style={{ '--slider-color': object.color } as React.CSSProperties}
            />
          </div>

          <div className="mb-2.5 grid grid-cols-3 gap-1">
            {(['solid', 'dashed', 'dotted'] as StrokeStyle[]).map((st) => (
              <button
                key={st}
                onClick={() => onUpdate({ strokeStyle: st })}
                className={`rounded-md border py-1 text-[10px] font-medium transition-colors ${
                  object.strokeStyle === st
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)]'
                }`}
              >
                {t.properties[st]}
              </button>
            ))}
          </div>
        </>
      )}

      {/* Toggles */}
      <div className="mb-2.5 flex flex-wrap gap-1.5">
        <button
          onClick={() => onUpdate({ showLabel: !object.showLabel })}
          className={`rounded-md border px-2 py-1 text-[10px] font-medium ${
            object.showLabel
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
              : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
          }`}
        >
          {t.properties.showLabel}
        </button>
        <button
          onClick={() => onUpdate({ showValue: !object.showValue })}
          className={`rounded-md border px-2 py-1 text-[10px] font-medium ${
            object.showValue
              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent-text)]'
              : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
          }`}
        >
          {t.properties.showValue}
        </button>
      </div>

      {/* Footer actions */}
      <div className="flex items-center justify-between gap-2 border-t pt-2" style={{ borderColor: 'var(--border-subtle)' }}>
        <button
          onClick={() => onUpdate({ locked: !object.locked })}
          className="flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium hover:bg-[var(--bg-surface-muted)]"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
        >
          {object.locked ? <Lock size={12} /> : <Unlock size={12} />}
          <span>{t.properties.lock}</span>
        </button>
        <button
          onClick={onDelete}
          className="flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium transition-colors hover:bg-[var(--danger-soft)]"
          style={{ color: 'var(--danger)' }}
        >
          <Trash2 size={12} />
          <span>{t.properties.delete}</span>
        </button>
      </div>
    </div>
  );
};
