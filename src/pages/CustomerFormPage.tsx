import { useState } from 'react';
import { Save } from 'lucide-react';
import { FormShell } from '../components/FormShell';
import { PhotoPicker } from '../components/PhotoPicker';
import { saveCustomer } from '../lib/repo';
import type { Customer, Photo } from '../lib/types';

interface CustomerFormPageProps {
  initial?: Customer | null;
  onClose: () => void;
  onSaved: () => void;
}

type FormState = {
  name: string;
  phone: string;
  phone2: string;
  neighborhood: string;
  address: string;
  pboNumber: string;
  lineNumber: string;
  notes: string;
  photos: Photo[];
};

export function CustomerFormPage({ initial, onClose, onSaved }: CustomerFormPageProps) {
  const [form, setForm] = useState<FormState>({
    name: initial?.name ?? '',
    phone: initial?.phone ?? '',
    phone2: initial?.phone2 ?? '',
    neighborhood: initial?.neighborhood ?? '',
    address: initial?.address ?? '',
    pboNumber: initial?.pboNumber ?? '',
    lineNumber: initial?.lineNumber ?? '',
    notes: initial?.notes ?? '',
    photos: initial?.photos ?? [],
  });
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [saving, setSaving] = useState(false);

  const set = (key: keyof FormState) => (value: string | Photo[]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = async () => {
    const next: typeof errors = {};
    if (!form.name.trim()) next.name = 'اسم العميل مطلوب';
    if (!form.phone.trim()) next.phone = 'رقم الهاتف المحمول مطلوب';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    await saveCustomer({
      ...form,
      name: form.name.trim(),
      phone: form.phone.trim(),
      phone2: form.phone2.trim(),
      neighborhood: form.neighborhood.trim(),
      address: form.address.trim(),
      pboNumber: form.pboNumber.trim(),
      lineNumber: form.lineNumber.trim(),
      notes: form.notes.trim(),
      ...(initial ? { id: initial.id, createdAt: initial.createdAt } : {}),
    });
    setSaving(false);
    onSaved();
  };

  const err = (key: keyof FormState) =>
    errors[key] ? <p className="text-[11px] text-red-400 mt-1">{errors[key]}</p> : null;

  return (
    <FormShell
      title={initial ? 'تعديل بيانات العميل' : 'إضافة عميل جديد'}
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
        <label className="label">اسم العميل الكامل *</label>
        <input className="input" value={form.name} onChange={(e) => set('name')(e.target.value)} placeholder="مثال: محمد أحمد" />
        {err('name')}
      </div>
      <div>
        <label className="label">رقم الهاتف المحمول *</label>
        <input className="input" type="tel" inputMode="tel" dir="ltr" style={{ textAlign: 'right' }} value={form.phone} onChange={(e) => set('phone')(e.target.value)} placeholder="05XXXXXXXX" />
        {err('phone')}
      </div>
      <div>
        <label className="label">رقم الهاتف الأرضي</label>
        <input className="input" type="tel" inputMode="tel" dir="ltr" style={{ textAlign: 'right' }} value={form.phone2} onChange={(e) => set('phone2')(e.target.value)} placeholder="اختياري" />
      </div>
      <div>
        <label className="label">الحي</label>
        <input className="input" value={form.neighborhood} onChange={(e) => set('neighborhood')(e.target.value)} placeholder="اسم الحي" />
      </div>
      <div>
        <label className="label">العنوان الكامل</label>
        <textarea className="input min-h-[70px] resize-none" value={form.address} onChange={(e) => set('address')(e.target.value)} placeholder="الشارع، رقم المنزل، علامة مميزة..." />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <div>
          <label className="label">رقم PBO</label>
          <input className="input" value={form.pboNumber} onChange={(e) => set('pboNumber')(e.target.value)} placeholder="PBO-..." />
        </div>
        <div>
          <label className="label">رقم خط العميل</label>
          <input className="input" inputMode="numeric" value={form.lineNumber} onChange={(e) => set('lineNumber')(e.target.value)} placeholder="الخط" />
        </div>
      </div>
      <div>
        <label className="label">ملاحظات</label>
        <textarea className="input min-h-[70px] resize-none" value={form.notes} onChange={(e) => set('notes')(e.target.value)} placeholder="ملاحظات إضافية..." />
      </div>
      <PhotoPicker photos={form.photos} onChange={set('photos')} label="صورة العميل (اختياري)" />
    </FormShell>
  );
}
