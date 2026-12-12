import { useState, useMemo } from 'react';
import {
  Wrench, Plus, Pencil, Trash2, MapPin, Hash, StickyNote, Clock, Camera, Search, ImagePlus,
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
    <div className="card p-4 animate-fade-up">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-gray-100">{fault.customerName}</p>
          <p className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
            <Clock size={11} />
            {dateLabel}
            {fault.faultType && <span className="text-cyan-400 font-bold"> - {fault.faultType}</span>}
          </p>
        </div>
        <FaultStatusBadge status={fault.status} />
      </div>

      {fault.address && (
        <p className="mt-2 text-[12px] text-gray-400 flex items-start gap-1.5">
          <MapPin size={13} className="shrink-0 mt-0.5 text-gray-500" />
          {fault.address}
        </p>
      )}
      {fault.pboNumber && (
        <p className="mt-1 text-[12px] text-cyan-300 flex items-center gap-1.5">
          <Hash size={13} />
          {fault.pboNumber}
        </p>
      )}
      {fault.description && (
        <p className="mt-1.5 text-[12px] text-gray-400 leading-relaxed">{fault.description}</p>
      )}
      {fault.notes && (
        <p className="mt-1.5 text-[12px] text-gray-500 flex items-start gap-1.5">
          <StickyNote size={13} className="shrink-0 mt-0.5 text-gray-600" />
          {fault.notes}
        </p>
      )}

      {fault.photos.length > 0 && (
        <button
          onClick={() => setShowPhotos(!showPhotos)}
          className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] font-bold text-cyan-400"
        >
          <Camera size={13} />
          {showPhotos ? 'إخفاء الصور' : `عرض الصور (${fault.photos.length})`}
        </button>
      )}
      {showPhotos && photoUrls.length > 0 && (
        <div className="mt-2 flex gap-1.5 overflow-x-auto">
          {photoUrls.map((p) => (
            <img key={p.id} src={p.url} alt="" className="w-20 h-20 rounded-lg object-cover border border-navy-600 shrink-0" />
          ))}
        </div>
      )}
      {showPhotos && photoUrls.length === 0 && (
        <p className="mt-2 text-[11px] text-gray-500 flex items-center gap-1.5">
          <ImagePlus size={13} />
          لا توجد صور مرفقة
        </p>
      )}

      <div className="mt-3 flex items-center justify-between gap-2">
        {fault.phone ? (
          <div className="inline-flex items-center gap-2 bg-emerald-500/[0.07] border border-emerald-500/20 rounded-lg ps-2.5 pe-1.5 py-1">
            <span dir="ltr" className="text-xs font-bold text-emerald-400">{fault.phone}</span>
            <CallButton number={fault.phone} label={fault.customerName} />
          </div>
        ) : (
          <span />
        )}
        <div className="flex gap-1.5">
          <button onClick={onEdit} className="p-2 rounded-lg bg-navy-700/70 text-cyan-400 hover:bg-navy-600 transition-colors" aria-label="تعديل">
            <Pencil size={15} />
          </button>
          <button onClick={onDelete} className="p-2 rounded-lg bg-navy-700/70 text-red-400 hover:bg-navy-600 transition-colors" aria-label="حذف">
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {STATUS_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => changeStatus(opt.value)}
            disabled={fault.status === opt.value}
            className={`text-[11px] font-bold rounded-lg py-2 border transition-colors ${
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

export function FaultsPage() {
  const { faults, loading, refresh } = useData();
  const [statusFilter, setStatusFilter] = useState<FaultStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Fault | null>(null);
  const [deleting, setDeleting] = useState<Fault | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return faults.filter((f) => {
      if (statusFilter !== 'all' && f.status !== statusFilter) return false;
      if (!q) return true;
      return [f.customerName, f.address, f.phone, f.pboNumber, f.faultType, f.description, f.notes]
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
