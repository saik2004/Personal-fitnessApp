import { useNavigate } from 'react-router-dom';
import {
  Layers,
  Dumbbell,
  Scale,
  Activity,
  BookOpen,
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
      icon: Layers,
      iconColor: 'text-[#38BDF8]',
      iconBg: 'bg-[#38BDF8]/15',
    },
    {
      title: 'Workout',
      subtitle: hasActiveDraft ? 'Resume active draft' : "Start today's lifts",
      to: '/workout/today',
      icon: Dumbbell,
      iconColor: 'text-[#007BFF]',
      iconBg: 'bg-[#007BFF]/15',
      badge: hasActiveDraft ? 'Live' : null,
    },
    {
      title: 'Weight Log',
      subtitle: 'Track body weight',
      to: '/weight',
      icon: Scale,
      iconColor: 'text-[#10B981]',
      iconBg: 'bg-[#10B981]/15',
    },
    {
      title: 'Cardio',
      subtitle: 'Log runs & LISS',
      to: '/cardio',
      icon: Activity,
      iconColor: 'text-[#F59E0B]',
      iconBg: 'bg-[#F59E0B]/15',
    },
    {
      title: 'Exercise Library',
      subtitle: 'Form videos & movements',
      to: '/exercises',
      icon: BookOpen,
      iconColor: 'text-[#A855F7]',
      iconBg: 'bg-[#A855F7]/15',
    },
  ];

  return (
    <section aria-label="Quick Actions" className="space-y-3">
      <div className="flex items-center justify-between px-0.5">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
          Quick Actions
        </h2>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {actions.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.title}
              type="button"
              onClick={() => navigate(item.to)}
              className="group rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] hover:border-[#3A3A3A] active:scale-[0.98] p-4 text-left transition flex flex-col justify-between min-h-[112px]"
            >
              <div className="flex items-center justify-between w-full mb-3">
                <div
                  className={`w-10 h-10 rounded-xl ${item.iconBg} flex items-center justify-center shrink-0`}
                >
                  <Icon className={`w-5 h-5 ${item.iconColor}`} />
                </div>

                {item.badge ? (
                  <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#F59E0B]/15 text-[#F59E0B]">
                    {item.badge}
                  </span>
                ) : (
                  <ChevronRight className="w-4 h-4 text-[#9CA3AF] group-hover:text-white transition" />
                )}
              </div>

              <div>
                <p className="text-white font-semibold text-sm truncate">
                  {item.title}
                </p>
                <p className="text-xs text-[#9CA3AF] mt-0.5 truncate">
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
          className="group rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] hover:border-[#3A3A3A] active:scale-[0.98] p-4 text-left transition flex flex-col justify-between min-h-[112px]"
        >
          <div className="flex items-center justify-between w-full mb-3">
            <div className="w-10 h-10 rounded-xl bg-[#F97316]/15 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5 text-[#F97316]" />
            </div>

            <span
              className={`inline-flex items-center gap-0.5 text-[10px] font-semibold tabular-nums px-2 py-0.5 rounded-full border ${
                currentQualified
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-400'
                  : 'bg-[#121212] border-[#2A2A2A] text-[#9CA3AF]'
              }`}
            >
              {currentQualified ? (
                <Check className="w-3 h-3" />
              ) : (
                `${currentSessions}/${minSessions}`
              )}
            </span>
          </div>

          <div className="min-w-0">
            <p className="text-white font-semibold text-sm truncate">Journey</p>
            <p className="text-xs font-medium tabular-nums text-neutral-200 mt-0.5 truncate">
              {earnedWeeks} Earned
            </p>
            <p className="text-[11px] tabular-nums text-[#9CA3AF] truncate">
              Wk {calendarWeek}
              {lastWeekMissed ? ' · Last wk missed' : ''}
            </p>
          </div>
        </button>
      </div>
    </section>
  );
}
