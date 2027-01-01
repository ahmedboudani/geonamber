import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Circle,
  Compass,
  Crosshair,
  Dot,
  FlipHorizontal2,
  Hexagon,
  Minus,
  MousePointer2,
  MoveDiagonal,
  Pentagon,
  RotateCw,
  Ruler,
  SlidersHorizontal,
  Spline,
  Trash2,
  Triangle,
  Type,
  Waves,
  ChevronDown,
  GitCommitHorizontal,
  GitMerge,
  SquareEqual,
  type LucideIcon,
} from 'lucide-react';
import type { Language, ToolId } from '../types/math';
import { TRANSLATIONS } from '../i18n/translations';

interface ToolGroup {
  id: string;
  labelKey: keyof typeof TRANSLATIONS.en.categories;
  tools: Array<{ id: ToolId; icon: LucideIcon }>;
}

const TOOL_GROUPS: ToolGroup[] = [
  {
    id: 'select',
    labelKey: 'select',
    tools: [{ id: 'move', icon: MousePointer2 }],
  },
  {
    id: 'points',
    labelKey: 'points',
    tools: [
      { id: 'point', icon: Dot },
      { id: 'midpoint', icon: GitCommitHorizontal },
      { id: 'intersect', icon: Crosshair },
    ],
  },
  {
    id: 'lines',
    labelKey: 'lines',
    tools: [
      { id: 'segment', icon: Minus },
      { id: 'line', icon: MoveDiagonal },
      { id: 'ray', icon: ArrowRight },
      { id: 'vector', icon: Waves },
      { id: 'perpendicular', icon: SquareEqual },
      { id: 'parallel', icon: GitMerge },
      { id: 'perpBisector', icon: Ruler },
      { id: 'angleBisector', icon: Compass },
    ],
  },
  {
    id: 'circles',
    labelKey: 'circles',
    tools: [
      { id: 'circleCenterPoint', icon: Circle },
      { id: 'circleCenterRadius', icon: Compass },
      { id: 'arc', icon: Spline },
      { id: 'tangent', icon: MoveDiagonal },
    ],
  },
  {
    id: 'polygons',
    labelKey: 'polygons',
    tools: [
      { id: 'polygon', icon: Pentagon },
      { id: 'regularPolygon', icon: Hexagon },
    ],
  },
  {
    id: 'measure',
    labelKey: 'measure',
    tools: [
      { id: 'angle', icon: Triangle },
      { id: 'distance', icon: Ruler },
      { id: 'area', icon: Hexagon },
    ],
  },
  {
    id: 'transform',
    labelKey: 'transform',
    tools: [
      { id: 'reflectLine', icon: FlipHorizontal2 },
      { id: 'reflectPoint', icon: Crosshair },
      { id: 'rotate', icon: RotateCw },
      { id: 'translate', icon: ArrowRight },
    ],
  },
  {
    id: 'more',
    labelKey: 'more',
    tools: [
      { id: 'slider', icon: SlidersHorizontal },
      { id: 'text', icon: Type },
      { id: 'delete', icon: Trash2 },
    ],
  },
];

interface ToolRibbonProps {
  activeTool: ToolId;
  language: Language;
  onSelectTool: (tool: ToolId) => void;
}

export const ToolRibbon: React.FC<ToolRibbonProps> = ({ activeTool, language, onSelectTool }) => {
  const t = TRANSLATIONS[language];
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [menuPos, setMenuPos] = useState<{ top: number; left?: number; right?: number }>({ top: 94 });
  const [lastToolByGroup, setLastToolByGroup] = useState<Record<string, ToolId>>(() => {
    const map: Record<string, ToolId> = {};
    for (const g of TOOL_GROUPS) map[g.id] = g.tools[0].id;
    return map;
  });
  const ribbonRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ribbonRef.current && !ribbonRef.current.contains(e.target as Node)) {
        setOpenGroup(null);
      }
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, []);

  const toggleGroupMenu = (groupId: string, anchorEl: HTMLElement) => {
    if (openGroup === groupId) {
      setOpenGroup(null);
      return;
    }
    const rect = anchorEl.getBoundingClientRect();
    const top = rect.bottom + 6;
    if (language === 'ar') {
      const right = Math.max(8, Math.min(window.innerWidth - 220, window.innerWidth - rect.right));
      setMenuPos({ top, right });
    } else {
      const left = Math.max(8, Math.min(window.innerWidth - 220, rect.left));
      setMenuPos({ top, left });
    }
    setOpenGroup(groupId);
  };

  const handlePickTool = (groupId: string, toolId: ToolId) => {
    setLastToolByGroup((prev) => ({ ...prev, [groupId]: toolId }));
    onSelectTool(toolId);
    setOpenGroup(null);
  };

  return (
    <div
      ref={ribbonRef}
      className="flex h-12 shrink-0 items-center gap-1.5 overflow-x-auto border-b px-3 z-20"
      style={{
        background: 'var(--bg-surface)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      {TOOL_GROUPS.map((group) => {
        const activeInGroup = group.tools.find((item) => item.id === activeTool);
        const displayId = activeInGroup?.id ?? lastToolByGroup[group.id] ?? group.tools[0].id;
        const displayItem = group.tools.find((item) => item.id === displayId) ?? group.tools[0];
        const Icon = displayItem.icon;
        const isActive = Boolean(activeInGroup);
        const hasSub = group.tools.length > 1;

        return (
          <div key={group.id} className="relative flex items-center shrink-0">
            <button
              onClick={(e) => {
                if (isActive && hasSub) {
                  toggleGroupMenu(group.id, e.currentTarget);
                } else {
                  onSelectTool(displayItem.id);
                  if (!hasSub) setOpenGroup(null);
                }
              }}
              className={`flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-all border ${
                isActive
                  ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] border-[var(--accent)]/40 shadow-xs'
                  : 'border-transparent text-[var(--text-secondary)] hover:bg-[var(--bg-surface-muted)] hover:text-[var(--text-primary)]'
              }`}
              title={t.tools[displayItem.id].name}
            >
              <Icon size={17} />
              <span className="hidden xl:inline whitespace-nowrap">{t.categories[group.labelKey]}</span>
              {hasSub && (
                <ChevronDown
                  size={12}
                  className="opacity-65"
                  onClick={(e) => {
                    e.stopPropagation();
                    const btn = e.currentTarget.closest('button') ?? e.currentTarget;
                    toggleGroupMenu(group.id, btn as HTMLElement);
                  }}
                />
              )}
            </button>

            {hasSub && openGroup === group.id && (
              <div
                className="fixed min-w-[215px] rounded-xl border p-1.5 shadow-xl z-50"
                style={{
                  background: 'var(--bg-surface)',
                  borderColor: 'var(--border-strong)',
                  top: `${menuPos.top}px`,
                  ...(menuPos.left !== undefined ? { left: `${menuPos.left}px` } : {}),
                  ...(menuPos.right !== undefined ? { right: `${menuPos.right}px` } : {}),
                }}
              >
                {group.tools.map((sub) => {
                  const SubIcon = sub.icon;
                  const subActive = activeTool === sub.id;
                  return (
                    <button
                      key={sub.id}
                      onClick={() => handlePickTool(group.id, sub.id)}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-xs transition-colors ${
                        subActive
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-text)] font-semibold'
                          : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-muted)]'
                      }`}
                    >
                      <SubIcon size={16} />
                      <span>{t.tools[sub.id].name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
