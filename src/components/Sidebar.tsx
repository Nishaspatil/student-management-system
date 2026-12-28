import {
  BookOpen,
  GraduationCap,
  LayoutDashboard,
  Plus,
  Users,
  X,
} from 'lucide-react';
import type { ActiveView } from '../types';

interface SidebarProps {
  activeView: ActiveView;
  mobileOpen: boolean;
  onSelectView: (view: ActiveView) => void;
  onCloseMobile: () => void;
  onQuickAddStudent: () => void;
  onQuickAddCourse: () => void;
}

const NAV_ITEMS: Array<{
  id: ActiveView;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'courses', label: 'Courses', icon: BookOpen },
];

export function Sidebar({
  activeView,
  mobileOpen,
  onSelectView,
  onCloseMobile,
  onQuickAddStudent,
  onQuickAddCourse,
}: SidebarProps) {
  const handleNavClick = (view: ActiveView) => {
    onSelectView(view);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-slate-200">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between px-5 border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => handleNavClick('dashboard')}
          className="flex items-center gap-3 text-left cursor-pointer group min-w-0"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </span>
          <span className="truncate font-display text-[15px] font-bold tracking-tight text-slate-900">
            Student Management
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-5">
        <nav aria-label="Main navigation" className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-[18px] w-[18px] shrink-0 ${
                    isActive ? 'text-blue-600' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="mt-8 pt-6 border-t border-slate-200">
          <p className="px-3 mb-2.5 text-xs font-medium text-slate-500">
            Quick actions
          </p>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onQuickAddStudent();
              }}
              className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-4 w-4 shrink-0 text-blue-600" />
              <span>Add student</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onQuickAddCourse();
              }}
              className="w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-purple-50 hover:text-purple-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-4 w-4 shrink-0 text-purple-600" />
              <span>Add course</span>
            </button>
          </div>
        </div>
      </div>

      {/* Quiet footer note */}
      <div className="px-5 py-4 border-t border-slate-200 shrink-0">
        <p className="text-xs text-slate-500 leading-relaxed">
          College Administration
        </p>
        <p className="text-xs text-slate-400 mt-0.5">
          SQLite local database
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {/* Mobile & tablet slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-72 max-w-[82vw] h-full shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
