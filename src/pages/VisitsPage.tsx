import { useState, useMemo } from 'react';
import { CalendarCheck, Plus, Pencil, Trash2, MapPin, CheckCircle2, RotateCcw, StickyNote, Search } from 'lucide-react';
import { useData } from '../context/DataContext';
import { deleteVisit, setStatusVisit, today } from '../lib/repo';
import type { Visit } from '../lib/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CallButton } from '../components/CallButton';
import { PageHeader } from '../components/PageHeader';
import { VisitStatusBadge, EmptyState, LoadingState } from '../components/StatusBadge';
import { VisitFormPage } from './VisitFormPage';

function VisitRow({ visit, onEdit, onDelete }: { visit: Visit; onEdit: () => void; onDelete: () => void }) {
  const { refresh } = useData();

  const toggle = async () => {
    await setStatusVisit(visit.id, visit.status === 'pending' ? 'completed' : 'pending');
    await refresh();
  };

  return (
    <div className="card p-4 animate-fade-up">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className={`text-sm font-bold truncate ${visit.status === 'completed' ? 'text-gray-400 line-through' : 'text-gray-100'}`}>
            {visit.customerName}
          </p>
          <p className="text-[11px] text-gray-500 mt-0.5">{visit.date}</p>
        </div>
        <VisitStatusBadge status={visit.status} />
      </div>
      {visit.address && (
        <p className="mt-2 text-[12px] text-gray-400 flex items-start gap-1.5">
          <MapPin size={13} className="shrink-0 mt-0.5 text-gray-500" />
          {visit.address}
        </p>
      )}
      {visit.notes && (
        <p className="mt-1.5 text-[12px] text-gray-500 flex items-start gap-1.5">
          <StickyNote size={13} className="shrink-0 mt-0.5 text-gray-600" />
          {visit.notes}
        </p>
      )}
      <div className="mt-3 flex items-center justify-between gap-2">
        {visit.phone ? (
          <div className="inline-flex items-center gap-2 bg-emerald-500/[0.07] border border-emerald-500/20 rounded-lg ps-2.5 pe-1.5 py-1">
            <span dir="ltr" className="text-xs font-bold text-emerald-400">{visit.phone}</span>
            <CallButton number={visit.phone} label={visit.customerName} />
          </div>
        ) : (
          <span />
        )}
        <div className="flex gap-1.5">
          <button
            onClick={toggle}
            className={`p-2 rounded-lg transition-colors ${
              visit.status === 'completed'
                ? 'bg-orange-500/15 text-orange-400 hover:bg-orange-500/25'
                : 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
            }`}
            aria-label={visit.status === 'completed' ? 'إرجاع لقيد الانتظار' : 'تعليم كمكتملة'}
          >
            {visit.status === 'completed' ? <RotateCcw size={15} /> : <CheckCircle2 size={15} />}
          </button>
          <button onClick={onEdit} className="p-2 rounded-lg bg-navy-700/70 text-cyan-400 hover:bg-navy-600 transition-colors" aria-label="تعديل">
            <Pencil size={15} />
          </button>
          <button onClick={onDelete} className="p-2 rounded-lg bg-navy-700/70 text-red-400 hover:bg-navy-600 transition-colors" aria-label="حذف">
            <Trash2 size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

export function VisitsPage() {
  const { visits, loading, refresh } = useData();
  const [dateFilter, setDateFilter] = useState<'today' | 'all'>('today');
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Visit | null>(null);
  const [deleting, setDeleting] = useState<Visit | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visits.filter((v) => {
      if (dateFilter === 'today' && v.date !== today()) return false;
      if (!q) return true;
      return [v.customerName, v.address, v.phone, v.notes].join(' ').toLowerCase().includes(q);
    });
  }, [visits, dateFilter, search]);

  if (formOpen) {
    return (
      <VisitFormPage
        initial={editing}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        onSaved={async () => { setFormOpen(false); setEditing(null); await refresh(); }}
      />
    );
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="الزيارات اليومية"
        subtitle={`${visits.filter((v) => v.date === today()).length} زيارة اليوم`}
        icon={CalendarCheck}
        action={
          <button onClick={() => { setEditing(null); setFormOpen(true); }} className="btn-primary !px-3.5">
            <Plus size={17} />
            <span className="text-xs">زيارة</span>
          </button>
        }
      />

      <div className="relative mb-3">
        <Search size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          className="input !pr-10"
          placeholder="بحث عن زيارة..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="flex gap-1.5 mb-4">
        {([['today', 'زيارات اليوم'], ['all', 'كل الزيارات']] as ['today' | 'all', string][]).map(([value, label]) => (
          <button
            key={value}
            onClick={() => setDateFilter(value)}
            className={`text-xs font-bold rounded-lg px-3 py-1.5 border transition-colors ${
              dateFilter === value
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
          icon={<CalendarCheck size={26} />}
          title={search || dateFilter === 'today' ? 'لا توجد زيارات' : 'لا توجد زيارات مسجلة'}
          subtitle={dateFilter === 'today' ? 'لا توجد زيارات مجدولة لليوم' : 'اضغط زر "زيارة" لإضافة أول زيارة'}
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((v) => (
            <VisitRow
              key={v.id}
              visit={v}
              onEdit={() => { setEditing(v); setFormOpen(true); }}
              onDelete={() => setDeleting(v)}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleting}
        title="حذف الزيارة"
        message={`هل أنت متأكد من حذف زيارة "${deleting?.customerName}"؟`}
        onConfirm={async () => {
          if (deleting) await deleteVisit(deleting.id);
          setDeleting(null);
          await refresh();
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
