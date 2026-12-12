import { LayoutDashboard, Users, Wrench, CalendarCheck, Network, NotebookPen, BarChart3, DatabaseBackup, Search } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export type PageId = 'dashboard' | 'customers' | 'faults' | 'visits' | 'areas' | 'notebook' | 'search' | 'stats' | 'backup';

export const NAV_ITEMS: { id: PageId; label: string; icon: LucideIcon }[] = [
  { id: 'dashboard', label: 'الرئيسية', icon: LayoutDashboard },
  { id: 'customers', label: 'العملاء', icon: Users },
  { id: 'faults', label: 'الأعطال', icon: Wrench },
  { id: 'visits', label: 'الزيارات', icon: CalendarCheck },
  { id: 'areas', label: 'الأحياء', icon: Network },
  { id: 'notebook', label: 'الدفتر', icon: NotebookPen },
  { id: 'search', label: 'البحث', icon: Search },
  { id: 'stats', label: 'الإحصائيات', icon: BarChart3 },
  { id: 'backup', label: 'النسخ الاحتياطي', icon: DatabaseBackup },
];

interface BottomNavProps {
  active: PageId;
  onChange: (page: PageId) => void;
}

export function BottomNav({ active, onChange }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-navy-850/95 backdrop-blur-lg border-t border-navy-600/60 pb-[env(safe-area-inset-bottom)]">
      <div className="flex items-stretch">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              onClick={() => onChange(id)}
              className="relative flex-1 flex flex-col items-center justify-center gap-0.5 pt-2.5 pb-2 min-h-[60px] transition-colors"
            >
              {isActive && (
                <span className="absolute top-0 h-[3px] w-8 rounded-full bg-cyan-400 shadow-glow" />
              )}
              <Icon
                size={21}
                className={isActive ? 'text-cyan-400' : 'text-gray-500'}
                strokeWidth={isActive ? 2.2 : 1.8}
              />
              <span
                className={`text-[10px] leading-none ${
                  isActive ? 'text-cyan-400 font-bold' : 'text-gray-500 font-semibold'
                }`}
              >
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
