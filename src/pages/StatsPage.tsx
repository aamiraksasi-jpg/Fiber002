import { useMemo } from 'react';
import { BarChart3, Wrench, CheckCircle2, Clock, CalendarDays, AlertTriangle, MapPin, FileDown } from 'lucide-react';
import { useData } from '../context/DataContext';
import { startOfToday, today } from '../lib/repo';
import { PageHeader } from '../components/PageHeader';
import { LoadingState } from '../components/StatusBadge';

function StatCard({ icon: Icon, label, value, color }: { icon: typeof Wrench; label: string; value: number; color: string }) {
  return (
    <div className="card p-3.5">
      <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-2.5 ${color}`}>
        <Icon size={17} />
      </div>
      <p className="text-2xl font-extrabold text-gray-100 tabular-nums leading-none">{value}</p>
      <p className="text-[11px] text-gray-400 mt-1.5">{label}</p>
    </div>
  );
}

function BarRow({ label, count, max, color }: { label: string; count: number; max: number; color: string }) {
  const pct = max > 0 ? Math.max((count / max) * 100, 6) : 0;
  return (
    <div className="mb-2.5 last:mb-0">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-semibold text-gray-300 truncate">{label}</span>
        <span className="text-xs font-extrabold text-gray-400 tabular-nums shrink-0 mr-2">{count}</span>
      </div>
      <div className="h-2 bg-navy-900 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function MonthBars({ data }: { data: { label: string; count: number }[] }) {
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <div className="flex items-end justify-between gap-2 h-36 pt-2" dir="ltr">
      {data.map((d, i) => (
        <div key={i} className="flex flex-col items-center gap-1.5 flex-1">
          <span className="text-[10px] font-bold text-gray-400 tabular-nums">{d.count || ''}</span>
          <div
            className={`w-full max-w-[28px] rounded-t-lg transition-all duration-500 ${
              i === data.length - 1 ? 'bg-cyan-400' : 'bg-cyan-500/40'
            }`}
            style={{ height: `${Math.max((d.count / max) * 100, 3)}%` }}
          />
          <span className="text-[9px] text-gray-500 whitespace-nowrap">{d.label}</span>
        </div>
      ))}
    </div>
  );
}


function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatReportDate(value: number | string | undefined): string {
  if (value === undefined || value === null || value === '') return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat('ar-DZ', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function openPrintableReport(faults: ReturnType<typeof useData>['faults'], stats: {
  total: number; completed: number; pending: number; inProgress: number; completionRate: number;
  todayFaults: number; monthFaults: number;
}) {
  const printWindow = window.open('', '_blank');
  if (!printWindow) {
    window.alert('تعذر فتح صفحة التقرير. اسمح للنوافذ المنبثقة لهذا الموقع ثم أعد المحاولة.');
    return;
  }

  const statusLabel: Record<string, string> = {
    pending: 'معلق', in_progress: 'قيد الإصلاح', completed: 'مكتمل',
  };
  const rows = faults.map((fault, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${escapeHtml(fault.customerName)}</td>
      <td dir="ltr">${escapeHtml(fault.phone)}</td>
      <td dir="ltr">${escapeHtml(fault.phone2 || '—')}</td>
      <td>${escapeHtml(fault.address || '—')}</td>
      <td>${escapeHtml(fault.pboNumber || '—')}</td>
      <td>${escapeHtml(fault.faultType || '—')}</td>
      <td>${escapeHtml(statusLabel[fault.status] || fault.status)}</td>
      <td>${escapeHtml(formatReportDate(fault.date))}</td>
      <td>${escapeHtml(fault.notes || fault.description || '—')}</td>
    </tr>`).join('');

  const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>تقرير NAVIO</title>
<style>
  @page { size: A4 landscape; margin: 12mm; }
  * { box-sizing: border-box; }
  html, body { direction: rtl; }
  body { font-family: Tahoma, Arial, sans-serif; color: #172033; margin: 0; font-size: 11px; line-height: 1.6; }
  h1 { font-size: 22px; margin: 0 0 4px; color: #075985; }
  .sub { color: #526071; margin-bottom: 16px; }
  .summary { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin: 14px 0 20px; }
  .metric { border: 1px solid #cbd5e1; border-radius: 7px; padding: 8px; text-align: center; }
  .metric b { display: block; font-size: 18px; color: #075985; }
  h2 { font-size: 15px; margin: 18px 0 8px; }
  table { border-collapse: collapse; width: 100%; table-layout: auto; }
  th, td { border: 1px solid #cbd5e1; padding: 5px 6px; vertical-align: top; text-align: right; overflow-wrap: anywhere; }
  th { background: #e8f2f8; color: #123047; font-weight: bold; }
  tbody tr:nth-child(even) { background: #f7fafc; }
  .ltr { direction: ltr; unicode-bidi: embed; text-align: left; white-space: nowrap; }
  .footer { margin-top: 14px; color: #64748b; font-size: 9px; }
  .actions { margin: 12px 0; display: flex; gap: 8px; }
  button { border: 0; border-radius: 6px; padding: 9px 16px; background: #0369a1; color: white; font: inherit; }
  @media print { .actions { display: none; } }
</style>
</head>
<body>
  <div class="actions"><button onclick="window.print()">طباعة / حفظ PDF</button></div>
  <h1>تقرير الأعطال - NAVIO</h1>
  <div class="sub">تاريخ إنشاء التقرير: ${escapeHtml(formatReportDate(Date.now()))}</div>
  <div class="summary">
    <div class="metric">إجمالي الأعطال<b>${stats.total}</b></div>
    <div class="metric">إصلاحات مكتملة<b>${stats.completed}</b></div>
    <div class="metric">أعطال معلقة<b>${stats.pending}</b></div>
    <div class="metric">قيد الإصلاح<b>${stats.inProgress}</b></div>
    <div class="metric">نسبة الإنجاز<b>${stats.completionRate}%</b></div>
  </div>
  <div>أعطال اليوم: <b>${stats.todayFaults}</b> &nbsp; | &nbsp; أعطال هذا الشهر: <b>${stats.monthFaults}</b></div>
  <h2>تفاصيل سجلات الأعطال (${faults.length})</h2>
  <table>
    <thead><tr><th>#</th><th>اسم صاحب العطل</th><th>الهاتف الثابت</th><th>الهاتف النقال</th><th>الحي / العنوان</th><th>PBO</th><th>نوع العطل</th><th>الحالة</th><th>التاريخ</th><th>ملاحظات</th></tr></thead>
    <tbody>${rows || '<tr><td colspan="10">لا توجد سجلات أعطال.</td></tr>'}</tbody>
  </table>
  <div class="footer">تم إنشاء هذا التقرير من تطبيق NAVIO. لا يتضمن التقرير صور الأعطال.</div>
  <script>window.addEventListener('load', () => { setTimeout(() => window.print(), 450); });</script>
</body>
</html>`;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}

export function StatsPage() {
  const { faults, customers, visits, loading } = useData();

  const stats = useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();

    const total = faults.length;
    const completed = faults.filter((f) => f.status === 'completed').length;
    const pending = faults.filter((f) => f.status === 'pending').length;
    const inProgress = faults.filter((f) => f.status === 'in_progress').length;
    const todayFaults = faults.filter((f) => f.date >= startOfToday()).length;
    const monthFaults = faults.filter((f) => f.date >= monthStart).length;

    // daily faults, last 7 days
    const dailyData: { label: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const day = new Date();
      day.setDate(day.getDate() - i);
      day.setHours(0, 0, 0, 0);
      const start = day.getTime();
      const end = start + 24 * 60 * 60 * 1000;
      dailyData.push({
        label: i === 0 ? 'اليوم' : day.toLocaleDateString('ar', { weekday: 'short' }),
        count: faults.filter((f) => f.date >= start && f.date < end).length,
      });
    }

    // monthly faults, last 6 months
    const monthData: { label: string; count: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const m = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const start = m.getTime();
      const end = new Date(m.getFullYear(), m.getMonth() + 1, 1).getTime();
      monthData.push({
        label: m.toLocaleDateString('ar', { month: 'short' }),
        count: faults.filter((f) => f.date >= start && f.date < end).length,
      });
    }

    // fault type counts
    const typeCounts = new Map<string, number>();
    for (const f of faults) {
      if (f.faultType) typeCounts.set(f.faultType, (typeCounts.get(f.faultType) ?? 0) + 1);
    }
    const topTypes = [...typeCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

    // neighborhood counts from customers + faults addresses
    const nbCounts = new Map<string, number>();
    for (const c of customers) {
      if (c.neighborhood) nbCounts.set(c.neighborhood, (nbCounts.get(c.neighborhood) ?? 0) + 1);
    }
    const topNeighborhoods = [...nbCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

    return {
      total, completed, pending, inProgress, todayFaults, monthFaults,
      dailyData, monthData, topTypes, topNeighborhoods,
      completionRate: total > 0 ? Math.round((completed / total) * 100) : 0,
      todayVisits: visits.filter((v) => v.date === today()).length,
    };
  }, [faults, customers, visits]);

  if (loading) return <LoadingState />;

  return (
    <div className="animate-fade-up">
      <PageHeader title="الإحصائيات" subtitle="تقارير الأداء اليومية والشهرية" icon={BarChart3} />

      <button
        type="button"
        onClick={() => openPrintableReport(faults, stats)}
        className="w-full btn-primary mb-5 py-3"
      >
        <FileDown size={17} />
        تصدير تقرير PDF
      </button>

      <div className="grid grid-cols-2 gap-2.5 mb-5">
        <StatCard icon={Wrench} label="إجمالي الأعطال" value={stats.total} color="bg-cyan-500/15 text-cyan-400" />
        <StatCard icon={CheckCircle2} label="إصلاحات مكتملة" value={stats.completed} color="bg-emerald-500/15 text-emerald-400" />
        <StatCard icon={Clock} label="أعطال معلقة" value={stats.pending} color="bg-orange-500/15 text-orange-400" />
        <StatCard icon={AlertTriangle} label="أعطال اليوم" value={stats.todayFaults} color="bg-rose-500/15 text-rose-400" />
      </div>

      <div className="card p-4 mb-5">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-sm font-bold text-gray-100">نسبة إنجاز الإصلاحات</h3>
          <span className="text-xl font-extrabold text-emerald-400 tabular-nums">{stats.completionRate}%</span>
        </div>
        <div className="h-2.5 bg-navy-900 rounded-full overflow-hidden mt-3">
          <div className="h-full bg-gradient-to-l from-emerald-400 to-emerald-500 rounded-full transition-all duration-700" style={{ width: `${stats.completionRate}%` }} />
        </div>
        <div className="flex justify-between mt-2 text-[10px] text-gray-500">
          <span>{stats.completed} مكتمل</span>
          <span>{stats.total} إجمالي</span>
        </div>
      </div>

      <div className="card p-4 mb-5">
        <h3 className="text-sm font-bold text-gray-100 mb-1 flex items-center gap-2">
          <CalendarDays size={16} className="text-cyan-400" />
          أعطال آخر 7 أيام
        </h3>
        <MonthBars data={stats.dailyData} />
      </div>

      <div className="card p-4 mb-5">
        <h3 className="text-sm font-bold text-gray-100 mb-4 flex items-center gap-2">
          <BarChart3 size={16} className="text-purple-400" />
          أعطال آخر 6 أشهر
        </h3>
        <MonthBars data={stats.monthData} />
      </div>

      <div className="card p-4 mb-5">
        <h3 className="text-sm font-bold text-gray-100 mb-3 flex items-center gap-2">
          <AlertTriangle size={16} className="text-orange-400" />
          أكثر أنواع الأعطال
        </h3>
        {stats.topTypes.length === 0 ? (
          <p className="text-xs text-gray-500 py-4 text-center">لا توجد بيانات بعد</p>
        ) : (
          stats.topTypes.map(([type, count], i) => (
            <BarRow
              key={type}
              label={type}
              count={count}
              max={stats.topTypes[0][1]}
              color={i === 0 ? 'bg-orange-400' : 'bg-orange-400/50'}
            />
          ))
        )}
      </div>

      <div className="card p-4 mb-5">
        <h3 className="text-sm font-bold text-gray-100 mb-3 flex items-center gap-2">
          <MapPin size={16} className="text-sky-400" />
          أكثر الأحياء تأثراً
        </h3>
        {stats.topNeighborhoods.length === 0 ? (
          <p className="text-xs text-gray-500 py-4 text-center">لا توجد بيانات بعد</p>
        ) : (
          stats.topNeighborhoods.map(([nb, count], i) => (
            <BarRow
              key={nb}
              label={nb}
              count={count}
              max={stats.topNeighborhoods[0][1]}
              color={i === 0 ? 'bg-sky-400' : 'bg-sky-400/50'}
            />
          ))
        )}
      </div>

      <div className="grid grid-cols-3 gap-2.5 mb-4">
        <div className="card p-3 text-center">
          <p className="text-lg font-extrabold text-cyan-400 tabular-nums">{stats.monthFaults}</p>
          <p className="text-[10px] text-gray-500 mt-1">أعطال هذا الشهر</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-lg font-extrabold text-emerald-400 tabular-nums">{stats.todayVisits}</p>
          <p className="text-[10px] text-gray-500 mt-1">زيارات اليوم</p>
        </div>
        <div className="card p-3 text-center">
          <p className="text-lg font-extrabold text-purple-400 tabular-nums">{stats.inProgress}</p>
          <p className="text-[10px] text-gray-500 mt-1">جاري العمل</p>
        </div>
      </div>
    </div>
  );
}
