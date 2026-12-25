import { useEffect, useState } from 'react';
import { Dumbbell, Moon, Sun, User, X, CheckCircle2, Flame } from 'lucide-react';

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
      <header className="sticky top-0 z-30 bg-[#121212]/90 backdrop-blur-md border-b border-[#2A2A2A]">
        <div className="max-w-lg mx-auto px-4 h-14 flex items-center justify-between">
          {/* Brand Mark */}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#007BFF]/15 border border-[#007BFF]/30 flex items-center justify-center">
              <Dumbbell className="w-4 h-4 text-[#007BFF]" />
            </div>
            <div className="leading-tight">
              <span className="text-white font-bold text-base tracking-tight block">
                IronPulse
              </span>
              <span className="text-[10px] uppercase tracking-widest text-[#9CA3AF] block">
                Personal Tracker
              </span>
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label="Toggle theme"
              title={isDark ? 'Dark mode active' : 'Light mode toggle'}
              className="w-9 h-9 rounded-full bg-[#1E1E1E] border border-[#2A2A2A] flex items-center justify-center text-[#9CA3AF] hover:text-white hover:border-[#3A3A3A] active:scale-95 transition"
            >
              {isDark ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4 text-[#F59E0B]" />}
            </button>

            <button
              type="button"
              onClick={() => setProfileOpen(true)}
              aria-label="Open profile status"
              className="w-9 h-9 rounded-full bg-[#1E1E1E] border border-[#2A2A2A] flex items-center justify-center text-white hover:border-[#007BFF] active:scale-95 transition"
            >
              <User className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Lightweight V1 Profile Modal (No Login) */}
      {profileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          onClick={() => setProfileOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-[#1E1E1E] border border-[#2A2A2A] rounded-2xl p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#007BFF]/20 border border-[#007BFF]/40 flex items-center justify-center">
                  <User className="w-5 h-5 text-[#007BFF]" />
                </div>
                <div>
                  <h2 className="text-white font-semibold text-base">Personal Mode</h2>
                  <p className="text-xs text-[#9CA3AF]">Local V1 Workspace • No Login</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="w-8 h-8 rounded-full bg-[#121212] border border-[#2A2A2A] flex items-center justify-center text-[#9CA3AF] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#121212] border border-[#2A2A2A]">
                <span className="text-[#9CA3AF] flex items-center gap-2">
                  <Flame className="w-4 h-4 text-[#007BFF]" />
                  Active Split
                </span>
                <span className="text-white font-medium truncate max-w-[160px]">
                  {activeSplitName || 'None Selected'}
                </span>
              </div>

              <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#121212] border border-[#2A2A2A]">
                <span className="text-[#9CA3AF] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#10B981]" />
                  Today&apos;s Status
                </span>
                <span
                  className={`font-medium ${
                    todayCompleted ? 'text-[#10B981]' : 'text-[#9CA3AF]'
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
