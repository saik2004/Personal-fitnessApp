import { useEffect, useState } from 'react';
import { Moon, Sun, User, X, CheckCircle2, Flame } from 'lucide-react';
import PxsLogo from '../PxsLogo';

export default function TopNavBar({ activeSplitName, todayCompleted }) {
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('app_theme');
    return saved ? saved === 'dark' : true;
  });
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('app_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('app_theme', 'light');
    }
  }, [isDark]);

  return (
    <>
      <header className="sticky top-0 z-30 bg-[#060608]/85 backdrop-blur-xl border-b border-[#22252F]">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
          {/* Brand Mark */}
          <div className="flex items-center gap-2.5">
            <PxsLogo variant="accent" className="h-[19px] w-auto" />
           
          </div>


          {/* Right Actions */}
          <div className="flex items-center gap-2">
            {/* <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label="Toggle theme"
              title={isDark ? 'Dark mode active' : 'Light mode toggle'}
              className="w-11 h-11 rounded-xl bg-[#0F1014] border border-[#22252F] pxs-sheen flex items-center justify-center text-[#9CA3AF] hover:text-white hover:border-[#2F3342] active:scale-[0.98] transition"
            >
              {isDark ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4 text-[#F59E0B]" />
              )}
            </button> */}

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              aria-label="Open profile status"
              className="w-11 h-11 rounded-xl bg-[#0F1014] border border-[#22252F] pxs-sheen flex items-center justify-center text-white hover:border-pxs-accent/60 active:scale-[0.98] transition"
            >
              <User className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Lightweight V1 Profile Modal (No Login) */}
      {profileOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#060608]/80 backdrop-blur-md flex items-end sm:items-center justify-center p-4 pb-safe"
          onClick={() => setProfileOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-[#0F1014] border border-[#22252F] pxs-sheen rounded-2xl p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-pxs-accent/15 border border-pxs-accent/35 flex items-center justify-center shrink-0">
                  <User className="w-5 h-5 text-pxs-accent" />
                </div>
                <div className="min-w-0">
                  <h2 className="text-white font-bold text-base tracking-tight">
                    Personal Mode
                  </h2>
                  <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B7280] mt-0.5">
                    Local V1 • No Login
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                aria-label="Close profile modal"
                className="w-11 h-11 rounded-xl bg-[#171920] border border-[#22252F] pxs-sheen flex items-center justify-center text-[#9CA3AF] hover:text-white active:scale-[0.98] transition shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl bg-[#171920] border border-[#22252F] pxs-sheen">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9CA3AF] flex items-center gap-2 shrink-0">
                  <Flame className="w-4 h-4 text-pxs-accent" />
                  Active Split
                </span>
                <span className="text-white font-semibold truncate max-w-[160px] text-right">
                  {activeSplitName || 'None Selected'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl bg-[#171920] border border-[#22252F] pxs-sheen">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9CA3AF] flex items-center gap-2 shrink-0">
                  <CheckCircle2 className="w-4 h-4 text-[#34D399]" />
                  Today&apos;s Status
                </span>
                <span
                  className={`font-mono text-xs uppercase tracking-[0.1em] font-semibold ${
                    todayCompleted ? 'text-[#34D399]' : 'text-[#9CA3AF]'
                  }`}
                >
                  {todayCompleted ? 'Completed' : 'Pending'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
