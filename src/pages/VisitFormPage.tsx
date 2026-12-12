import { useState } from 'react';
import { Save } from 'lucide-react';
import { FormShell } from '../components/FormShell';
import { useData } from '../context/DataContext';
import { saveVisit, today } from '../lib/repo';
import type { Visit, VisitStatus } from '../lib/types';

interface VisitFormPageProps {
  initial?: Visit | null;
  onClose: () => void;
  onSaved: () => void;
}

type FormState = {
  customerId: string;
  customerName: string;
  address: string;
  phone: string;
  notes: string;
};

export function VisitFormPage({ initial, onClose, onSaved }: VisitFormPageProps) {
  const { customers } = useData();
  const [form, setForm] = useState<FormState>({
    customerId: initial?.customerId ?? '',
    customerName: initial?.customerName ?? '',
    address: initial?.address ?? '',
    phone: initial?.phone ?? '',
    notes: initial?.notes ?? '',
  });
  const [status, setStatus] = useState<VisitStatus>(initial?.status ?? 'pending');
  const [date, setDate] = useState(initial?.date ?? today());
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (key: keyof FormState) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  const pickCustomer = (id: string) => {
    const c = customers.find((x) => x.id === id);
    if (c) {
      setForm((f) => ({ ...f, customerId: c.id, customerName: c.name, address: c.address, phone: c.phone }));
    } else {
      setForm((f) => ({ ...f, customerId: '' }));
    }
  };

  const submit = async () => {
    if (!form.customerName.trim()) {
      setError('اسم العميل مطلوب');
      return;
    }
    setSaving(true);
    await saveVisit({
      ...form,
      customerName: form.customerName.trim(),
      status,
      date,
      ...(initial ? { id: initial.id, createdAt: initial.createdAt } : {}),
    });
    setSaving(false);
    onSaved();
  };

  return (
    <FormShell
      title={initial ? 'تعديل الزيارة' : 'زيارة جديدة'}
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
        <input className="input" value={form.customerName} onChange={(e) => set('customerName')(e.target.value)} />
        {error && <p className="text-[11px] text-red-400 mt-1">{error}</p>}
      </div>
      <div>
        <label className="label">رقم الهاتف</label>
        <input className="input" type="tel" dir="ltr" style={{ textAlign: 'right' }} value={form.phone} onChange={(e) => set('phone')(e.target.value)} />
      </div>
      <div>
        <label className="label">العنوان</label>
        <input className="input" value={form.address} onChange={(e) => set('address')(e.target.value)} />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="label">تاريخ الزيارة</label>
          <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div>
          <label className="label">الحالة</label>
          <div className="grid grid-cols-2 gap-2">
            {(['pending', 'completed'] as VisitStatus[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={`text-xs font-bold rounded-xl py-2.5 border transition-colors ${
                  status === s
                    ? s === 'completed'
                      ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                      : 'bg-orange-500/20 border-orange-500/50 text-orange-300'
                    : 'bg-navy-700/60 border-navy-600 text-gray-400'
                }`}
              >
                {s === 'pending' ? 'قيد الانتظار' : 'تمت'}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div>
        <label className="label">ملاحظات</label>
        <textarea className="input min-h-[70px] resize-none" value={form.notes} onChange={(e) => set('notes')(e.target.value)} placeholder="ملاحظات الزيارة..." />
      </div>
    </FormShell>
  );
}
