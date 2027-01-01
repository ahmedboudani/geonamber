import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  ChevronDown,
  Columns2,
  Download,
  FileImage,
  FileJson,
  FolderOpen,
  Grid3x3,
  HelpCircle,
  Languages,
  Magnet,
  Moon,
  Move,
  PanelLeft,
  Redo2,
  RotateCcw,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import type { Language, PresetDefinition, Theme, ViewMode } from '../types/math';
import { TRANSLATIONS } from '../i18n/translations';
import { PRESETS } from '../core/presets';

interface HeaderBarProps {
  language: Language;
  theme: Theme;
  viewMode: ViewMode;
  canUndo: boolean;
  canRedo: boolean;
  showGrid: boolean;
  showAxes: boolean;
  snapToGrid: boolean;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onViewModeChange: (m: ViewMode) => void;
  onUndo: () => void;
  onRedo: () => void;
  onResetView: () => void;
  onToggleGrid: () => void;
  onToggleAxes: () => void;
  onToggleSnap: () => void;
  onClearAll: () => void;
  onLoadPreset: (preset: PresetDefinition) => void;
  onSaveJson: () => void;
  onLoadJsonFile: (file: File) => void;
  onExportPng: () => void;
  onExportSvg: () => void;
  onOpenHelp: () => void;
  onToggleTheme: () => void;
  onToggleLanguage: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  language,
  theme,
  viewMode,
  canUndo,
  canRedo,
  showGrid,
  showAxes,
  snapToGrid,
  sidebarOpen,
  onToggleSidebar,
  onViewModeChange,
  onUndo,
  onRedo,
  onResetView,
  onToggleGrid,
  onToggleAxes,
  onToggleSnap,
  onClearAll,
  onLoadPreset,
  onSaveJson,
  onLoadJsonFile,
  onExportPng,
  onExportSvg,
  onOpenHelp,
  onToggleTheme,
  onToggleLanguage,
}) => {
  const t = TRANSLATIONS[language];
  const [openMenu, setOpenMenu] = useState<'presets' | 'export' | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, []);

  const iconBtn =
    'flex h-8 w-8 items-center justify-center rounded-lg transition-colors hover:bg-[var(--bg-hover)] disabled:opacity-35 disabled:pointer-events-none text-[var(--text-secondary)]';
  const toggleBtn = (active: boolean) =>
    `flex h-8 items-center justify-center gap-1 rounded-lg px-2 text-xs font-medium transition-colors ${
      active
        ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] border border-[var(--accent)]/30'
        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] border border-transparent'
    }`;

  return (
    <header
      ref={menuRef}
      className="safe-area-top flex min-h-12 shrink-0 items-center justify-between gap-2 border-b px-3 z-30"
      style={{
        background: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {/* Left: Brand + Sidebar toggle */}
      <div className="flex items-center gap-2 min-w-0">
        <button
          onClick={onToggleSidebar}
          className={toggleBtn(sidebarOpen)}
          title={t.sidebar.title}
          aria-label={t.sidebar.title}
        >
          <PanelLeft size={16} />
        </button>

        <div className="flex items-center gap-2 select-none">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white font-bold shadow-sm"
            style={{ background: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)' }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <circle cx="12" cy="12" r="8" strokeOpacity="0.9" />
              <polygon points="12,4 19,17 5,17" fill="currentColor" fillOpacity="0.22" />
              <circle cx="12" cy="4" r="1.8" fill="currentColor" />
              <circle cx="19" cy="17" r="1.8" fill="currentColor" />
              <circle cx="5" cy="17" r="1.8" fill="currentColor" />
            </svg>
          </div>
          <div className="hidden sm:flex flex-col leading-tight">
            <span className="text-sm font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              {t.appName}
            </span>
            <span className="text-[10px] font-medium" style={{ color: 'var(--text-muted)' }}>
              {t.appTagline}
            </span>
          </div>
        </div>

        <div className="mx-1 hidden h-5 w-px md:block" style={{ background: 'var(--border-subtle)' }} />

        {/* View Mode Switcher */}
        <div
          className="hidden md:flex items-center rounded-lg p-0.5"
          style={{ background: 'var(--bg-surface-muted)', border: '1px solid var(--border-subtle)' }}
        >
          {(
            [
              { id: '2d', icon: Square, label: t.views.v2d },
              { id: 'split', icon: Columns2, label: t.views.split },
              { id: '3d', icon: Box, label: t.views.v3d },
            ] as const
          ).map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              onClick={() => onViewModeChange(id)}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all ${
                viewMode === id
                  ? 'bg-[var(--bg-surface)] text-[var(--accent-text)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon size={13} />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1">
        {/* Undo / Redo */}
        <button onClick={onUndo} disabled={!canUndo} className={iconBtn} title={`${t.actions.undo} (Ctrl+Z)`}>
          <Undo2 size={16} />
        </button>
        <button onClick={onRedo} disabled={!canRedo} className={iconBtn} title={`${t.actions.redo} (Ctrl+Y)`}>
          <Redo2 size={16} />
        </button>

        <div className="mx-1 hidden h-5 w-px lg:block" style={{ background: 'var(--border-subtle)' }} />

        {/* Canvas display toggles */}
        <div className="hidden lg:flex items-center gap-1">
          <button onClick={onToggleGrid} className={toggleBtn(showGrid)} title={t.actions.grid}>
            <Grid3x3 size={14} />
          </button>
          <button onClick={onToggleAxes} className={toggleBtn(showAxes)} title={t.actions.axes}>
            <Move size={14} />
          </button>
          <button onClick={onToggleSnap} className={toggleBtn(snapToGrid)} title={t.actions.snap}>
            <Magnet size={14} />
          </button>
          <button onClick={onResetView} className={iconBtn} title={t.actions.resetView}>
            <RotateCcw size={15} />
          </button>
        </div>

        <div className="mx-1 h-5 w-px" style={{ background: 'var(--border-subtle)' }} />

        {/* Presets dropdown */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'presets' ? null : 'presets')}
            className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors hover:bg-[var(--bg-hover)]"
            style={{ color: 'var(--text-primary)' }}
          >
            <Sparkles size={14} className="text-amber-500" />
            <span className="hidden sm:inline">{t.actions.presets}</span>
            <ChevronDown size={13} />
          </button>
          {openMenu === 'presets' && (
            <div
              className="absolute top-10 end-0 w-72 rounded-xl border p-1.5 shadow-xl z-50"
              style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
            >
              {PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  onClick={() => {
                    onLoadPreset(preset);
                    setOpenMenu(null);
                  }}
                  className="flex w-full flex-col items-start rounded-lg px-3 py-2 text-start transition-colors hover:bg-[var(--bg-surface-muted)]"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {language === 'ar' ? preset.titleAr : preset.titleEn}
                    </span>
                    <span
                      className="rounded px-1.5 py-0.5 text-[10px] font-medium uppercase"
                      style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                    >
                      {preset.recommendedView}
                    </span>
                  </div>
                  <span className="mt-0.5 text-[11px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                    {language === 'ar' ? preset.descAr : preset.descEn}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Save / Export dropdown */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'export' ? null : 'export')}
            className="flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-white transition-opacity hover:opacity-92 shadow-sm"
            style={{ background: 'var(--accent)' }}
          >
            <Download size={14} />
            <span className="hidden sm:inline">{t.actions.export}</span>
            <ChevronDown size={13} />
          </button>
          {openMenu === 'export' && (
            <div
              className="absolute top-10 end-0 w-56 rounded-xl border p-1.5 shadow-xl z-50"
              style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
            >
              <button
                onClick={() => {
                  onSaveJson();
                  setOpenMenu(null);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium hover:bg-[var(--bg-surface-muted)]"
                style={{ color: 'var(--text-primary)' }}
              >
                <FileJson size={15} className="text-blue-500" />
                <span>{t.actions.saveJson}</span>
              </button>
              <button
                onClick={() => {
                  fileInputRef.current?.click();
                  setOpenMenu(null);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium hover:bg-[var(--bg-surface-muted)]"
                style={{ color: 'var(--text-primary)' }}
              >
                <FolderOpen size={15} className="text-emerald-500" />
                <span>{t.actions.loadJson}</span>
              </button>
              <div className="my-1 h-px" style={{ background: 'var(--border-subtle)' }} />
              <button
                onClick={() => {
                  onExportPng();
                  setOpenMenu(null);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium hover:bg-[var(--bg-surface-muted)]"
                style={{ color: 'var(--text-primary)' }}
              >
                <FileImage size={15} className="text-violet-500" />
                <span>{t.actions.exportPng}</span>
              </button>
              <button
                onClick={() => {
                  onExportSvg();
                  setOpenMenu(null);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium hover:bg-[var(--bg-surface-muted)]"
                style={{ color: 'var(--text-primary)' }}
              >
                <Upload size={15} className="text-amber-500" />
                <span>{t.actions.exportSvg}</span>
              </button>
            </div>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onLoadJsonFile(file);
              e.target.value = '';
            }}
          />
        </div>

        {/* Clear All */}
        <button onClick={onClearAll} className={iconBtn} title={t.actions.clearAll}>
          <Trash2 size={15} />
        </button>

        {/* Help */}
        <button onClick={onOpenHelp} className={iconBtn} title={t.actions.help}>
          <HelpCircle size={16} />
        </button>

        {/* Theme Toggle */}
        <button
          onClick={onToggleTheme}
          className={iconBtn}
          title={theme === 'dark' ? t.actions.themeLight : t.actions.themeDark}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        {/* Language Toggle */}
        <button
          onClick={onToggleLanguage}
          className="flex h-8 items-center gap-1 rounded-lg border px-2 text-xs font-semibold transition-colors hover:bg-[var(--bg-hover)]"
          style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
          title="Switch Language / تغيير اللغة"
        >
          <Languages size={14} />
          <span>{language === 'ar' ? 'EN' : 'ع'}</span>
        </button>
      </div>
    </header>
  );
};
