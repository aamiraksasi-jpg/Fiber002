import { useState, useMemo } from 'react';
import { NotebookPen, Plus, Pencil, Trash2, ChevronLeft, Cable, AlertTriangle, StickyNote, Network, Search } from 'lucide-react';
import { useData } from '../context/DataContext';
import { deleteNeighborhood } from '../lib/repo';
import type { Neighborhood } from '../lib/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PageHeader } from '../components/PageHeader';
import { EmptyState, LoadingState } from '../components/StatusBadge';
import { NeighborhoodFormPage } from './NeighborhoodFormPage';
import { usePhotoUrls } from '../hooks/usePhotoUrls';

function NeighborhoodCard({
  neighborhood,
  onEdit,
  onDelete,
}: {
  neighborhood: Neighborhood;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [expanded, setExpanded] = useState(false);

  const photoUrls = usePhotoUrls(neighborhood.photos);

  return (
    <div className="card overflow-hidden animate-fade-up">
      <button onClick={() => setExpanded(!expanded)} className="w-full p-4 flex items-center gap-3 text-right">
        <div className="w-10 h-10 rounded-xl bg-sky-500/15 text-sky-400 flex items-center justify-center shrink-0">
          <Network size={19} />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-gray-100 truncate">{neighborhood.name}</p>
          <p className="text-[11px] text-gray-500 mt-0.5">
            {neighborhood.pboInfo ? 'يحتوي معلومات PBO' : 'لا توجد تفاصيل'}
          </p>
        </div>
        <ChevronLeft
          size={18}
          className={`text-gray-500 transition-transform ${expanded ? '-rotate-90' : ''}`}
        />
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-navy-600/50 pt-3">
          {neighborhood.pboInfo && (
            <div className="flex items-start gap-2">
              <Network size={14} className="text-cyan-400 shrink-0 mt-1" />
              <div>
                <p className="text-[10px] font-bold text-cyan-400">معلومات PBO</p>
                <p className="text-[12px] text-gray-300 leading-relaxed whitespace-pre-wrap">{neighborhood.pboInfo}</p>
              </div>
            </div>
          )}
          {neighborhood.cableInfo && (
            <div className="flex items-start gap-2">
              <Cable size={14} className="text-purple-400 shrink-0 mt-1" />
              <div>
                <p className="text-[10px] font-bold text-purple-400">الكابلات والأزواج</p>
                <p className="text-[12px] text-gray-300 leading-relaxed whitespace-pre-wrap">{neighborhood.cableInfo}</p>
              </div>
            </div>
          )}
          {neighborhood.commonFaults && (
            <div className="flex items-start gap-2">
              <AlertTriangle size={14} className="text-orange-400 shrink-0 mt-1" />
              <div>
                <p className="text-[10px] font-bold text-orange-400">أعطال شائعة</p>
                <p className="text-[12px] text-gray-300 leading-relaxed whitespace-pre-wrap">{neighborhood.commonFaults}</p>
              </div>
            </div>
          )}
          {neighborhood.notes && (
            <div className="flex items-start gap-2">
              <StickyNote size={14} className="text-gray-400 shrink-0 mt-1" />
              <div>
                <p className="text-[10px] font-bold text-gray-400">ملاحظات</p>
                <p className="text-[12px] text-gray-400 leading-relaxed whitespace-pre-wrap">{neighborhood.notes}</p>
              </div>
            </div>
          )}
          {photoUrls.length > 0 && (
            <div className="flex gap-1.5 overflow-x-auto">
              {photoUrls.map((url, i) => (
                <img key={i} src={url} alt="" className="w-20 h-20 rounded-lg object-cover border border-navy-600 shrink-0" />
              ))}
            </div>
          )}
          <div className="flex gap-2 pt-1">
            <button onClick={onEdit} className="btn-ghost flex-1 !py-2 text-xs">
              <Pencil size={14} />
              تعديل
            </button>
            <button onClick={onDelete} className="btn-danger flex-1 !py-2 text-xs">
              <Trash2 size={14} />
              حذف
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function NotebookPage() {
  const { neighborhoods, loading, refresh } = useData();
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Neighborhood | null>(null);
  const [deleting, setDeleting] = useState<Neighborhood | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return neighborhoods;
    return neighborhoods.filter((n) =>
      [n.name, n.pboInfo, n.cableInfo, n.commonFaults, n.notes].join(' ').toLowerCase().includes(q)
    );
  }, [neighborhoods, search]);

  if (formOpen) {
    return (
      <NeighborhoodFormPage
        initial={editing}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        onSaved={async () => { setFormOpen(false); setEditing(null); await refresh(); }}
      />
    );
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="دفتر الأحياء"
        subtitle={`${neighborhoods.length} حي مسجل`}
        icon={NotebookPen}
        action={
          <button onClick={() => { setEditing(null); setFormOpen(true); }} className="btn-primary !px-3.5">
            <Plus size={17} />
            <span className="text-xs">حي</span>
          </button>
        }
      />

      <div className="relative mb-4">
        <Search size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          className="input !pr-10"
          placeholder="بحث في الدفتر..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <LoadingState />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<NotebookPen size={26} />}
          title={search ? 'لا توجد نتائج' : 'الدفتر فارغ'}
          subtitle={search ? 'جرّب كلمات أخرى' : 'اضغط زر "حي" لتسجيل أول حي'}
        />
      ) : (
        <div className="space-y-2.5">
          {filtered.map((n) => (
            <NeighborhoodCard
              key={n.id}
              neighborhood={n}
              onEdit={() => { setEditing(n); setFormOpen(true); }}
              onDelete={() => setDeleting(n)}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleting}
        title="حذف الحي"
        message={`هل أنت متأكد من حذف "${deleting?.name}" من الدفتر؟`}
        onConfirm={async () => {
          if (deleting) await deleteNeighborhood(deleting.id);
          setDeleting(null);
          await refresh();
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
