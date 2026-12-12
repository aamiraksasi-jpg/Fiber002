import { useEffect, useState } from 'react';
import { Check, RotateCcw, SlidersHorizontal, CalendarDays, ArrowUpDown, X } from 'lucide-react';
import {
  ALL_FIELD_KEYS,
  FIELD_LABELS,
  SORT_LABELS,
  type SearchFieldKey,
  type SortKey,
} from '../lib/smartSearch';
import {
  DATE_PRESET_LABELS,
  DEFAULT_SEARCH_OPTIONS,
  type DatePresetKey,
  type SearchUiOptions,
} from '../lib/searchPrefs';

interface SearchSettingsSheetProps {
  open: boolean;
  options: SearchUiOptions;
  onApply: (options: SearchUiOptions) => void;
  onClose: () => void;
}

const ALL_DATE_PRESETS: DatePresetKey[] = ['all', 'today', 'yesterday', '7d', '30d', 'specific', 'custom'];
const ALL_SORT_KEYS: SortKey[] = ['newest', 'oldest', 'area', 'pbo', 'name'];

function SectionHeader({ icon: Icon, title, hint }: { icon: typeof SlidersHorizontal; title: string; hint?: string }) {
  return (
    <div className="flex items-center gap-2 mb-2.5">
      <Icon size={14} className="text-cyan-400 shrink-0" />
      <h3 className="text-xs font-bold text-gray-200">{title}</h3>
      {hint && <span className="text-[10px] text-gray-500 mr-auto">{hint}</span>}
    </div>
  );
}

/** Bottom sheet holding all search options: fields, date filter and sort. Draft state applies on «تطبيق». */
export function SearchSettingsSheet({ open, options, onApply, onClose }: SearchSettingsSheetProps) {
  const [draft, setDraft] = useState<SearchUiOptions>(options);

  useEffect(() => {
    if (open) setDraft(options);
  }, [open, options]);

  if (!open) return null;

  const toggleField = (f: SearchFieldKey) =>
    setDraft((d) => ({
      ...d,
      fields: d.fields.includes(f) ? d.fields.filter((x) => x !== f) : [...d.fields, f],
    }));

  const chip = (active: boolean) =>
    `text-xs font-bold rounded-lg px-3 py-2 border whitespace-nowrap transition-colors ${
      active
        ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
        : 'bg-navy-900/60 border-navy-600/60 text-gray-400'
    }`;

  const row = (active: boolean) =>
    `w-full flex items-center justify-between rounded-xl px-3.5 py-3 border transition-colors ${
      active
        ? 'bg-cyan-500/10 border-cyan-500/40 text-cyan-300'
        : 'bg-navy-900/60 border-navy-600/60 text-gray-300'
    }`;

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <button type="button" aria-label="إغلاق إعدادات البحث" className="absolute inset-0 bg-black/20" onClick={onClose} />
      <div className="relative bg-navy-850 border border-navy-600/70 w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl animate-scale-in shadow-2xl max-h-[min(88dvh,760px)] flex flex-col mb-[env(safe-area-inset-bottom)] sm:mb-0 overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-navy-600/60 flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-base font-bold text-gray-100">إعدادات البحث</h2>
            <p className="text-[11px] text-gray-500 mt-0.5">الحقول، الفلترة الزمنية، وترتيب النتائج</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-gray-500 hover:text-gray-200 hover:bg-navy-700 transition-colors"
            aria-label="إغلاق"
          >
            <X size={17} />
          </button>
        </div>

        <div className="px-4 sm:px-5 py-4 space-y-5 overflow-y-auto overscroll-contain min-h-0">
          {/* 1 — search fields */}
          <section>
            <SectionHeader icon={SlidersHorizontal} title="حقول البحث" hint={draft.fields.length === 0 ? 'جميع الحقول' : `${draft.fields.length} حقل`} />
            <div className="space-y-1.5">
              {ALL_FIELD_KEYS.map((key) => {
                const active = draft.fields.includes(key);
                return (
                  <button key={key} onClick={() => toggleField(key)} className={row(active)}>
                    <span className="text-sm font-bold">{FIELD_LABELS[key]}</span>
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                        active ? 'bg-cyan-500 border-cyan-400 text-navy-950' : 'border-navy-600 bg-navy-800'
                      }`}
                    >
                      {active && <Check size={13} strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2 mt-2">
              <button
                onClick={() => setDraft((d) => ({ ...d, fields: [...ALL_FIELD_KEYS] }))}
                className="btn-ghost flex-1 text-[11px] !py-2"
              >
                تحديد الكل
              </button>
              <button
                onClick={() => setDraft((d) => ({ ...d, fields: [] }))}
                className="btn-ghost flex-1 text-[11px] !py-2"
              >
                إلغاء الكل
              </button>
              <button
                onClick={() => setDraft((d) => ({ ...d, fields: DEFAULT_SEARCH_OPTIONS.fields }))}
                className="btn-ghost flex-1 text-[11px] !py-2"
              >
                <RotateCcw size={12} />
                الافتراضي
              </button>
            </div>
          </section>

          {/* 2 — date filter */}
          <section>
            <SectionHeader icon={CalendarDays} title="الفلترة حسب التاريخ" />
            <div className="flex flex-wrap gap-1.5">
              {ALL_DATE_PRESETS.map((key) => (
                <button
                  key={key}
                  onClick={() => setDraft((d) => ({ ...d, datePreset: key }))}
                  className={chip(draft.datePreset === key)}
                >
                  {DATE_PRESET_LABELS[key]}
                </button>
              ))}
            </div>
            {draft.datePreset === 'specific' && (
              <div className="mt-2.5">
                <label className="label">التاريخ المحدد</label>
                <input
                  type="date"
                  className="input"
                  value={draft.specificDate}
                  onChange={(e) => setDraft((d) => ({ ...d, specificDate: e.target.value }))}
                />
              </div>
            )}
            {draft.datePreset === 'custom' && (
              <div className="grid grid-cols-2 gap-2.5 mt-2.5">
                <div>
                  <label className="label">من تاريخ</label>
                  <input
                    type="date"
                    className="input"
                    value={draft.fromDate}
                    onChange={(e) => setDraft((d) => ({ ...d, fromDate: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="label">إلى تاريخ</label>
                  <input
                    type="date"
                    className="input"
                    value={draft.toDate}
                    onChange={(e) => setDraft((d) => ({ ...d, toDate: e.target.value }))}
                  />
                </div>
              </div>
            )}
          </section>

          {/* 3 — sort */}
          <section>
            <SectionHeader icon={ArrowUpDown} title="ترتيب النتائج" />
            <div className="space-y-1.5">
              {ALL_SORT_KEYS.map((key) => {
                const active = draft.sort === key;
                return (
                  <button
                    key={key}
                    onClick={() => setDraft((d) => ({ ...d, sort: key }))}
                    className={row(active)}
                    role="radio"
                    aria-checked={active}
                  >
                    <span className="text-sm font-bold">{SORT_LABELS[key]}</span>
                    <span
                      className={`w-4.5 h-4.5 rounded-full border-[4px] transition-colors ${
                        active ? 'border-cyan-400 bg-cyan-500/30' : 'border-navy-600 bg-navy-800'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <div className="px-5 py-4 border-t border-navy-600/60 flex gap-2.5 pb-[calc(1rem+env(safe-area-inset-bottom))] shrink-0">
          <button
            onClick={() => setDraft({ ...DEFAULT_SEARCH_OPTIONS })}
            className="btn-ghost flex-1 text-xs"
          >
            <RotateCcw size={14} />
            إعادة ضبط
          </button>
          <button onClick={() => onApply(draft)} className="btn-primary flex-1">تطبيق</button>
        </div>
      </div>
    </div>
  );
}
