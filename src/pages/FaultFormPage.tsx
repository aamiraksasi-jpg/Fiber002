import { useState, useMemo, useRef, useEffect } from 'react';
import { Save, Plus, Pencil, Trash2, Settings2, MapPin, ChevronDown } from 'lucide-react';
import { FormShell } from '../components/FormShell';
import { PhotoPicker } from '../components/PhotoPicker';
import { useData } from '../context/DataContext';
import { saveFault, saveFaultType, deleteFaultType } from '../lib/repo';
import type { Fault, FaultStatus, Photo } from '../lib/types';

interface FaultFormPageProps {
  initial?: Fault | null;
  onClose: () => void;
  onSaved: () => void;
}

type FormState = {
  customerId: string;
  customerName: string;
  address: string;
  phone: string;
  pboNumber: string;
  faultType: string;
  description: string;
  notes: string;
  photos: Photo[];
  areaId: string;
  pboId: string;
};

const STATUS_OPTIONS: { value: FaultStatus; label: string }[] = [
  { value: 'pending', label: 'قيد الانتظار' },
  { value: 'in_progress', label: 'جاري العمل' },
  { value: 'completed', label: 'مكتمل' },
];

function TypeManagerInline() {
  const { faultTypes, refresh } = useData();
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const add = async () => {
    if (!name.trim()) return;
    await saveFaultType(name.trim());
    setName('');
    await refresh();
  };

  return (
    <div className="mt-3 bg-navy-900/70 border border-navy-600/60 rounded-2xl p-3.5">
      <p className="text-xs font-bold text-gray-300 mb-2.5 flex items-center gap-1.5">
        <Settings2 size={14} className="text-cyan-400" />
        إدارة أنواع الأعطال
      </p>
      <div className="flex gap-2 mb-2.5">
        <input
          className="input flex-1"
          placeholder="اسم النوع الجديد..."
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
        />
        <button onClick={add} className="btn-primary !px-4">
          <Plus size={16} />
        </button>
      </div>
      <div className="space-y-1.5">
        {faultTypes.map((t) =>
          editingId === t.id ? (
            <div key={t.id} className="flex gap-2">
              <input className="input flex-1" value={editName} onChange={(e) => setEditName(e.target.value)} autoFocus />
              <button
                onClick={async () => {
                  if (editName.trim()) await saveFaultType(editName.trim(), t.id);
                  setEditingId(null);
                  await refresh();
                }}
                className="btn-primary !px-3 text-xs"
              >
                حفظ
              </button>
              <button onClick={() => setEditingId(null)} className="btn-ghost !px-3 text-xs">إلغاء</button>
            </div>
          ) : (
            <div key={t.id} className="flex items-center justify-between bg-navy-800/80 border border-navy-600/60 rounded-xl px-3 py-2">
              <span className="text-sm text-gray-200">{t.name}</span>
              <div className="flex gap-1">
                <button
                  onClick={() => { setEditingId(t.id); setEditName(t.name); }}
                  className="p-1.5 text-cyan-400 hover:bg-navy-700 rounded-lg transition-colors"
                  aria-label="تعديل"
                >
                  <Pencil size={14} />
                </button>
                <button
                  onClick={async () => {
                    await deleteFaultType(t.id);
                    await refresh();
                  }}
                  className="p-1.5 text-red-400 hover:bg-navy-700 rounded-lg transition-colors"
                  aria-label="حذف"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}

export function FaultFormPage({ initial, onClose, onSaved }: FaultFormPageProps) {
  const { customers, faultTypes, areas, pbos } = useData();
  const [form, setForm] = useState<FormState>({
    customerId: initial?.customerId ?? '',
    customerName: initial?.customerName ?? '',
    address: initial?.address ?? '',
    phone: initial?.phone ?? '',
    pboNumber: initial?.pboNumber ?? '',
    faultType: initial?.faultType ?? '',
    description: initial?.description ?? '',
    notes: initial?.notes ?? '',
    photos: initial?.photos ?? [],
    areaId: initial?.areaId ?? '',
    pboId: initial?.pboId ?? '',
  });
  const [areaQuery, setAreaQuery] = useState('');
  const [areaFocused, setAreaFocused] = useState(false);
  const areaBlurTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (areaBlurTimer.current) clearTimeout(areaBlurTimer.current); }, []);

  const selectedArea = areas.find((a) => a.id === form.areaId);
  const areaPbos = useMemo(
    () => pbos.filter((p) => p.areaId === form.areaId)
      .sort((a, b) => a.number.localeCompare(b.number, 'en', { numeric: true })),
    [pbos, form.areaId]
  );
  const areaSuggestions = useMemo(() => {
    const q = areaQuery.trim().toLowerCase();
    if (!q) return areas;
    return areas.filter((a) => a.code.toLowerCase().startsWith(q));
  }, [areas, areaQuery]);
  const [status, setStatus] = useState<FaultStatus>(initial?.status ?? 'pending');
  const [dateStr, setDateStr] = useState(() => {
    const d = initial ? new Date(initial.date) : new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  });
  const [timeStr, setTimeStr] = useState(() => {
    const d = initial ? new Date(initial.date) : new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  });
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [saving, setSaving] = useState(false);

  const set = (key: keyof FormState) => (value: string | Photo[]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const pickCustomer = (id: string) => {
    const c = customers.find((x) => x.id === id);
    if (c) {
      const custPbo = pbos.find((p) => p.id === (c.pboId ?? ''));
      setForm((f) => ({
        ...f,
        customerId: c.id,
        customerName: c.name,
        address: c.address,
        phone: c.phone,
        pboNumber: c.pboNumber,
        areaId: custPbo?.areaId ?? f.areaId,
        pboId: c.pboId && custPbo ? c.pboId : f.pboId,
      }));
    } else {
      setForm((f) => ({ ...f, customerId: '' }));
    }
  };

  const selectedPbo = pbos.find((p) => p.id === form.pboId);

  const pickArea = (id: string) => {
    setForm((f) => ({ ...f, areaId: id, pboId: '', pboNumber: '' }));
  };

  const submit = async () => {
    const next: typeof errors = {};
    if (!form.customerName.trim()) next.customerName = 'اسم العميل مطلوب';
    if (!form.faultType.trim()) next.faultType = 'نوع العطل مطلوب';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    const date = new Date(`${dateStr}T${timeStr || '00:00'}`).getTime();
    await saveFault(
      {
        ...form,
        customerName: form.customerName.trim(),
        faultType: form.faultType.trim(),
        status,
        date: Number.isNaN(date) ? Date.now() : date,
        areaId: form.areaId || undefined,
        pboId: form.pboId || undefined,
        pboNumber: selectedPbo?.number ?? form.pboNumber,
        ...(initial ? { id: initial.id, createdAt: initial.createdAt } : {}),
      }
    );
    setSaving(false);
    onSaved();
  };

  const err = (key: keyof FormState) =>
    errors[key] ? <p className="text-[11px] text-red-400 mt-1">{errors[key]}</p> : null;

  return (
    <FormShell
      title={initial ? 'تعديل العطل' : 'تسجيل عطل جديد'}
      onClose={onClose}
      actions={
        <>
          <button onClick={submit} disabled={saving} className="btn-primary flex-1">
            <Save size={16} />
            {saving ? 'جارٍ الحفظ...' : 'حفظ'}
          </button>
          <button onClick={onClose} className="btn-ghost flex-1">إلغاء</button>
        </>
      }
    >
      <div>
        <label className="label">اختر عميلاً مسجلاً</label>
        <select className="input" value={form.customerId} onChange={(e) => pickCustomer(e.target.value)}>
          <option value="">— إدخال يدوي —</option>
          {customers.map((c) => (
            <option key={c.id} value={c.id}>{c.name} {c.neighborhood ? `- ${c.neighborhood}` : ''}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="label">اسم العميل *</label>
        <input className="input" value={form.customerName} onChange={(e) => set('customerName')(e.target.value)} placeholder="اسم العميل" />
        {err('customerName')}
      </div>
      <div className="relative">
        <label className="label">الحي</label>
        {selectedArea && (
          <span className="absolute top-0 left-0 text-[11px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 rounded-lg px-2 py-1">
            محدد: {selectedArea.code}
          </span>
        )}
        <input
          className="input"
          dir="ltr"
          style={{ textAlign: 'right' }}
          value={areaQuery}
          onChange={(e) => setAreaQuery(e.target.value)}
          onFocus={() => setAreaFocused(true)}
          onBlur={() => {
            areaBlurTimer.current = setTimeout(() => setAreaFocused(false), 150);
          }}
          placeholder="اكتب حرفاً أو أكثر... Z / MA / GAD"
        />
        {areaFocused && areaSuggestions.length > 0 && (
          <div className="absolute z-10 inset-x-0 mt-1.5 bg-navy-850 border border-cyan-500/30 rounded-xl shadow-2xl overflow-hidden max-h-52 overflow-y-auto">
            {areaSuggestions.map((a) => (
              <button
                key={a.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  pickArea(a.id);
                  setAreaQuery(a.code);
                  setAreaFocused(false);
                }}
                className={`w-full px-4 py-2.5 text-sm font-bold text-right transition-colors ${
                  form.areaId === a.id ? 'bg-cyan-500/15 text-cyan-300' : 'text-gray-200 hover:bg-navy-700'
                }`}
              >
                <span dir="ltr">{a.code}</span>
              </button>
            ))}
          </div>
        )}
        {areaFocused && areaQuery.trim() !== '' && areaSuggestions.length === 0 && (
          <p className="mt-1.5 text-[11px] text-orange-400">
            لا يوجد حي بهذا الاختصار. أضفه من صفحة "الأحياء وعلب PBO".
          </p>
        )}
      </div>
      <div className="relative">
        <label className="label">علبة PBO {form.areaId ? '' : '(اختر الحي أولاً)'}</label>
        <div className="relative">
          <select
            className="input appearance-none pl-9"
            value={form.pboId}
            onChange={(e) => {
              const p = pbos.find((x) => x.id === e.target.value);
              setForm((f) => ({ ...f, pboId: e.target.value, pboNumber: p?.number ?? '' }));
            }}
            disabled={!form.areaId}
          >
            <option value="">— بدون PBO —</option>
            {areaPbos.map((p) => (
              <option key={p.id} value={p.id}>PBO {p.number} ({p.capacity} منفذ)</option>
            ))}
          </select>
          <ChevronDown size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
        </div>
        {form.pboId && selectedPbo && (
          <p className="text-[11px] text-emerald-400 mt-1.5 flex items-center gap-1">
            <MapPin size={12} />
            سيتم ربط العطل بـ PBO {selectedPbo.number} في حي {selectedArea?.code}
          </p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="label">رقم الهاتف</label>
          <input className="input" type="tel" dir="ltr" style={{ textAlign: 'right' }} value={form.phone} onChange={(e) => set('phone')(e.target.value)} />
        </div>
        <div>
          <label className="label">رقم PBO (نصي)</label>
          <input className="input" value={form.pboNumber} onChange={(e) => set('pboNumber')(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="label">العنوان</label>
        <input className="input" value={form.address} onChange={(e) => set('address')(e.target.value)} placeholder="عنوان العطل" />
      </div>
      <div>
        <label className="label">نوع العطل *</label>
        <div className="flex flex-wrap gap-1.5">
          {faultTypes.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => set('faultType')(t.name)}
              className={`text-xs font-bold rounded-lg px-2.5 py-1.5 border transition-colors ${
                form.faultType === t.name
                  ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                  : 'bg-navy-700/60 border-navy-600 text-gray-400'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>
        {err('faultType')}
        <TypeManagerInline />
      </div>
      <div>
        <label className="label">وصف العطل</label>
        <textarea className="input min-h-[70px] resize-none" value={form.description} onChange={(e) => set('description')(e.target.value)} placeholder="تفاصيل العطل..." />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="label">التاريخ</label>
          <input className="input" type="date" value={dateStr} onChange={(e) => setDateStr(e.target.value)} />
        </div>
        <div>
          <label className="label">الوقت</label>
          <input className="input" type="time" value={timeStr} onChange={(e) => setTimeStr(e.target.value)} />
        </div>
      </div>
      <div>
        <label className="label">حالة الإصلاح</label>
        <div className="grid grid-cols-3 gap-2">
          {STATUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setStatus(opt.value)}
              className={`text-xs font-bold rounded-xl py-2.5 border transition-colors ${
                status === opt.value
                  ? opt.value === 'completed'
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                    : opt.value === 'in_progress'
                      ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                      : 'bg-orange-500/20 border-orange-500/50 text-orange-300'
                  : 'bg-navy-700/60 border-navy-600 text-gray-400'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
      <PhotoPicker photos={form.photos} onChange={set('photos')} label="صور العطل أو التدخل" />
      <div>
        <label className="label">ملاحظات الفني</label>
        <textarea className="input min-h-[70px] resize-none" value={form.notes} onChange={(e) => set('notes')(e.target.value)} placeholder="ملاحظات فنية..." />
      </div>
    </FormShell>
  );
}
