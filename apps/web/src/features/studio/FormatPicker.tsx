import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Layers } from 'lucide-react';
import { PopoverClose } from '@/components/ui/Popover';
import {
  CATEGORIES,
  FORMATS,
  PLATFORMS,
  displayRatio,
  formatsFor,
  type FormatCategory,
  type FormatPreset,
  type SocialPlatform,
} from '@/lib/formats';
import { cn } from '@/lib/cn';

export function FormatPicker({
  value,
  onSelect,
}: {
  value: FormatPreset;
  onSelect: (f: FormatPreset) => void;
}) {
  const { t } = useTranslation();
  const [category, setCategory] = useState<FormatCategory>(value.category);
  const [platform, setPlatform] = useState<SocialPlatform>(value.platform ?? 'instagram');

  const list = formatsFor(category, platform);

  return (
    <div className="flex flex-col gap-3">
      {/* Category */}
      <div className="grid grid-cols-4 gap-1 rounded-md border border-border bg-surface-2 p-0.5">
        {CATEGORIES.map((c) => {
          const Icon = c.icon;
          const selected = c.id === category;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={cn(
                'flex flex-col items-center gap-1 rounded-[8px] px-1 py-2 text-[0.6875rem] font-medium outline-none transition-colors',
                'focus-visible:ring-2 focus-visible:ring-ring',
                selected ? 'bg-elevated text-ink-strong shadow-[var(--shadow-sm)]' : 'text-muted hover:text-ink',
              )}
            >
              <Icon className="size-4" />
              {t(`format.category.${c.id}`)}
            </button>
          );
        })}
      </div>

      {/* Platform (social only) */}
      {category === 'social' && (
        <div className="flex flex-wrap gap-1.5">
          {PLATFORMS.filter((p) => FORMATS.some((f) => f.platform === p.id)).map((p) => {
            const Icon = p.icon;
            const selected = p.id === platform;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPlatform(p.id)}
                aria-pressed={selected}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium outline-none transition-colors',
                  'focus-visible:ring-2 focus-visible:ring-ring',
                  selected
                    ? 'border-transparent text-on-primary'
                    : 'border-border text-muted hover:border-border-strong hover:text-ink',
                )}
                style={selected ? { background: `oklch(0.58 0.12 ${p.hue})` } : undefined}
              >
                <Icon className="size-3.5" />
                {p.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Formats */}
      <div className="grid max-h-72 grid-cols-2 gap-2 overflow-y-auto pe-0.5">
        {list.map((f) => {
          const selected = f.id === value.id;
          const r = displayRatio(f);
          return (
            <PopoverClose asChild key={f.id}>
              <button
                type="button"
                onClick={() => onSelect(f)}
                className={cn(
                  'group flex items-center gap-2.5 rounded-md border p-2 text-start outline-none transition-colors',
                  'focus-visible:ring-2 focus-visible:ring-ring',
                  selected
                    ? 'border-primary bg-primary-wash'
                    : 'border-border bg-surface hover:border-border-strong hover:bg-surface-2',
                )}
              >
                <span className="grid size-9 shrink-0 place-items-center rounded bg-surface-2">
                  <span
                    className={cn('rounded-[2px]', selected ? 'bg-primary' : 'bg-border-strong')}
                    style={{
                      aspectRatio: `${f.w} / ${f.h}`,
                      width: f.w >= f.h ? 22 : 'auto',
                      height: f.h > f.w ? 22 : 'auto',
                    }}
                  />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="flex items-center gap-1 truncate text-xs font-medium text-ink">
                    {t(`format.name.${f.nameKey}`)}
                    {f.carousel && <Layers className="size-3 text-primary-text" />}
                  </span>
                  <span className="font-mono text-[0.625rem] text-muted" dir="ltr">
                    {f.w} × {f.h}
                    <span className="ms-1 text-faint">· {r.w}:{r.h}</span>
                  </span>
                </span>
              </button>
            </PopoverClose>
          );
        })}
      </div>
    </div>
  );
}
