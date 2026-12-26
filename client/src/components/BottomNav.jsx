import { NavLink, useLocation } from 'react-router-dom';
import { CalendarDays, Dumbbell } from 'lucide-react';
import PxsLogo from './PxsLogo';

export default function BottomNav() {
  const { pathname } = useLocation();

  const navItems = [
    {
      label: 'Home',
      to: '/',
      icon: null,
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

  const activeIndex = navItems.findIndex((item) => item.isActive);

  return (
    <nav
      aria-label="Primary Navigation"
      className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2rem)] max-w-md"
    >
      <div className="relative grid grid-cols-3 items-center rounded-2xl bg-[#0F1014]/90 backdrop-blur-xl border border-[#22252F] pxs-sheen p-1.5 shadow-[0_14px_36px_rgba(0,0,0,0.75)]">
        {/* Smooth Sliding Active Pill */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-1.5 bottom-1.5 left-1.5 w-[calc((100%-12px)/3)] rounded-xl bg-pxs-accent/14 border border-pxs-accent/25 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            activeIndex >= 0 ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
          }`}
          style={{
            transform: `translateX(${Math.max(activeIndex, 0) * 100}%)`,
          }}
        />

        {navItems.map((item) => {
          const Icon = item.icon;
          const isHome = item.label === 'Home';

          return (
            <NavLink
              key={item.label}
              to={item.to}
              aria-label={item.label}
              className={`group relative z-10 min-h-[48px] flex flex-col items-center justify-center gap-1.5 py-1.5 rounded-xl transition-all duration-300 ease-out active:scale-[0.96] ${
                item.isActive
                  ? 'text-pxs-accent'
                  : 'text-[#6B7280] hover:text-white'
              }`}
            >
              {isHome ? (
                <PxsLogo
                  variant="plain"
                  aria-hidden="true"
                  className={`h-[14px] w-auto transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    item.isActive
                      ? 'opacity-100 scale-105'
                      : 'opacity-55 group-hover:opacity-100 scale-100'
                  }`}
                />
              ) : (
                <>
                  <Icon
                    className={`w-[18px] h-[18px] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      item.isActive ? 'scale-105' : 'scale-100'
                    }`}
                    strokeWidth={item.isActive ? 2.4 : 1.9}
                  />
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] font-semibold leading-none transition-colors duration-300">
                    {item.label}
                  </span>
                </>
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
