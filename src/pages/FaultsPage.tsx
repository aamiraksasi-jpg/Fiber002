import { useState, useMemo } from 'react';
import {
  Wrench, Plus, Pencil, Trash2, MapPin, Hash, Camera, Search,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { deleteFault, setStatusFault } from '../lib/repo';
import type { Fault, FaultStatus } from '../lib/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CallButton } from '../components/CallButton';
import { PageHeader } from '../components/PageHeader';
import { FaultStatusBadge, EmptyState, LoadingState } from '../components/StatusBadge';
import { FaultFormPage } from './FaultFormPage';
import { usePhotoUrls } from '../hooks/usePhotoUrls';

const STATUS_OPTIONS: { value: FaultStatus; label: string }[] = [
  { value: 'pending', label: 'قيد الانتظار' },
  { value: 'in_progress', label: 'جاري العمل' },
  { value: 'completed', label: 'مكتمل' },
];

function FaultCard({ fault, onEdit, onDelete }: { fault: Fault; onEdit: () => void; onDelete: () => void }) {
  const { refresh } = useData();
  const [showPhotos, setShowPhotos] = useState(false);
  const photoUrls = usePhotoUrls(fault.photos).map((url, i) => ({ id: fault.photos[i].id, url }));

  const changeStatus = async (status: FaultStatus) => {
    await setStatusFault(fault.id, status);
    await refresh();
  };

  const d = new Date(fault.date);
  const dateLabel = `${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}`;

  return (
    <div className="card p-3.5 animate-fade-up">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-bold text-gray-100 truncate">{fault.customerName}</p>
        <span className="text-[10px] text-gray-500 shrink-0 tabular-nums">{dateLabel}</span>
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
        <span className="text-gray-400 truncate inline-flex items-center gap-1">
          <MapPin size={11} className="shrink-0" />{fault.address || '—'}
        </span>
        <span className="text-cyan-300 shrink-0 inline-flex items-center gap-1">
          <Hash size={11} />PBO {fault.pboNumber || '—'}
        </span>
      </div>

      {fault.faultType && (
        <p className="mt-1.5 text-[11px] text-cyan-300/90 truncate inline-flex items-center gap-1">
          <Wrench size={11} />{fault.faultType}
        </p>
      )}

      <div className="mt-1.5 flex items-center justify-between gap-2">
        <FaultStatusBadge status={fault.status} />
        {fault.photos?.length > 0 && (
          <button
            type="button"
            onClick={() => setShowPhotos((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] text-cyan-400"
            aria-label="عرض صور العطل"
          >
            <Camera size={14} />
            <span>{fault.photos.length}</span>
          </button>
        )}
      </div>

      {showPhotos && photoUrls.length > 0 && (
        <div className="mt-2 flex gap-1.5 overflow-x-auto">
          {photoUrls.map((p) => (
            <img key={p.id} src={p.url} alt="صورة العطل" className="w-16 h-16 rounded-lg object-cover border border-navy-600 shrink-0" />
          ))}
        </div>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-2">
        {fault.phone2 && (
          <div className="inline-flex items-center gap-1.5 bg-emerald-500/[0.07] border border-emerald-500/20 rounded-lg ps-2 pe-1 py-0.5">
            <span dir="ltr" className="text-[11px] font-bold text-emerald-400">{fault.phone2}</span>
            <CallButton number={fault.phone2} label={fault.customerName} />
          </div>
        )}
        {fault.phone && (
          <div className="inline-flex items-center gap-1.5 bg-sky-500/[0.07] border border-sky-500/20 rounded-lg ps-2 pe-1 py-0.5">
            <span dir="ltr" className="text-[11px] font-bold text-sky-300">{fault.phone}</span>
            <CallButton number={fault.phone} label={fault.customerName} />
          </div>
        )}
        <div className="ms-auto flex gap-1">
          <button onClick={onEdit} className="p-1.5 rounded-lg bg-navy-700/70 text-cyan-400" aria-label="تعديل"><Pencil size={14} /></button>
          <button onClick={onDelete} className="p-1.5 rounded-lg bg-navy-700/70 text-red-400" aria-label="حذف"><Trash2 size={14} /></button>
        </div>
      </div>

      <div className="mt-2 grid grid-cols-3 gap-1.5">
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => changeStatus(opt.value)}
            disabled={fault.status === opt.value}
            className={`text-[10px] font-bold rounded-lg py-1.5 border transition-colors ${
              fault.status === opt.value
                ? 'opacity-40 cursor-default border-navy-600 bg-navy-700 text-gray-400'
                : 'border-navy-600 bg-navy-900/60 text-gray-300 hover:border-cyan-500/40'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function FaultsPage({ initialStatus = 'all' }: { initialStatus?: FaultStatus | 'all' | 'open' }) {
  const { faults, loading, refresh } = useData();
  const [statusFilter, setStatusFilter] = useState<FaultStatus | 'all' | 'open'>(initialStatus);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Fault | null>(null);
  const [deleting, setDeleting] = useState<Fault | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return faults.filter((f) => {
      if (statusFilter === 'open' && f.status === 'completed') return false;
      if (statusFilter !== 'all' && statusFilter !== 'open' && f.status !== statusFilter) return false;
      if (!q) return true;
      return [f.customerName, f.address, f.phone, f.phone2, f.pboNumber, f.faultType, f.description, f.notes]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [faults, statusFilter, search]);

  if (formOpen) {
    return (
      <FaultFormPage
        initial={editing}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        onSaved={async () => { setFormOpen(false); setEditing(null); await refresh(); }}
      />
    );
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="الأعطال والإصلاحات"
        subtitle={`${faults.length} عطل مسجل`}
        icon={Wrench}
        action={
          <button onClick={() => { setEditing(null); setFormOpen(true); }} className="btn-primary !px-3.5">
            <Plus size={17} />
            <span className="text-xs">عطل</span>
          </button>
        }
      />

      <div className="relative mb-3">
        <Search size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          className="input !pr-10"
          placeholder="بحث عن عطل..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1">
        {([['all', 'الكل'], ...STATUS_OPTIONS.map((o) => [o.value, o.label])] as [string, string][]).map(([value, label]) => (
          <button
            key={value}
            onClick={() => setStatusFilter(value as FaultStatus | 'all')}
            className={`text-xs font-bold rounded-lg px-3 py-1.5 border whitespace-nowrap transition-colors ${
              statusFilter === value
                ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300'
                : 'bg-navy-800 border-navy-600/60 text-gray-400'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingState />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Wrench size={26} />}
          title={search || statusFilter !== 'all' ? 'لا توجد نتائج' : 'لا توجد أعطال مسجلة'}
          subtitle={search || statusFilter !== 'all' ? 'جرّب تعديل البحث أو الفلتر' : 'اضغط زر "عطل" لتسجيل أول عطل'}
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((f) => (
            <FaultCard
              key={f.id}
              fault={f}
              onEdit={() => { setEditing(f); setFormOpen(true); }}
              onDelete={() => setDeleting(f)}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleting}
        title="حذف العطل"
        message={`هل أنت متأكد من حذف عطل "${deleting?.customerName}"؟`}
        onConfirm={async () => {
          if (deleting) await deleteFault(deleting.id);
          setDeleting(null);
          await refresh();
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
