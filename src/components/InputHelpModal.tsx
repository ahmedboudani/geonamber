import React from 'react';
import { X } from 'lucide-react';
import type { Language } from '../types/math';
import { TRANSLATIONS } from '../i18n/translations';

interface InputHelpModalProps {
  language: Language;
  onClose: () => void;
  onInsertExample: (expr: string) => void;
}

const EXAMPLES = [
  { expr: 'f(x) = x^2 - 4', ar: 'دالة تربيعية', en: 'Quadratic function' },
  { expr: 'a*sin(x) + cos(x)', ar: 'دالة مثلثية بمعامل منزلق', en: 'Trig function with slider parameter' },
  { expr: 'A = (2, 3)', ar: 'نقطة في المستوى 2D', en: '2D point coordinates' },
  { expr: 'P = (1, 2, 3)', ar: 'نقطة ثلاثية الأبعاد', en: '3D point coordinates' },
  { expr: 'a = 1.5', ar: 'منزلق متغير جديد', en: 'New parameter slider' },
  { expr: 'z = sin(x)*cos(y)', ar: 'سطح ثلاثي الأبعاد', en: '3D parametric surface' },
  { expr: 'z = 0.25*(x^2 - y^2)', ar: 'سطح سرج حصان 3D', en: '3D hyperbolic paraboloid' },
  { expr: 'circle(A, 3)', ar: 'دائرة بمركز ونصف قطر', en: 'Circle by center & radius' },
  { expr: 'segment(A, B)', ar: 'قطعة مستقيمة بين نقطتين', en: 'Segment between two points' },
  { expr: 'midpoint(A, B)', ar: 'منتصف قطعة بين نقطتين', en: 'Midpoint of two points' },
  { expr: 'distance(A, B)', ar: 'المسافة الديناميكية بين نقطتين', en: 'Live distance measurement' },
];

const SHORTCUTS = [
  { key: 'V / Esc', ar: 'أداة التحريك والتحديد', en: 'Move / Select tool' },
  { key: 'P', ar: 'أداة النقطة', en: 'Point tool' },
  { key: 'S', ar: 'أداة القطعة المستقيمة', en: 'Segment tool' },
  { key: 'L', ar: 'أداة المستقيم', en: 'Line tool' },
  { key: 'C', ar: 'أداة الدائرة', en: 'Circle tool' },
  { key: 'Ctrl + Z', ar: 'تراجع', en: 'Undo' },
  { key: 'Ctrl + Y', ar: 'إعادة', en: 'Redo' },
  { key: 'Delete', ar: 'حذف العنصر المحدد', en: 'Delete selected object' },
];

export const InputHelpModal: React.FC<InputHelpModalProps> = ({ language, onClose, onInsertExample }) => {
  const t = TRANSLATIONS[language];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border p-5 shadow-2xl"
        style={{ background: 'var(--bg-surface)', borderColor: 'var(--border-strong)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
          <div>
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              {t.dialogs.helpTitle}
            </h2>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
              {t.dialogs.helpSubtitle}
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 hover:bg-[var(--bg-surface-muted)]"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X size={18} />
          </button>
        </div>

        <h3 className="mt-4 mb-2 text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>
          {t.dialogs.examplesHeading}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {EXAMPLES.map((item) => (
            <button
              key={item.expr}
              onClick={() => {
                onInsertExample(item.expr);
                onClose();
              }}
              className="flex flex-col items-start rounded-lg border px-3 py-2 text-start transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <code className="font-mono-math text-xs font-semibold" style={{ color: 'var(--accent-text)' }}>
                {item.expr}
              </code>
              <span className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {language === 'ar' ? item.ar : item.en}
              </span>
            </button>
          ))}
        </div>

        <h3 className="mt-5 mb-2 text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>
          {t.dialogs.shortcutsHeading}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {SHORTCUTS.map((sc) => (
            <div
              key={sc.key}
              className="flex items-center justify-between rounded-lg border px-3 py-1.5 text-xs"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <span style={{ color: 'var(--text-secondary)' }}>{language === 'ar' ? sc.ar : sc.en}</span>
              <kbd
                className="font-mono-math rounded border px-1.5 py-0.5 text-[10px] font-semibold"
                style={{
                  background: 'var(--bg-surface-muted)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              >
                {sc.key}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
