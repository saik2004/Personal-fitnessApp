import { useNavigate } from 'react-router-dom';
import {
  CalendarRange,
  Dumbbell,
  Scale,
  HeartPulse,
  Library,
  Flame,
  Check,
  ChevronRight,
} from 'lucide-react';

export default function QuickActionGrid({
  hasActiveDraft,
  activeSplitName,
  journeyStats,
  onOpenJourney,
}) {
  const navigate = useNavigate();

  const earnedWeeks = journeyStats?.earnedWeeks ?? 60;
  const calendarWeek = journeyStats?.calendarWeek ?? 60;
  const currentSessions = journeyStats?.currentWeekSessions ?? 0;
  const minSessions = journeyStats?.minSessionsPerWeek ?? 3;
  const currentQualified = Boolean(journeyStats?.currentWeekQualified);
  const lastWeekMissed = journeyStats?.lastWeekStatus === 'not_made';

  const actions = [
    {
      title: 'Split Templates',
      subtitle: activeSplitName || 'Manage weekly plan',
      to: '/splits',
      icon: CalendarRange,
      iconColor: 'text-[#38BDF8]',
      iconBox: 'bg-[#38BDF8]/12 border-[#38BDF8]/30 shadow-[0_0_16px_rgba(56,189,248,0.16)]',
      glow: 'bg-[#38BDF8]/12',
      hoverBorder: 'hover:border-[#38BDF8]/35',
    },
    {
      title: 'Workout',
      subtitle: hasActiveDraft ? 'Resume active draft' : "Start today's lifts",
      to: '/workout/today',
      icon: Dumbbell,
      iconColor: hasActiveDraft ? 'text-[#F59E0B]' : 'text-pxs-accent',
      iconBox: hasActiveDraft
        ? 'bg-[#F59E0B]/14 border-[#F59E0B]/35 shadow-[0_0_16px_rgba(245,158,11,0.2)]'
        : 'bg-pxs-accent/14 border-pxs-accent/35 shadow-[0_0_16px_rgba(var(--pxs-accent-rgb),0.22)]',
      glow: hasActiveDraft ? 'bg-[#F59E0B]/14' : 'bg-pxs-accent/14',
      hoverBorder: hasActiveDraft ? 'border-[#F59E0B]/30 hover:border-[#F59E0B]/50' : 'hover:border-pxs-accent/40',
      badge: hasActiveDraft ? 'Live' : null,
    },
    {
      title: 'Weight Log',
      subtitle: 'Track body weight',
      to: '/weight',
      icon: Scale,
      iconColor: 'text-[#34D399]',
      iconBox: 'bg-[#34D399]/12 border-[#34D399]/30 shadow-[0_0_16px_rgba(52,211,153,0.16)]',
      glow: 'bg-[#34D399]/12',
      hoverBorder: 'hover:border-[#34D399]/35',
    },
    {
      title: 'Cardio',
      subtitle: 'Log runs & LISS',
      to: '/cardio',
      icon: HeartPulse,
      iconColor: 'text-[#F59E0B]',
      iconBox: 'bg-[#F59E0B]/12 border-[#F59E0B]/30 shadow-[0_0_16px_rgba(245,158,11,0.16)]',
      glow: 'bg-[#F59E0B]/12',
      hoverBorder: 'hover:border-[#F59E0B]/35',
    },
    {
      title: 'Exercise Library',
      subtitle: 'Form videos & moves',
      to: '/exercises',
      icon: Library,
      iconColor: 'text-[#A855F7]',
      iconBox: 'bg-[#A855F7]/12 border-[#A855F7]/30 shadow-[0_0_16px_rgba(168,85,247,0.16)]',
      glow: 'bg-[#A855F7]/12',
      hoverBorder: 'hover:border-[#A855F7]/35',
    },
  ];

  return (
    <section aria-label="Quick Actions" className="space-y-3">
      <div className="flex items-center justify-between px-0.5">
        <h2 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#6B7280]">
          Quick Actions
        </h2>
        <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#4B5563]">
          06 MODULES
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {actions.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.title}
              type="button"
              onClick={() => navigate(item.to)}
              className={`group relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#13151C] to-[#0F1014] border border-[#22252F] ${item.hoverBorder} pxs-sheen active:scale-[0.97] p-4 text-left transition-all duration-200 flex flex-col justify-between min-h-[124px]`}
            >
              {/* Subtle Ambient Corner Glow */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute -top-10 -left-10 h-24 w-24 rounded-full ${item.glow} blur-2xl opacity-75 group-hover:opacity-100 transition-opacity`}
              />

              <div className="relative flex items-center justify-between w-full mb-4">
                <div
                  className={`w-10 h-10 rounded-xl border ${item.iconBox} flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105`}
                >
                  <Icon className={`w-[18px] h-[18px] ${item.iconColor}`} strokeWidth={2.1} />
                </div>

                {item.badge ? (
                  <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] px-2 py-0.5 rounded-full bg-[#F59E0B]/15 border border-[#F59E0B]/35 text-[#F59E0B]">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#F59E0B] opacity-75" />
                      <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#F59E0B]" />
                    </span>
                    {item.badge}
                  </span>
                ) : (
                  <ChevronRight className="w-4 h-4 text-[#4B5563] group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                )}
              </div>

              <div className="relative min-w-0">
                <p className="text-white font-bold text-[14px] tracking-tight truncate">
                  {item.title}
                </p>
                <p className="text-[11px] text-[#6B7280] group-hover:text-[#9CA3AF] mt-0.5 truncate transition-colors">
                  {item.subtitle}
                </p>
              </div>
            </button>
          );
        })}

        {/* 6th Box: Journey Card (Alongside Exercise Library) */}
        <button
          type="button"
          onClick={onOpenJourney}
          className="group relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#171412] via-[#121112] to-[#0F1014] border border-[#F59E0B]/30 hover:border-[#F59E0B]/55 pxs-sheen active:scale-[0.97] p-4 text-left transition-all duration-200 flex flex-col justify-between min-h-[124px]"
        >
          {/* Top Amber Rail */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#F59E0B]/80 to-transparent"
          />
          {/* Ambient Flame Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 -left-10 h-24 w-24 rounded-full bg-[#F59E0B]/16 blur-2xl opacity-80 group-hover:opacity-100 transition-opacity"
          />

          <div className="relative flex items-center justify-between w-full mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#F59E0B]/14 border border-[#F59E0B]/35 shadow-[0_0_16px_rgba(245,158,11,0.2)] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
              <Flame className="w-[18px] h-[18px] text-[#F59E0B]" strokeWidth={2.1} />
            </div>

            <span
              className={`inline-flex items-center gap-0.5 font-mono text-[10px] font-semibold tabular-nums px-2 py-0.5 rounded-full border ${
                currentQualified
                  ? 'bg-[#34D399]/15 border-[#34D399]/35 text-[#34D399]'
                  : 'bg-[#171920] border-[#22252F] text-[#D1D5DB]'
              }`}
            >
              {currentQualified ? (
                <Check className="w-3 h-3" />
              ) : (
                `${currentSessions}/${minSessions}`
              )}
            </span>
          </div>

          <div className="relative min-w-0">
            <p className="text-white font-bold text-[14px] tracking-tight truncate">
              Journey
            </p>
            <p className="text-xs font-semibold tabular-nums text-[#34D399] mt-0.5 truncate">
              {earnedWeeks} Earned Weeks
            </p>
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] tabular-nums text-[#6B7280] mt-0.5 truncate">
              In Week {calendarWeek}
              {lastWeekMissed ? ' · Last wk missed' : ''}
            </p>
          </div>
        </button>
      </div>
    </section>
  );
}
