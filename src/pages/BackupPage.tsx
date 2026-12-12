import { useRef, useState } from 'react';
import { DatabaseBackup, Download, Upload, ShieldCheck, TriangleAlert } from 'lucide-react';
import { useData } from '../context/DataContext';
import { exportBackup, restoreBackup } from '../lib/repo';
import { PageHeader } from '../components/PageHeader';

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function BackupPage() {
  const { refresh, customers, faults, visits, neighborhoods, faultTypes, areas, pbos } = useData();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmRestore, setConfirmRestore] = useState<File | null>(null);

  const handleExport = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const blob = await exportBackup();
      const d = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const name = `fibernexa-backup-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
      download(blob, name);
      setMessage({ type: 'success', text: 'تم تصدير النسخة الاحتياطية بنجاح، تحقق من مجلد التنزيلات.' });
    } catch {
      setMessage({ type: 'error', text: 'فشل تصدير النسخة الاحتياطية. حاول مرة أخرى.' });
    }
    setBusy(false);
  };

  const handleRestore = async (file: File) => {
    setBusy(true);
    setMessage(null);
    try {
      await restoreBackup(file);
      await refresh();
      setMessage({ type: 'success', text: 'تم استيراد البيانات بنجاح واستبدال البيانات الحالية.' });
    } catch {
      setMessage({ type: 'error', text: 'فشل الاستيراد. تأكد من أن الملف ملف نسخة احتياطية صحيح من FiberNexa.' });
    }
    setBusy(false);
    setConfirmRestore(null);
  };

  const totalRecords = customers.length + faults.length + visits.length + neighborhoods.length + faultTypes.length + areas.length + pbos.length;

  return (
    <div className="animate-fade-up">
      <PageHeader title="النسخ الاحتياطي والاستعادة" subtitle="حماية بياناتك" icon={DatabaseBackup} />

      {message && (
        <div
          className={`card p-4 mb-4 flex items-start gap-3 ${
            message.type === 'success' ? 'border-emerald-500/40' : 'border-red-500/40'
          }`}
        >
          {message.type === 'success' ? (
            <ShieldCheck size={20} className="text-emerald-400 shrink-0 mt-0.5" />
          ) : (
            <TriangleAlert size={20} className="text-red-400 shrink-0 mt-0.5" />
          )}
          <p className="text-sm text-gray-200 leading-relaxed">{message.text}</p>
        </div>
      )}

      <div className="card p-4 mb-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
            <DatabaseBackup size={19} />
          </div>
          <div>
            <p className="text-sm font-bold text-gray-100">البيانات الحالية</p>
            <p className="text-[11px] text-gray-500">{totalRecords} سجل مخزّن محلياً على هذا الجهاز</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-[11px]">
          <div className="bg-navy-900/60 rounded-xl px-3 py-2 flex justify-between">
            <span className="text-gray-500">العملاء</span>
            <span className="font-bold text-gray-200 tabular-nums">{customers.length}</span>
          </div>
          <div className="bg-navy-900/60 rounded-xl px-3 py-2 flex justify-between">
            <span className="text-gray-500">الأعطال</span>
            <span className="font-bold text-gray-200 tabular-nums">{faults.length}</span>
          </div>
          <div className="bg-navy-900/60 rounded-xl px-3 py-2 flex justify-between">
            <span className="text-gray-500">الزيارات</span>
            <span className="font-bold text-gray-200 tabular-nums">{visits.length}</span>
          </div>
          <div className="bg-navy-900/60 rounded-xl px-3 py-2 flex justify-between">
            <span className="text-gray-500">الأحياء</span>
            <span className="font-bold text-gray-200 tabular-nums">{neighborhoods.length}</span>
          </div>
          <div className="bg-navy-900/60 rounded-xl px-3 py-2 flex justify-between">
            <span className="text-gray-500">اختصارات الأحياء</span>
            <span className="font-bold text-gray-200 tabular-nums">{areas.length}</span>
          </div>
          <div className="bg-navy-900/60 rounded-xl px-3 py-2 flex justify-between">
            <span className="text-gray-500">علب PBO</span>
            <span className="font-bold text-gray-200 tabular-nums">{pbos.length}</span>
          </div>
        </div>
      </div>

      <button onClick={handleExport} disabled={busy} className="w-full card p-4 flex items-center gap-3.5 mb-3 hover:border-cyan-500/40 transition-colors text-right active:scale-[0.99]">
        <div className="w-11 h-11 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
          <Download size={21} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-gray-100">تصدير نسخة احتياطية</p>
          <p className="text-[11px] text-gray-500 mt-0.5">حفظ كل السجلات والصور في ملف واحد</p>
        </div>
      </button>

      <button
        onClick={() => fileRef.current?.click()}
        disabled={busy}
        className="w-full card p-4 flex items-center gap-3.5 mb-4 hover:border-orange-500/40 transition-colors text-right active:scale-[0.99]"
      >
        <div className="w-11 h-11 rounded-xl bg-orange-500/15 text-orange-400 flex items-center justify-center shrink-0">
          <Upload size={21} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-gray-100">استعادة من نسخة احتياطية</p>
          <p className="text-[11px] text-gray-500 mt-0.5">استيراد ملف نسخة احتياطية سابقة</p>
        </div>
      </button>

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) setConfirmRestore(file);
          e.target.value = '';
        }}
      />

      <div className="card p-4 border-orange-500/25 bg-orange-500/[0.04]">
        <p className="text-xs font-bold text-orange-400 mb-1">تنبيه مهم</p>
        <p className="text-[11px] text-gray-400 leading-relaxed">
          عملية الاستعادة تستبدل جميع البيانات الحالية ببيانات الملف المحدد. يُنصح بتصدير نسخة احتياطية قبل الاستعادة.
        </p>
      </div>

      {confirmRestore && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-6">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setConfirmRestore(null)} />
          <div className="relative bg-navy-850 border border-navy-600/70 rounded-3xl p-6 w-full max-w-xs animate-scale-in shadow-2xl">
            <h3 className="text-base font-bold text-gray-100 mb-1.5">تأكيد الاستعادة</h3>
            <p className="text-sm text-gray-400 leading-relaxed mb-5">
              سيتم استبدال جميع البيانات الحالية ببيانات النسخة الاحتياطية. هل تريد المتابعة؟
            </p>
            <div className="flex gap-2.5">
              <button onClick={() => handleRestore(confirmRestore)} disabled={busy} className="btn-danger flex-1">
                {busy ? 'جارٍ الاستيراد...' : 'استعادة'}
              </button>
              <button onClick={() => setConfirmRestore(null)} className="btn-ghost flex-1">إلغاء</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
