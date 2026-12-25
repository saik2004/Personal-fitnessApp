import { NavLink, useLocation } from 'react-router-dom';
import { CalendarDays, Dumbbell, Home } from 'lucide-react';

export default function BottomNav() {
  const { pathname } = useLocation();

  const navItems = [
    {
      label: 'Home',
      to: '/',
      icon: Home,
      isActive: pathname === '/',
    },
    {
      label: 'Workout',
      to: '/workout/today',
      icon: Dumbbell,
      isActive: pathname.startsWith('/workout'),
    },
    {
      label: 'History',
      to: '/history',
      icon: CalendarDays,
      isActive: pathname.startsWith('/history'),
    },
  ];

  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md"
    >
      <div className="grid grid-cols-3 items-center rounded-2xl bg-[#1E1E1E]/95 backdrop-blur-md border border-[#2A2A2A] px-2 py-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.55)]">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.label}
              to={item.to}
              className={`flex flex-col items-center justify-center gap-1 py-2 rounded-xl transition-colors ${
                item.isActive
                  ? 'text-[#007BFF] bg-[#007BFF]/10'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={item.isActive ? 2.4 : 2} />
              <span className="text-[11px] font-semibold tracking-wide">
                {item.label}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
