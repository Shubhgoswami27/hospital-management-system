import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Bed,
  UserCog,
  Receipt,
  Package,
  FileText,
  Calendar,
  Bell,
  ClipboardCheck,
  Activity,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/context/AuthContext';
import { ROLE_NAV_ITEMS } from '@/lib/constants';
import { useState } from 'react';

const iconMap = {
  LayoutDashboard,
  Users,
  Bed,
  UserCog,
  Receipt,
  Package,
  FileText,
  Calendar,
  Bell,
  ClipboardCheck,
};

export function Sidebar() {
  const { user } = useAuth();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState(false);

  const navItems = ROLE_NAV_ITEMS[user?.role] || [];

  return (
    <aside
      className={cn(
        'flex h-screen flex-col border-r bg-card transition-all duration-300',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      <div className="flex h-16 items-center gap-2 border-b px-4">
        <Activity className="h-8 w-8 shrink-0 text-medical" />
        {!collapsed && (
          <div>
            <h1 className="text-lg font-bold text-medical">MediCore HMS</h1>
            <p className="text-xs text-muted-foreground">Hospital Management</p>
          </div>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {navItems.map((item) => {
          const Icon = iconMap[item.icon] || LayoutDashboard;
          const isActive = location.pathname === item.path;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'bg-medical text-white'
                  : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
              )}
              title={collapsed ? item.label : undefined}
            >
              <Icon className="h-5 w-5 shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      <button
        onClick={() => setCollapsed(!collapsed)}
        className="flex h-12 items-center justify-center border-t text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        {collapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
      </button>
    </aside>
  );
}
