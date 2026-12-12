import { useState } from 'react';
import { Save } from 'lucide-react';
import { FormShell } from '../components/FormShell';
import { PhotoPicker } from '../components/PhotoPicker';
import { saveNeighborhood } from '../lib/repo';
import type { Neighborhood, Photo } from '../lib/types';

interface NeighborhoodFormPageProps {
  initial?: Neighborhood | null;
  onClose: () => void;
  onSaved: () => void;
}

type FormState = {
  name: string;
  pboInfo: string;
  cableInfo: string;
  commonFaults: string;
  notes: string;
  photos: Photo[];
};

export function NeighborhoodFormPage({ initial, onClose, onSaved }: NeighborhoodFormPageProps) {
  const [form, setForm] = useState<FormState>({
    name: initial?.name ?? '',
    pboInfo: initial?.pboInfo ?? '',
    cableInfo: initial?.cableInfo ?? '',
    commonFaults: initial?.commonFaults ?? '',
    notes: initial?.notes ?? '',
    photos: initial?.photos ?? [],
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (key: keyof FormState) => (value: string | Photo[]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = async () => {
    if (!form.name.trim()) {
      setError('اسم الحي مطلوب');
      return;
    }
    setSaving(true);
    await saveNeighborhood({
      ...form,
      name: form.name.trim(),
      pboInfo: form.pboInfo.trim(),
      cableInfo: form.cableInfo.trim(),
      commonFaults: form.commonFaults.trim(),
      notes: form.notes.trim(),
      ...(initial ? { id: initial.id, createdAt: initial.createdAt } : {}),
    });
    setSaving(false);
    onSaved();
  };

  return (
    <FormShell
      title={initial ? 'تعديل بيانات الحي' : 'إضافة حي جديد'}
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
        <label className="label">اسم الحي *</label>
        <input className="input" value={form.name} onChange={(e) => set('name')(e.target.value)} placeholder="مثال: حي النخيل" />
        {error && <p className="text-[11px] text-red-400 mt-1">{error}</p>}
      </div>
      <div>
        <label className="label">معلومات PBO</label>
        <textarea className="input min-h-[70px] resize-none" value={form.pboInfo} onChange={(e) => set('pboInfo')(e.target.value)} placeholder="أرقام صناديق PBO، عدد المنافذ، المناطق المشمولة..." />
      </div>
      <div>
        <label className="label">معلومات الكابلات والأزواج</label>
        <textarea className="input min-h-[70px] resize-none" value={form.cableInfo} onChange={(e) => set('cableInfo')(e.target.value)} placeholder="أنواع الكابلات، السعة، الأزواج المستعملة..." />
      </div>
      <div>
        <label className="label">الأعطال الشائعة</label>
        <textarea className="input min-h-[70px] resize-none" value={form.commonFaults} onChange={(e) => set('commonFaults')(e.target.value)} placeholder="أعطال متكررة في هذا الحي..." />
      </div>
      <div>
        <label className="label">ملاحظات فنية</label>
        <textarea className="input min-h-[70px] resize-none" value={form.notes} onChange={(e) => set('notes')(e.target.value)} placeholder="أي ملاحظات فنية أخرى..." />
      </div>
      <PhotoPicker photos={form.photos} onChange={set('photos')} label="صور الحي" />
    </FormShell>
  );
}
