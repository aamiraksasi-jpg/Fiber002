import {
  Users,
  Wrench,
  CalendarCheck,
  NotebookPen,
  BarChart3,
  DatabaseBackup,
  UserCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Zap,
  ChevronLeft,
  Network,
  Search,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useData } from '../context/DataContext';
import type { PageId } from '../components/BottomNav';
import { startOfToday } from '../lib/repo';

function SummaryCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="card p-3.5 flex items-center gap-3">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
        <Icon size={19} />
      </div>
      <div className="min-w-0">
        <p className="text-xl font-extrabold text-gray-100 leading-none tabular-nums">{value}</p>
        <p className="text-[11px] text-gray-400 mt-1 truncate">{label}</p>
      </div>
    </div>
  );
}

function MenuCard({
  icon: Icon,
  label,
  sub,
  color,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  sub: string;
  color: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="card p-4 flex items-center gap-3.5 text-right hover:border-cyan-500/40 active:scale-[0.98] transition-all"
    >
      <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
        <Icon size={21} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-bold text-gray-100">{label}</p>
        <p className="text-[11px] text-gray-500 mt-0.5">{sub}</p>
      </div>
      <ChevronLeft size={18} className="text-gray-600 shrink-0" />
    </button>
  );
}

export function DashboardPage({ onNavigate }: { onNavigate: (page: PageId) => void }) {
  const { customers, faults, visits, loading } = useData();

  const todayFaults = faults.filter((f) => f.date >= startOfToday()).length;
  const completedRepairs = faults.filter((f) => f.status === 'completed').length;
  const pendingInterventions = faults.filter((f) => f.status !== 'completed').length;
  const todayVisits = visits.filter((v) => v.date === new Date().toISOString().slice(0, 10)).length;

  return (
    <div className="animate-fade-up">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-cyan-400 to-sky-600 flex items-center justify-center shadow-glow">
          <Zap size={22} className="text-navy-950" strokeWidth={2.4} />
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight">
            Fiber<span className="text-cyan-400">Nexa</span>
          </h1>
          <p className="text-[11px] text-gray-500">مساعد فني الألياف الضوئية FTTH</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-[3px] border-navy-600 border-t-cyan-400 rounded-full animate-spin" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2.5 mb-6">
            <SummaryCard icon={UserCircle} label="إجمالي العملاء" value={customers.length} color="bg-cyan-500/15 text-cyan-400" />
            <SummaryCard icon={AlertTriangle} label="أعطال اليوم" value={todayFaults} color="bg-orange-500/15 text-orange-400" />
            <SummaryCard icon={CheckCircle2} label="إصلاحات مكتملة" value={completedRepairs} color="bg-emerald-500/15 text-emerald-400" />
            <SummaryCard icon={Clock} label="تدخلات معلقة" value={pendingInterventions} color="bg-amber-500/15 text-amber-400" />
          </div>

          {todayVisits > 0 && (
            <button
              onClick={() => onNavigate('visits')}
              className="w-full card p-4 mb-6 flex items-center gap-3 border-cyan-500/30 hover:border-cyan-500/50 transition-colors text-right"
            >
              <div className="w-10 h-10 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
                <CalendarCheck size={19} />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold text-gray-100">لديك {todayVisits} زيارة اليوم</p>
                <p className="text-[11px] text-gray-500 mt-0.5">اضغط لعرض قائمة الزيارات</p>
              </div>
              <ChevronLeft size={18} className="text-cyan-400" />
            </button>
          )}

          <h2 className="text-xs font-bold text-gray-500 mb-3 px-1">الأقسام</h2>
          <div className="grid gap-2.5">
            <MenuCard icon={Users} label="العملاء" sub="إدارة بيانات المشتركين" color="bg-cyan-500/15 text-cyan-400" onClick={() => onNavigate('customers')} />
            <MenuCard icon={Wrench} label="الأعطال والإصلاحات" sub="متابعة الأعطال وإصلاحها" color="bg-orange-500/15 text-orange-400" onClick={() => onNavigate('faults')} />
            <MenuCard icon={CalendarCheck} label="الزيارات اليومية" sub="قائمة العمل اليومية" color="bg-emerald-500/15 text-emerald-400" onClick={() => onNavigate('visits')} />
            <MenuCard icon={Network} label="الأحياء وعلب PBO" sub="إدارة الأحياء وعلب التوزيع" color="bg-sky-500/15 text-sky-400" onClick={() => onNavigate('areas')} />
            <MenuCard icon={Search} label="البحث والإحصائيات" sub="بحث ذكي شامل مع فلترة بالتاريخ" color="bg-cyan-500/15 text-cyan-400" onClick={() => onNavigate('search')} />
        <MenuCard icon={NotebookPen} label="دفتر الأحياء" sub="معلومات فنية عن الأحياء" color="bg-teal-500/15 text-teal-400" onClick={() => onNavigate('notebook')} />
            <MenuCard icon={BarChart3} label="الإحصائيات" sub="تقارير يومية وشهرية" color="bg-purple-500/15 text-purple-400" onClick={() => onNavigate('stats')} />
            <MenuCard icon={DatabaseBackup} label="النسخ الاحتياطي" sub="تصدير واستيراد البيانات" color="bg-rose-500/15 text-rose-400" onClick={() => onNavigate('backup')} />
          </div>
        </>
      )}
    </div>
  );
}
