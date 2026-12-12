import { useState, useMemo, useDeferredValue } from 'react';
import { Users, Plus, Pencil, Trash2, UserCircle, MapPin, Hash, StickyNote, Search, Wrench, X, ChevronLeft } from 'lucide-react';
import { useData } from '../context/DataContext';
import { deleteCustomer } from '../lib/repo';
import type { Customer } from '../lib/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CallButton } from '../components/CallButton';
import { usePhotoUrls } from '../hooks/usePhotoUrls';
import { searchAdvanced, type CustomerHit } from '../lib/smartSearch';
import { PageHeader } from '../components/PageHeader';
import { EmptyState, LoadingState } from '../components/StatusBadge';
import { CustomerFormPage } from './CustomerFormPage';

function CustomerCard({ customer, onEdit, onDelete }: { customer: Customer; onEdit: () => void; onDelete: () => void }) {
  const thumbUrl = usePhotoUrls(customer.photos.slice(0, 1))[0] ?? null;

  return (
    <div className="card p-4 animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {thumbUrl ? (
            <img src={thumbUrl} alt={customer.name} className="w-11 h-11 rounded-xl object-cover border border-navy-600 shrink-0" />
          ) : (
            <div className="w-11 h-11 rounded-xl bg-navy-700 flex items-center justify-center text-gray-400 shrink-0">
              <UserCircle size={24} />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-100 truncate">{customer.name}</p>
            {customer.neighborhood && (
              <p className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
                <MapPin size={11} />
                {customer.neighborhood}
              </p>
            )}
          </div>
        </div>
        <div className="flex gap-1.5 shrink-0">
          <button onClick={onEdit} className="p-2 rounded-lg bg-navy-700/70 text-cyan-400 hover:bg-navy-600 transition-colors" aria-label="تعديل">
            <Pencil size={15} />
          </button>
          <button onClick={onDelete} className="p-2 rounded-lg bg-navy-700/70 text-red-400 hover:bg-navy-600 transition-colors" aria-label="حذف">
            <Trash2 size={15} />
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {customer.phone && (
          <div className="inline-flex items-center gap-2 bg-emerald-500/[0.07] border border-emerald-500/20 rounded-lg ps-2.5 pe-1.5 py-1">
            <span dir="ltr" className="text-xs font-bold text-emerald-400">{customer.phone}</span>
            <CallButton number={customer.phone} label={customer.name} />
          </div>
        )}
        {customer.phone2 && (
          <div className="inline-flex items-center gap-2 bg-navy-700/70 border border-navy-600 rounded-lg ps-2.5 pe-1.5 py-1">
            <span dir="ltr" className="text-xs font-bold text-gray-300">{customer.phone2}</span>
            <CallButton number={customer.phone2} label={customer.name} />
          </div>
        )}
        {customer.pboNumber && (
          <span className="inline-flex items-center gap-1 bg-cyan-500/10 border border-cyan-500/25 text-cyan-300 text-xs font-bold rounded-lg px-2.5 py-1.5">
            <Hash size={12} />
            {customer.pboNumber}
          </span>
        )}
        {customer.lineNumber && (
          <span className="inline-flex items-center gap-1 bg-purple-500/10 border border-purple-500/25 text-purple-300 text-xs font-bold rounded-lg px-2.5 py-1.5">
            خط {customer.lineNumber}
          </span>
        )}
      </div>

      {customer.address && (
        <p className="mt-2.5 text-[12px] text-gray-400 flex items-start gap-1.5 leading-relaxed">
          <MapPin size={13} className="shrink-0 mt-0.5 text-gray-500" />
          {customer.address}
        </p>
      )}
      {customer.notes && (
        <p className="mt-1.5 text-[12px] text-gray-500 flex items-start gap-1.5 leading-relaxed">
          <StickyNote size={13} className="shrink-0 mt-0.5 text-gray-600" />
          {customer.notes}
        </p>
      )}
    </div>
  );
}

function SearchResultCard({ hit, onOpen }: { hit: CustomerHit; onOpen: () => void }) {
  const { customer, matchedFaults, area, pbo } = hit;
  const thumbUrl = usePhotoUrls(customer.photos.slice(0, 1))[0] ?? null;
  const areaCode = area?.code ?? customer.neighborhood;

  return (
    <button onClick={onOpen} className="card p-4 w-full text-right hover:border-cyan-500/40 active:scale-[0.99] transition-all">
      <div className="flex items-center gap-3 min-w-0">
        {thumbUrl ? (
          <img src={thumbUrl} alt={customer.name} className="w-11 h-11 rounded-xl object-cover border border-navy-600 shrink-0" />
        ) : (
          <div className="w-11 h-11 rounded-xl bg-navy-700 flex items-center justify-center text-gray-400 shrink-0">
            <UserCircle size={24} />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-gray-100 truncate">{customer.name}</p>
          <p className="text-[11px] text-gray-500 flex items-center gap-2 mt-0.5">
            {areaCode && (
              <span className="inline-flex items-center gap-1">
                <MapPin size={11} />
                <span dir="ltr">{areaCode}</span>
              </span>
            )}
            {(pbo?.number ?? customer.pboNumber) && (
              <span className="inline-flex items-center gap-1 text-cyan-400">
                <Hash size={11} />
                PBO {pbo?.number ?? customer.pboNumber}
              </span>
            )}
          </p>
        </div>
        <ChevronLeft size={16} className="text-gray-500 shrink-0" />
      </div>

      {customer.phone && (
        <div className="mt-2.5 inline-flex items-center gap-2 bg-emerald-500/[0.07] border border-emerald-500/20 rounded-lg ps-2.5 pe-1.5 py-1">
          <span dir="ltr" className="text-xs font-bold text-emerald-400">{customer.phone}</span>
          <CallButton number={customer.phone} label={customer.name} />
        </div>
      )}

      {matchedFaults.length > 0 && (
        <div className="mt-2.5 bg-orange-500/[0.06] border border-orange-500/20 rounded-xl px-3 py-2">
          <p className="text-[10px] font-bold text-orange-400 flex items-center gap-1 mb-1">
            <Wrench size={11} />
            {matchedFaults.length} {matchedFaults.length === 1 ? 'عطل مرتبط' : 'أعطال مرتبطة'}
          </p>
          {matchedFaults.slice(0, 2).map((f) => (
            <p key={f.id} className="text-[11px] text-gray-400 truncate">
              {f.faultType}{f.description ? ` - ${f.description}` : ''}
            </p>
          ))}
        </div>
      )}
    </button>
  );
}

export function CustomersPage() {
  const { customers, faults, areas, pbos, loading, refresh } = useData();
  const [search, setSearch] = useState('');
  const deferredSearch = useDeferredValue(search);
  const isSearching = deferredSearch.trim() !== '';
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [deleting, setDeleting] = useState<Customer | null>(null);

  const results: CustomerHit[] = useMemo(
    () => searchAdvanced(deferredSearch, customers, faults, areas, pbos).customers,
    [deferredSearch, customers, faults, areas, pbos]
  );

  if (formOpen) {
    return (
      <CustomerFormPage
        initial={editing}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        onSaved={async () => { setFormOpen(false); setEditing(null); await refresh(); }}
      />
    );
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        title="العملاء"
        subtitle={`${customers.length} عميل مسجل`}
        icon={Users}
        action={
          <button onClick={() => { setEditing(null); setFormOpen(true); }} className="btn-primary !px-3.5">
            <Plus size={17} />
            <span className="text-xs">عميل</span>
          </button>
        }
      />

      <div className="relative mb-4">
        <Search size={16} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500" />
        <input
          className="input !pr-10"
          placeholder="بحث ذكي: الاسم، الهاتف، PBO، الحي، العطل..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search !== '' && (
          <button
            onClick={() => setSearch('')}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-gray-500 hover:text-gray-200 hover:bg-navy-700 transition-colors"
            aria-label="مسح البحث"
          >
            <X size={15} />
          </button>
        )}
      </div>

      {isSearching && results.length > 0 && (
        <p className="text-[11px] text-gray-500 mb-2.5">{results.length} نتيجة</p>
      )}

      {loading ? (
        <LoadingState />
      ) : isSearching ? (
        results.length === 0 ? (
          <EmptyState
            icon={<Search size={26} />}
            title="لا توجد نتائج مطابقة"
            subtitle={`لا يوجد عميل يطابق "${deferredSearch.trim()}". جرّب جزءاً آخر من الاسم أو الرقم.`}
          />
        ) : (
          <div className="space-y-2.5">
            {results.map((hit) => (
              <SearchResultCard
                key={hit.customer.id}
                hit={hit}
                onOpen={() => { setEditing(hit.customer); setFormOpen(true); }}
              />
            ))}
          </div>
        )
      ) : customers.length === 0 ? (
        <EmptyState
          icon={<Users size={26} />}
          title="لا يوجد عملاء بعد"
          subtitle='اضغط زر "عميل" لإضافة أول عميل'
        />
      ) : (
        <div className="space-y-2.5">
          {customers.map((c) => (
            <CustomerCard
              key={c.id}
              customer={c}
              onEdit={() => { setEditing(c); setFormOpen(true); }}
              onDelete={() => setDeleting(c)}
            />
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!deleting}
        title="حذف العميل"
        message={`هل أنت متأكد من حذف "${deleting?.name}"؟ لا يمكن التراجع عن هذا الإجراء.`}
        onConfirm={async () => {
          if (deleting) await deleteCustomer(deleting.id);
          setDeleting(null);
          await refresh();
        }}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
