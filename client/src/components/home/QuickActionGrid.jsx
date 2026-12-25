import { useNavigate } from 'react-router-dom';
import {
  Layers,
  Dumbbell,
  Scale,
  Activity,
  BookOpen,
  ChevronRight,
} from 'lucide-react';

export default function QuickActionGrid({ hasActiveDraft, activeSplitName }) {
  const navigate = useNavigate();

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
      fullWidth: true,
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
              className={`group rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] hover:border-[#3A3A3A] active:scale-[0.98] p-4 text-left transition flex ${
                item.fullWidth
                  ? 'col-span-2 items-center justify-between gap-3'
                  : 'flex-col justify-between min-h-[112px]'
              }`}
            >
              <div
                className={`flex items-center ${
                  item.fullWidth ? 'gap-3.5 min-w-0' : 'justify-between w-full mb-3'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl ${item.iconBg} flex items-center justify-center shrink-0`}
                >
                  <Icon className={`w-5 h-5 ${item.iconColor}`} />
                </div>

                {item.fullWidth ? (
                  <div className="min-w-0">
                    <p className="text-white font-semibold text-sm truncate">{item.title}</p>
                    <p className="text-xs text-[#9CA3AF] mt-0.5 truncate">{item.subtitle}</p>
                  </div>
                ) : item.badge ? (
                  <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#F59E0B]/15 text-[#F59E0B]">
                    {item.badge}
                  </span>
                ) : (
                  <ChevronRight className="w-4 h-4 text-[#9CA3AF] group-hover:text-white transition" />
                )}
              </div>

              {item.fullWidth ? (
                <ChevronRight className="w-4 h-4 text-[#9CA3AF] group-hover:text-white shrink-0 transition" />
              ) : (
                <div>
                  <p className="text-white font-semibold text-sm truncate">{item.title}</p>
                  <p className="text-xs text-[#9CA3AF] mt-0.5 truncate">{item.subtitle}</p>
                </div>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
