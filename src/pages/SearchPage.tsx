import { useMemo, useState } from 'react';
import { Search, Settings2, Users, Wrench, Phone, MapPin, Hash } from 'lucide-react';
import { useData } from '../context/DataContext';
import {
  searchAdvanced,
  rangeToday,
  rangeYesterday,
  rangeLastDays,
  rangeSpecificDate,
  rangeFromTo,
  inRange,
  SORT_LABELS,
  FIELD_LABELS,
  type DateRange,
} from '../lib/smartSearch';
import { loadSearchOptions, saveSearchOptions, DATE_PRESET_LABELS, type SearchUiOptions } from '../lib/searchPrefs';
import { SearchSettingsSheet } from '../components/SearchSettingsSheet';
import { CallButton } from '../components/CallButton';
import { PageHeader } from '../components/PageHeader';
import { EmptyState } from '../components/StatusBadge';
import { FormShell } from '../components/FormShell';

function buildRange(o: SearchUiOptions): DateRange | undefined {
  switch (o.datePreset) {
    case 'today': return rangeToday();
    case 'yesterday': return rangeYesterday();
    case '7d': return rangeLastDays(7);
    case '30d': return rangeLastDays(30);
    case 'specific': return rangeSpecificDate(o.specificDate);
    case 'custom': return rangeFromTo(o.fromDate, o.toDate);
    default: return undefined;
  }
}

/** Short non-crowding summary of active non-default filters, e.g. «فلتر التاريخ نشط · ترتيب حسب الحي». */
function filterSummary(o: SearchUiOptions): string {
  const parts: string[] = [];
  if (o.datePreset !== 'all') parts.push(`فلتر التاريخ: ${DATE_PRESET_LABELS[o.datePreset]}`);
  if (o.fields.length > 0 && o.fields.length < Object.keys(FIELD_LABELS).length) {
    parts.push(`الحقول: ${o.fields.map((f) => FIELD_LABELS[f]).join('، ')}`);
  }
  if (o.sort !== 'newest') parts.push(`ترتيب ${SORT_LABELS[o.sort]}`);
  return parts.join(' · ');
}

export function SearchPage({ onOpenArea, onOpenPbo }: {
  onOpenArea: (areaId: string) => void;
  onOpenPbo: (pboId: string) => void;
}) {
  const { customers, faults, areas, pbos } = useData();
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState<SearchUiOptions>(() => loadSearchOptions());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(true);
  const [selectedCustomer, setSelectedCustomer] = useState<typeof customers[number] | null>(null);
  const [selectedFault, setSelectedFault] = useState<typeof faults[number] | null>(null);

  const range: DateRange | undefined = useMemo(() => buildRange(options), [options]);

  const results = useMemo(
    () => searchAdvanced(query, customers, faults, areas, pbos, { fields: options.fields, date: range, sort: options.sort }),
    [query, customers, faults, areas, pbos, options, range]
  );

  const suggestions = useMemo(() => {
    if (!query.trim()) return [];
    const items: { value: string; title: string; subtitle: string; action?: { type: 'area' | 'pbo'; id: string } }[] = [];
    const seen = new Set<string>();
    const add = (value: string, title: string, subtitle: string, action?: { type: 'area' | 'pbo'; id: string }) => {
      const key = value.trim().toLowerCase();
      if (!key || seen.has(key)) return;
      seen.add(key);
      items.push({ value, title, subtitle, action });
    };

    for (const hit of results.customers) {
      const c = hit.customer;
      add(c.name, c.name, 'عميل');
      if (c.phone) add(c.phone, c.phone, 'هاتف محمول · ' + c.name);
      const area = hit.area?.code ?? c.neighborhood;
      if (area) add(area, area, 'حي', hit.area ? { type: 'area', id: hit.area.id } : undefined);
      const pbo = hit.pbo?.number ?? c.pboNumber;
      if (pbo) add(pbo, 'PBO ' + pbo, 'صندوق توزيع · ' + c.name, hit.pbo ? { type: 'pbo', id: hit.pbo.id } : undefined);
    }

    for (const hit of results.faults) {
      const f = hit.fault;
      add(f.customerName, f.customerName, 'عميل لديه عطل');
      if (f.faultType) add(f.faultType, f.faultType, 'نوع العطل');
      const area = hit.area?.code;
      if (area) add(area, area, 'حي');
      const pbo = hit.pbo?.number ?? f.pboNumber;
      if (pbo) add(pbo, 'PBO ' + pbo, 'صندوق توزيع', hit.pbo ? { type: 'pbo', id: hit.pbo.id } : undefined);
    }
    return items.slice(0, 8);
  }, [query, results]);

  const stats = useMemo(() => {
    let created = 0;
    let registered = 0;
    for (const customer of customers) {
      if (inRange(customer.createdAt, range)) created += 1;
    }
    for (const fault of faults) {
      if (inRange(fault.date, range)) registered += 1;
    }
    return { created, registered };
  }, [customers, faults, range]);

  const hasDateWindow = options.datePreset !== 'all';
  const hasNonDefault = hasDateWindow || options.fields.length > 0 || options.sort !== 'newest';
  const rangeLabel =
    options.datePreset === 'specific'
      ? new Date(range!.from).toLocaleDateString('ar')
      : options.datePreset === 'custom'
        ? `${new Date(range!.from).toLocaleDateString('ar')} - ${new Date(range!.to).toLocaleDateString('ar')}`
        : DATE_PRESET_LABELS[options.datePreset];

  const applyOptions = (next: SearchUiOptions) => {
    setOptions(next);
    saveSearchOptions(next);
    setSettingsOpen(false);
  };

  return (
    <div className="animate-fade-up">
      <PageHeader title="البحث والإحصائيات" subtitle="محرك البحث الذكي" icon={Search} />

      {/* search bar + settings */}
      <div className="flex gap-2 mb-2">
        <div className="relative flex-1">
          <Search size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
          <input
            className="input !pr-10"
            placeholder="ابحث عن رقم، اسم، PBO، حي، عطل..."
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSuggestionsOpen(true); }}
          />
        </div>
        <button
          onClick={() => setSettingsOpen(true)}
          className="relative w-11 h-11 shrink-0 rounded-xl bg-navy-800 border border-navy-600/60 flex items-center justify-center text-cyan-400 hover:border-cyan-500/40 transition-colors"
          aria-label="إعدادات البحث"
        >
          <Settings2 size={19} />
          {hasNonDefault && (
            <span className="absolute -top-1 -left-1 w-3 h-3 rounded-full bg-cyan-400 border-2 border-navy-900" />
          )}
        </button>
      </div>

      {hasNonDefault && (
        <p className="text-[11px] text-gray-500 mb-3">{filterSummary(options)}</p>
      )}

      {query.trim() && suggestionsOpen && suggestions.length > 0 && (
        <div className="card mb-3 overflow-hidden divide-y divide-navy-700/70">
          {suggestions.map((item, index) => (
            <button
              key={item.value + '-' + index}
              type="button"
              onClick={() => {
                setQuery(item.value);
                setSuggestionsOpen(false);
                if (item.action?.type === 'area') onOpenArea(item.action.id);
                if (item.action?.type === 'pbo') onOpenPbo(item.action.id);
              }}
              className="w-full flex items-center justify-between gap-3 px-3 py-3 text-right hover:bg-navy-700/50 transition-colors"
            >
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-gray-100 truncate">{item.title}</span>
                <span className="block text-[10px] text-gray-500 mt-0.5">{item.subtitle}</span>
              </span>
              <Search size={14} className="shrink-0 text-cyan-400" />
            </button>
          ))}
        </div>
      )}

      {/* statistics header */}
      <div className="grid grid-cols-2 gap-2.5 mb-4">
        <div className="card p-3.5">
          <div className="flex items-center gap-2 mb-1.5">
            <Users size={15} className="text-cyan-400" />
            <span className="text-[11px] text-gray-400">العملاء {hasDateWindow ? `في ${rangeLabel}` : ''}</span>
          </div>
          <p className="text-2xl font-extrabold text-gray-100 tabular-nums">{stats.created}</p>
        </div>
        <div className="card p-3.5">
          <div className="flex items-center gap-2 mb-1.5">
            <Wrench size={15} className="text-orange-400" />
            <span className="text-[11px] text-gray-400">الأعطال {hasDateWindow ? `في ${rangeLabel}` : ''}</span>
          </div>
          <p className="text-2xl font-extrabold text-gray-100 tabular-nums">{stats.registered}</p>
        </div>
      </div>

      {/* results */}
      {results.customers.length === 0 && results.faults.length === 0 ? (
        <EmptyState
          icon={<Search size={26} />}
          title={query.trim() || hasDateWindow ? 'لا توجد نتائج' : 'ابدأ بالبحث'}
          subtitle={query || hasDateWindow ? 'لا توجد سجلات تطابق البحث أو الفترة المحددة' : 'اكتب كلمة أو رقماً، أو اختر فترة زمنية من الإعدادات'}
        />
      ) : (
        <div className="space-y-4">
          {results.customers.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-cyan-400 mb-2 flex items-center gap-1.5">
                <Users size={13} />
                العملاء ({results.customers.length})
              </h3>
              <div className="space-y-2.5">
                {results.customers.map((hit) => (
                  <div key={hit.customer.id} className="card p-4 cursor-pointer active:bg-navy-700/60" role="button" tabIndex={0} onClick={(e) => { if ((e.target as HTMLElement).closest("button")) return; setSelectedCustomer(hit.customer); }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setSelectedCustomer(hit.customer); }}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-gray-100 truncate">{hit.customer.name}</p>
                        <p className="text-[11px] text-gray-500 flex items-center gap-2 mt-0.5">
                          {(hit.area?.code ?? hit.customer.neighborhood) && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin size={11} />
                              <span dir="ltr">{hit.area?.code ?? hit.customer.neighborhood}</span>
                            </span>
                          )}
                          {(hit.pbo?.number ?? hit.customer.pboNumber) && (
                            <span className="inline-flex items-center gap-1 text-cyan-400">
                              <Hash size={11} />
                              PBO {hit.pbo?.number ?? hit.customer.pboNumber}
                            </span>
                          )}
                        </p>
                      </div>
                      {hit.customer.phone && <CallButton number={hit.customer.phone} label={hit.customer.name} />}
                    </div>
                    {hit.customer.phone && (
                      <p dir="ltr" className="text-xs font-bold text-emerald-400 mt-2" style={{ textAlign: 'right' }}>{hit.customer.phone}</p>
                    )}
                    {hit.labels.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1">
                        {hit.labels.map((l) => (
                          <span key={l} className="text-[10px] font-bold bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 rounded-lg px-2 py-0.5">
                            {l}
                          </span>
                        ))}
                      </div>
                    )}
                    {hit.matchedFaults.length > 0 && (
                      <p className="text-[11px] text-orange-400 mt-2 flex items-center gap-1">
                        <Wrench size={11} />
                        {hit.matchedFaults.length} عطل مرتبط
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {results.faults.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-orange-400 mb-2 flex items-center gap-1.5">
                <Wrench size={13} />
                الأعطال ({results.faults.length})
              </h3>
              <div className="space-y-2.5">
                {results.faults.map((hit) => {
                  const d = new Date(hit.fault.date);
                  return (
                    <div key={hit.fault.id} className="card p-4 cursor-pointer active:bg-navy-700/60" role="button" tabIndex={0} onClick={(e) => { if ((e.target as HTMLElement).closest("button")) return; setSelectedFault(hit.fault); }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") setSelectedFault(hit.fault); }}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-gray-100 truncate">{hit.fault.customerName}</p>
                          <p className="text-[11px] text-cyan-400 mt-0.5">{hit.fault.faultType}</p>
                        </div>
                        <span className="text-[10px] text-gray-500 shrink-0">{d.getDate()}/{d.getMonth() + 1}/{d.getFullYear()}</span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {hit.fault.phone2 && (
                          <div className="inline-flex items-center gap-2 bg-emerald-500/[0.07] border border-emerald-500/20 rounded-lg ps-2.5 pe-1.5 py-1">
                            <Phone size={12} className="text-emerald-400" />
                            <span dir="ltr" className="text-xs font-bold text-emerald-400">{hit.fault.phone2}</span>
                            <CallButton number={hit.fault.phone2} label={hit.fault.customerName} />
                          </div>
                        )}
                        {hit.fault.phone && (
                          <div className="inline-flex items-center gap-2 bg-sky-500/[0.07] border border-sky-500/20 rounded-lg ps-2.5 pe-1.5 py-1">
                            <Phone size={12} className="text-sky-300" />
                            <span dir="ltr" className="text-xs font-bold text-sky-300">{hit.fault.phone}</span>
                            <CallButton number={hit.fault.phone} label={hit.fault.customerName} />
                          </div>
                        )}
                        {(hit.area?.code ?? '') && (
                          <span className="text-[10px] font-bold text-gray-400 inline-flex items-center gap-1">
                            <MapPin size={10} />
                            <span dir="ltr">{hit.area!.code}</span>
                          </span>
                        )}
                        {(hit.pbo?.number ?? hit.fault.pboNumber) && (
                          <span className="text-[10px] font-bold text-cyan-300 inline-flex items-center gap-1">
                            <Hash size={10} />
                            PBO {hit.pbo?.number ?? hit.fault.pboNumber}
                          </span>
                        )}
                      </div>
                      {hit.labels.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1">
                          {hit.labels.map((l) => (
                            <span key={l} className="text-[10px] font-bold bg-orange-500/10 border border-orange-500/25 text-orange-300 rounded-lg px-2 py-0.5">
                              {l}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {selectedCustomer && (
        <FormShell
          title="ملف العميل"
          onClose={() => setSelectedCustomer(null)}
          actions={<button type="button" onClick={() => setSelectedCustomer(null)} className="btn-primary flex-1">إغلاق</button>}
        >
          <div className="card p-4 space-y-3">
            <h2 className="text-base font-bold text-gray-100">{selectedCustomer.name}</h2>
            <div><p className="text-[11px] text-gray-500">الهاتف المحمول</p><p dir="ltr" className="text-sm text-emerald-400">{selectedCustomer.phone || 'غير مسجل'}</p></div>
            <div><p className="text-[11px] text-gray-500">الهاتف الثابت</p><p dir="ltr" className="text-sm text-gray-200">{selectedCustomer.phone2 || 'غير مسجل'}</p></div>
            <div><p className="text-[11px] text-gray-500">الحي</p><p className="text-sm text-gray-200">{selectedCustomer.neighborhood || 'غير محدد'}</p></div>
            <div><p className="text-[11px] text-gray-500">العنوان</p><p className="text-sm text-gray-200">{selectedCustomer.address || 'غير مسجل'}</p></div>
            <div><p className="text-[11px] text-gray-500">رقم PBO</p><p className="text-sm text-cyan-300">{selectedCustomer.pboNumber || 'غير محدد'}</p></div>
            <div><p className="text-[11px] text-gray-500">رقم الخط</p><p className="text-sm text-gray-200">{selectedCustomer.lineNumber || 'غير مسجل'}</p></div>
            <div><p className="text-[11px] text-gray-500">ملاحظات العميل</p><p className="text-sm text-gray-200 whitespace-pre-wrap">{selectedCustomer.notes || 'لا توجد ملاحظات'}</p></div>
          </div>
          <p className="text-center text-[11px] text-gray-500">وضع العرض فقط — لا يمكن تعديل البيانات من هنا</p>
        </FormShell>
      )}

      {selectedFault && (
        <FormShell
          title="تفاصيل العطل"
          onClose={() => setSelectedFault(null)}
          actions={<button type="button" onClick={() => setSelectedFault(null)} className="btn-primary flex-1">إغلاق</button>}
        >
          <div className="card p-4 space-y-3">
            <h2 className="text-base font-bold text-gray-100">{selectedFault.customerName}</h2>
            <div><p className="text-[11px] text-gray-500">نوع العطل</p><p className="text-sm text-cyan-300">{selectedFault.faultType || 'غير محدد'}</p></div>
            <div><p className="text-[11px] text-gray-500">الوصف</p><p className="text-sm text-gray-200 whitespace-pre-wrap">{selectedFault.description || 'لا يوجد وصف'}</p></div>
            <div><p className="text-[11px] text-gray-500">الهاتف الثابت</p><p dir="ltr" className="text-sm text-emerald-400">{selectedFault.phone2 || 'غير مسجل'}</p></div>
            <div><p className="text-[11px] text-gray-500">الهاتف المحمول</p><p dir="ltr" className="text-sm text-sky-300">{selectedFault.phone || 'غير مسجل'}</p></div>
            <div><p className="text-[11px] text-gray-500">العنوان</p><p className="text-sm text-gray-200">{selectedFault.address || 'غير مسجل'}</p></div>
            <div><p className="text-[11px] text-gray-500">رقم PBO</p><p className="text-sm text-cyan-300">{selectedFault.pboNumber || 'غير محدد'}</p></div>
            <div><p className="text-[11px] text-gray-500">الحالة</p><p className="text-sm text-gray-200">{selectedFault.status === 'completed' ? 'مكتمل' : selectedFault.status === 'in_progress' ? 'قيد المعالجة' : 'معلق'}</p></div>
            <div><p className="text-[11px] text-gray-500">الملاحظات الفنية</p><p className="text-sm text-gray-200 whitespace-pre-wrap">{selectedFault.notes || 'لا توجد ملاحظات'}</p></div>
          </div>
          <p className="text-center text-[11px] text-gray-500">وضع العرض فقط — لا يمكن تعديل بيانات العطل من هنا</p>
        </FormShell>
      )}

      <SearchSettingsSheet
        open={settingsOpen}
        options={options}
        onApply={applyOptions}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  );
}
