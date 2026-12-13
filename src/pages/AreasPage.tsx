import { useState, useMemo, useEffect } from 'react';
import { Network, Plus, Pencil, Trash2, ChevronLeft, Box, Users, Wrench, Search } from 'lucide-react';
import { useData } from '../context/DataContext';
import { saveArea, deleteArea, savePbo, deletePbo } from '../lib/repo';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { FormShell } from '../components/FormShell';
import { PageHeader } from '../components/PageHeader';
import { EmptyState, LoadingState } from '../components/StatusBadge';

// ---------- Area form (full-screen) ----------
function AreaFormPage({
  initial,
  onClose,
  onSaved,
}: {
  initial?: { id: string; code: string } | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [code, setCode] = useState(initial?.code ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!code.trim()) {
      setError('اختصار الحي مطلوب');
      return;
    }
    setSaving(true);
    try {
      await saveArea(code, initial?.id);
      onSaved();
    } catch (e) {
      if ((e as Error).message === 'duplicate') setError('هذا الاختصار مستعمل مسبقاً');
      else setError('تعذر الحفظ');
      setSaving(false);
    }
  };

  return (
    <FormShell
      title={initial ? 'تعديل الحي' : 'إضافة حي جديد'}
      onClose={onClose}
      actions={
        <>
          <button onClick={submit} disabled={saving} className="btn-primary flex-1">
            {saving ? 'جارٍ الحفظ...' : 'حفظ'}
          </button>
          <button onClick={onClose} className="btn-ghost flex-1">إلغاء</button>
        </>
      }
    >
      <div>
        <label className="label">اختصار الحي *</label>
        <input
          className="input"
          dir="ltr"
          style={{ textAlign: 'right' }}
          value={code}
          onChange={(e) => { setCode(e.target.value); setError(''); }}
          placeholder="ZSD / MAD / IND..."
          autoFocus
        />
        {error && <p className="text-[11px] text-red-400 mt-1">{error}</p>}
        <p className="text-[11px] text-gray-500 mt-2 leading-relaxed">
          الاختصار هو الاسم المستعمل في العمل، مثال: ZSD، MAD، GAD1.
        </p>
      </div>
    </FormShell>
  );
}

// ---------- PBO form (full-screen) ----------
function PboFormPage({
  areaId,
  areaCode,
  initial,
  onClose,
  onSaved,
}: {
  areaId: string;
  areaCode: string;
  initial?: { id: string; number: string; capacity: number } | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [number, setNumber] = useState(initial?.number ?? '');
  const [capacity, setCapacity] = useState<number>(initial?.capacity ?? 8);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!number.trim()) {
      setError('رقم PBO مطلوب');
      return;
    }
    setSaving(true);
    try {
      await savePbo(areaId, number, capacity, initial?.id);
      onSaved();
    } catch (e) {
      if ((e as Error).message === 'duplicate') setError('هذا الرقم مسجل مسبقاً في نفس الحي');
      else setError('تعذر الحفظ');
      setSaving(false);
    }
  };

  return (
    <FormShell
      title={initial ? `تعديل PBO ${initial.number}` : `إضافة PBO في ${areaCode}`}
      onClose={onClose}
      actions={
        <>
          <button onClick={submit} disabled={saving} className="btn-primary flex-1">
            {saving ? 'جارٍ الحفظ...' : 'حفظ'}
          </button>
          <button onClick={onClose} className="btn-ghost flex-1">إلغاء</button>
        </>
      }
    >
      <div>
        <label className="label">الحي</label>
        <input className="input bg-navy-900/50" value={areaCode} disabled />
      </div>
      <div>
        <label className="label">رقم PBO *</label>
        <input
          className="input"
          inputMode="numeric"
          value={number}
          onChange={(e) => { setNumber(e.target.value); setError(''); }}
          placeholder="مثال: 56"
        />
        {error && <p className="text-[11px] text-red-400 mt-1">{error}</p>}
      </div>
      <div>
        <label className="label">السعة (عدد المنافذ)</label>
        <div className="grid grid-cols-2 gap-2">
          {[8, 16].map((cap) => (
            <button
              key={cap}
              type="button"
              onClick={() => setCapacity(cap)}
              className={`text-sm font-bold rounded-xl py-2.5 border transition-colors ${
                capacity === cap
                  ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                  : 'bg-navy-700/60 border-navy-600 text-gray-400'
              }`}
            >
              {cap} منفذ
            </button>
          ))}
        </div>
      </div>
    </FormShell>
  );
}

// ---------- PBO detail: linked customers + faults ----------
function PboDetailPage({ pboId, onClose }: { pboId: string; onClose: () => void }) {
  const { pbos, areas, customers, faults } = useData();
  const pbo = pbos.find((p) => p.id === pboId);
  const area = areas.find((a) => a.id === pbo?.areaId);
  const linkedCustomers = customers.filter((c) => c.pboId === pboId);
  const linkedFaults = faults.filter((f) => f.pboId === pboId);

  if (!pbo) return null;

  return (
    <FormShell title={`PBO ${pbo.number} - ${area?.code ?? ''}`} onClose={onClose} actions={<button onClick={onClose} className="btn-ghost w-full">رجوع</button>}>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="card p-3.5 text-center">
          <Users size={18} className="text-cyan-400 mx-auto mb-1.5" />
          <p className="text-xl font-extrabold text-gray-100 tabular-nums">{linkedCustomers.length}</p>
          <p className="text-[11px] text-gray-500 mt-0.5">زبون مرتبط</p>
        </div>
        <div className="card p-3.5 text-center">
          <Wrench size={18} className="text-orange-400 mx-auto mb-1.5" />
          <p className="text-xl font-extrabold text-gray-100 tabular-nums">{linkedFaults.length}</p>
          <p className="text-[11px] text-gray-500 mt-0.5">عطل مسجل</p>
        </div>
      </div>

      <div className="card p-4">
        <p className="text-xs font-bold text-cyan-400 mb-2">تفاصيل العلبة</p>
        <div className="space-y-1.5 text-sm">
          <div className="flex justify-between"><span className="text-gray-500">الحي</span><span className="font-bold text-gray-200">{area?.code ?? '-'}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">رقم PBO</span><span className="font-bold text-gray-200">{pbo.number}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">السعة</span><span className="font-bold text-gray-200">{pbo.capacity} منفذ</span></div>
        </div>
      </div>

      <div className="card p-4">
        <p className="text-xs font-bold text-cyan-400 mb-2.5">الزبائن المرتبطون ({linkedCustomers.length})</p>
        {linkedCustomers.length === 0 ? (
          <p className="text-xs text-gray-500 py-2">لا يوجد زبائن مرتبطون بهذه العلبة بعد. اربط الزبون بالعلبة من ملفه.</p>
        ) : (
          <div className="space-y-1.5">
            {linkedCustomers.map((c) => (
              <div key={c.id} className="flex items-center justify-between bg-navy-900/60 rounded-xl px-3 py-2">
                <span className="text-sm text-gray-200">{c.name}</span>
                {c.phone && <span dir="ltr" className="text-xs font-bold text-emerald-400">{c.phone}</span>}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card p-4">
        <p className="text-xs font-bold text-orange-400 mb-2.5">الأعطال المسجلة ({linkedFaults.length})</p>
        {linkedFaults.length === 0 ? (
          <p className="text-xs text-gray-500 py-2">لا توجد أعطال مسجلة على هذه العلبة.</p>
        ) : (
          <div className="space-y-1.5">
            {linkedFaults.map((f) => {
              const d = new Date(f.date);
              return (
                <div key={f.id} className="bg-navy-900/60 rounded-xl px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm text-gray-200">{f.customerName}</span>
                    <span className="text-[10px] text-gray-500 shrink-0">{d.getDate()}/{d.getMonth() + 1}/{d.getFullYear()}</span>
                  </div>
                  <p className="text-[11px] text-cyan-400 mt-0.5">{f.faultType}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </FormShell>
  );
}

// ---------- Main management page ----------
export function AreasPage({ initialAreaId, initialPboId }: { initialAreaId?: string | null; initialPboId?: string | null } = {}) {
  const { areas, pbos, loading, refresh } = useData();
  const [search, setSearch] = useState('');
  const [areaFormOpen, setAreaFormOpen] = useState(false);
  const [editingArea, setEditingArea] = useState<{ id: string; code: string } | null>(null);
  const [deletingArea, setDeletingArea] = useState<{ id: string; code: string; pboCount: number } | null>(null);
  const [openAreaId, setOpenAreaId] = useState<string | null>(null);
  const [pboFormArea, setPboFormArea] = useState<{ id: string; code: string } | null>(null);
  const [editingPbo, setEditingPbo] = useState<{ id: string; number: string; capacity: number; areaId: string; areaCode: string } | null>(null);
  const [deletingPbo, setDeletingPbo] = useState<{ id: string; number: string; areaCode: string } | null>(null);
  const [detailPboId, setDetailPboId] = useState<string | null>(null);

  useEffect(() => {
    if (initialAreaId) setOpenAreaId(initialAreaId);
    if (initialPboId) setDetailPboId(initialPboId);
  }, [initialAreaId, initialPboId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return areas;
    return areas.filter((a) => a.code.toLowerCase().includes(q));
  }, [areas, search]);

  if (detailPboId) return <PboDetailPage pboId={detailPboId} onClose={() => setDetailPboId(null)} />;

  if (areaFormOpen) {
    return (
      <AreaFormPage
        initial={editingArea}
        onClose={() => { setAreaFormOpen(false); setEditingArea(null); }}
        onSaved={async () => { setAreaFormOpen(false); setEditingArea(null); await refresh(); }}
      />
    );
  }

  if (pboFormArea) {
    return (
      <PboFormPage
        areaId={pboFormArea.id}
        areaCode={pboFormArea.code}
        initial={editingPbo ? { id: editingPbo.id, number: editingPbo.number, capacity: editingPbo.capacity } : null}
        onClose={() => { setPboFormArea(null); setEditingPbo(null); }}
        onSaved={async () => { setPboFormArea(null); setEditingPbo(null); await refresh(); }}
      />
    );
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="الأحياء وعلب PBO"
        subtitle={`${areas.length} حي - ${pbos.length} علبة PBO`}
        icon={Network}
        action={
          <button onClick={() => { setEditingArea(null); setAreaFormOpen(true); }} className="btn-primary !px-3.5">
            <Plus size={17} />
            <span className="text-xs">حي</span>
          </button>
        }
      />

      <div className="relative mb-4">
        <Search size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
        <input className="input !pr-10" placeholder="بحث باختصار الحي..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {loading ? (
        <LoadingState />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Network size={26} />}
          title={search ? 'لا توجد نتائج' : 'لا توجد أحياء مسجلة'}
          subtitle={search ? 'جرّب اختصاراً آخر' : 'اضغط زر "حي" لإضافة أول حي'}
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((area) => {
            const areaPbos = pbos.filter((p) => p.areaId === area.id);
            const isOpen = openAreaId === area.id;
            return (
              <div key={area.id} className="card overflow-hidden animate-fade-up">
                <div className="flex items-center gap-2 p-3">
                  <button onClick={() => setOpenAreaId(isOpen ? null : area.id)} className="flex items-center gap-3 flex-1 min-w-0 text-right">
                    <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center shrink-0">
                      <Network size={19} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-extrabold text-gray-100" dir="ltr" style={{ textAlign: 'right' }}>{area.code}</p>
                      <p className="text-[11px] text-gray-500 mt-0.5">{areaPbos.length} علبة PBO</p>
                    </div>
                    <ChevronLeft size={18} className={`text-gray-500 transition-transform ${isOpen ? '-rotate-90' : ''}`} />
                  </button>
                  <button
                    onClick={() => { setEditingArea({ id: area.id, code: area.code }); setAreaFormOpen(true); }}
                    className="p-2 rounded-lg bg-navy-700/70 text-cyan-400 hover:bg-navy-600 transition-colors shrink-0"
                    aria-label="تعديل الحي"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    onClick={() => setDeletingArea({ id: area.id, code: area.code, pboCount: areaPbos.length })}
                    className="p-2 rounded-lg bg-navy-700/70 text-red-400 hover:bg-navy-600 transition-colors shrink-0"
                    aria-label="حذف الحي"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                {isOpen && (
                  <div className="px-3 pb-3 border-t border-navy-600/50 pt-2.5">
                    <div className="flex items-center justify-between mb-2">
                      <p className="text-[11px] font-bold text-gray-400">علب التوزيع التابعة للحي</p>
                      <button
                        onClick={() => { setPboFormArea({ id: area.id, code: area.code }); setEditingPbo(null); }}
                        className="text-[11px] font-bold text-cyan-400 inline-flex items-center gap-1"
                      >
                        <Plus size={13} />
                        إضافة PBO
                      </button>
                    </div>
                    {areaPbos.length === 0 ? (
                      <p className="text-xs text-gray-500 py-2 text-center">لا توجد علب PBO في هذا الحي بعد</p>
                    ) : (
                      <div className="space-y-1.5">
                        {areaPbos.map((p) => (
                          <div key={p.id} className="flex items-center gap-2 bg-navy-900/60 border border-navy-600/50 rounded-xl px-3 py-2">
                            <button onClick={() => setDetailPboId(p.id)} className="flex items-center gap-2.5 flex-1 min-w-0 text-right">
                              <Box size={16} className="text-purple-400 shrink-0" />
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-gray-200">PBO {p.number}</p>
                                <p className="text-[10px] text-gray-500">{p.capacity} منفذ</p>
                              </div>
                            </button>
                            <button
                              onClick={() => { setEditingPbo({ id: p.id, number: p.number, capacity: p.capacity, areaId: area.id, areaCode: area.code }); setPboFormArea({ id: area.id, code: area.code }); }}
                              className="p-1.5 text-cyan-400 hover:bg-navy-700 rounded-lg transition-colors shrink-0"
                              aria-label="تعديل PBO"
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              onClick={() => setDeletingPbo({ id: p.id, number: p.number, areaCode: area.code })}
                              className="p-1.5 text-red-400 hover:bg-navy-700 rounded-lg transition-colors shrink-0"
                              aria-label="حذف PBO"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={!!deletingArea}
        title="حذف الحي"
        message={
          deletingArea && deletingArea.pboCount > 0
            ? `الحي "${deletingArea.code}" يحتوي على ${deletingArea.pboCount} علبة PBO. يجب حذف أو نقل علب PBO أولاً قبل حذف الحي.`
            : `هل أنت متأكد من حذف الحي "${deletingArea?.code}"؟`
        }
        onConfirm={async () => {
          if (deletingArea) await deleteArea(deletingArea.id);
          setDeletingArea(null);
          await refresh();
        }}
        onCancel={() => setDeletingArea(null)}
      />

      <ConfirmDialog
        open={!!deletingPbo}
        title="حذف علبة PBO"
        message={`سيتم حذف العلبة PBO ${deletingPbo?.number} من الحي ${deletingPbo?.areaCode}. الزبائن والأعطال المسجلة لن تُحذف وستبقى بسجلاتها.`}
        onConfirm={async () => {
          if (deletingPbo) await deletePbo(deletingPbo.id);
          setDeletingPbo(null);
          await refresh();
        }}
        onCancel={() => setDeletingPbo(null)}
      />
    </div>
  );
}
