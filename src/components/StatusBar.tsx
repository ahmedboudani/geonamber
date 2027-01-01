import React from 'react';
import { fmt, type Vec2 } from '../core/geometryEngine';
import type { Language, ToolId } from '../types/math';
import { TRANSLATIONS } from '../i18n/translations';

interface StatusBarProps {
  language: Language;
  activeTool: ToolId;
  stepHint: string | null;
  cursorWorld: Vec2;
  scale: number;
  snapToGrid: boolean;
  objectCount: number;
  onToggleSnap: () => void;
}

export const StatusBar: React.FC<StatusBarProps> = ({
  language,
  activeTool,
  stepHint,
  cursorWorld,
  scale,
  snapToGrid,
  objectCount,
  onToggleSnap,
}) => {
  const t = TRANSLATIONS[language];
  const zoomPct = Math.round((scale / 56) * 100);

  return (
    <footer
      className="safe-area-bottom flex min-h-7 shrink-0 items-center justify-between gap-3 border-t px-3 text-[11px]"
      style={{
        background: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
        color: 'var(--text-muted)',
      }}
    >
      <div className="flex items-center gap-2 min-w-0 truncate">
        <span
          className="rounded px-1.5 py-0.5 font-semibold shrink-0"
          style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
        >
          {t.tools[activeTool].name}
        </span>
        {stepHint && (
          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-semibold text-amber-600 dark:text-amber-400 shrink-0">
            {stepHint}
          </span>
        )}
        <span className="truncate hidden sm:inline">{t.tools[activeTool].hint}</span>
      </div>

      <div className="flex items-center gap-3 shrink-0 font-mono-math">
        <span>
          ({fmt(cursorWorld.x, 2)}, {fmt(cursorWorld.y, 2)})
        </span>
        <span className="hidden sm:inline">
          {t.status.zoom}: {zoomPct}%
        </span>
        <button
          onClick={onToggleSnap}
          className={`hidden md:inline rounded px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
            snapToGrid
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              : 'hover:bg-[var(--bg-surface-muted)]'
          }`}
        >
          {snapToGrid ? t.status.snapOn : t.status.snapOff}
        </button>
        <span className="hidden sm:inline">
          {objectCount} {t.status.objects}
        </span>
      </div>
    </footer>
  );
};
