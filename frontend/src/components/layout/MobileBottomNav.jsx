import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  CircleDot,
  Clock,
  Home,
  LayoutGrid,
  Settings,
} from 'lucide-react';

const MOBILE_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/counter', label: 'Counter', icon: CircleDot },
  { to: '/dashboard', label: 'Board', icon: LayoutGrid },
  { to: '/analytics', label: 'Stats', icon: BarChart3 },
  { to: '/history', label: 'History', icon: Clock },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function MobileBottomNav() {
  return (
    <nav
      aria-label="Mobile navigation"
      className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur-lg transition-[background-color,border-color] duration-300 md:hidden"
      style={{
        backgroundColor: 'var(--bottom-nav-bg)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="grid grid-cols-6 px-1 pt-2">
        {MOBILE_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className="flex flex-col items-center justify-center gap-1 rounded-xl py-1.5 text-[11px] transition-colors"
            style={({ isActive }) => ({
              color: isActive ? 'var(--gold)' : 'var(--text-muted)',
              fontWeight: isActive ? 500 : 400,
            })}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
            <span className="truncate">{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
