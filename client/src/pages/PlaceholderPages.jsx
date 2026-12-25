import { Link, useParams } from 'react-router-dom';
import { Play, Timer } from 'lucide-react';
import MuscleBadge from '../components/MuscleBadge';
import AppLoader from '../components/AppLoader';
import { useAppStore } from '../store/useAppStore';
import { useTimerStore } from '../store/useTimerStore';

function PageShell({ title, subtitle, children }) {
  return (
    <div className="px-4 pt-6 pb-28 max-w-md mx-auto">
      <header className="mb-5">
        <h1 className="text-xl font-bold text-white tracking-tight">{title}</h1>
        {subtitle ? (
          <p className="text-sm text-[#9CA3AF] mt-1">{subtitle}</p>
        ) : null}
      </header>
      {children}
    </div>
  );
}

export function HomePage() {
  const { activeSplit, exercises, todayCompleted, openVideoPopup } =
    useAppStore();
  const { isRunning, remainingSeconds, startTimer, stopTimer } =
    useTimerStore();

  const quickLinks = [
    { label: 'Split Templates', to: '/splits' },
    { label: 'Workout', to: '/workout/today' },
    { label: 'Weight Log', to: '/weight' },
    { label: 'Cardio', to: '/cardio' },
    { label: 'Exercise Library', to: '/exercises' },
  ];

  return (
    <PageShell
      title="IRONLOG"
      subtitle="Phase 2 Shell & Design System Verification"
    >
      <div className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-4 mb-4">
        <p className="text-xs uppercase tracking-wider text-[#9CA3AF]">
          Store Hydration Status
        </p>
        <div className="mt-2 space-y-1 text-sm text-gray-200">
          <p>
            Active Split:{' '}
            <span className="font-semibold text-white">
              {activeSplit?.name || 'None yet'}
            </span>
          </p>
          <p>
            Cached Exercises:{' '}
            <span className="font-semibold text-white">{exercises.length}</span>
          </p>
          <p>
            Today Completed:{' '}
            <span className="font-semibold text-white">
              {todayCompleted ? 'Yes' : 'No'}
            </span>
          </p>
        </div>
      </div>

      <div className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-4 mb-4">
        <p className="text-xs uppercase tracking-wider text-[#9CA3AF] mb-3">
          MuscleBadge Preview
        </p>
        <div className="divide-y divide-[#2A2A2A]">
          <div className="py-2.5">
            <MuscleBadge
              muscleGroup="Chest"
              exerciseName="Incline Dumbbell Press"
            />
          </div>
          <div className="py-2.5">
            <MuscleBadge muscleGroup="Back" exerciseName="Weighted Pull-Up" />
          </div>
          <div className="py-2.5">
            <MuscleBadge muscleGroup="Legs" exerciseName="Bulgarian Split Squat" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <button
          type="button"
          onClick={() =>
            openVideoPopup({
              videoType: 'youtube',
              videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
              title: 'Sample Form Video (YouTube)',
            })
          }
          className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl bg-[#007BFF] text-white text-xs font-semibold active:scale-[0.98] transition"
        >
          <Play className="w-4 h-4" />
          <span>Test Video Popup</span>
        </button>

        <button
          type="button"
          onClick={() => (isRunning ? stopTimer() : startTimer(10))}
          className="flex items-center justify-center gap-2 py-3 px-3 rounded-xl bg-[#1E1E1E] border border-[#2A2A2A] text-white text-xs font-semibold active:scale-[0.98] transition"
        >
          <Timer className="w-4 h-4 text-[#007BFF]" />
          <span>
            {isRunning ? `Stop (${remainingSeconds}s)` : 'Test 10s Timer'}
          </span>
        </button>
      </div>

      <div className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-4">
        <p className="text-xs uppercase tracking-wider text-[#9CA3AF] mb-3">
          Route Links
        </p>
        <div className="grid grid-cols-2 gap-2">
          {quickLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="px-3 py-2.5 rounded-xl bg-[#121212] border border-[#2A2A2A] text-xs font-medium text-gray-200 hover:border-[#007BFF] transition"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>
    </PageShell>
  );
}

export function ExercisesPage() {
  return (
    <PageShell
      title="Exercise Library"
      subtitle="Search, muscle filters, and form videos coming in Phase 3."
    >
      <div className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-4">
        <AppLoader label="Ready for Exercise Library UI" />
      </div>
    </PageShell>
  );
}

export function SplitsPage() {
  return (
    <PageShell
      title="Split Templates"
      subtitle="Mon–Sun drag-and-drop split builder coming in Phase 3."
    >
      <div className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-4">
        <AppLoader label="Ready for Split Templates UI" />
      </div>
    </PageShell>
  );
}

export function WorkoutPage() {
  const { dayId } = useParams();

  return (
    <PageShell
      title={dayId ? `Workout — ${dayId}` : "Today's Workout"}
      subtitle="Swipeable exercise cards & 20h persistent draft coming in Phase 4."
    >
      <div className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-4">
        <AppLoader label="Ready for Active Workout UI" />
      </div>
    </PageShell>
  );
}

export function WeightPage() {
  return (
    <PageShell
      title="Weight Log"
      subtitle="Quick 2-decimal kg log, goal lock, and trend chart coming in Phase 5."
    >
      <div className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-4">
        <AppLoader label="Ready for Weight Log UI" />
      </div>
    </PageShell>
  );
}

export function CardioPage() {
  return (
    <PageShell
      title="Cardio"
      subtitle="Activity chips, manual logging, and weekly charts coming in Phase 5."
    >
      <div className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-4">
        <AppLoader label="Ready for Cardio UI" />
      </div>
    </PageShell>
  );
}

export function HistoryPage() {
  return (
    <PageShell
      title="Workout History"
      subtitle="Calendar + 3-level drill-down with on-demand fetch coming in Phase 6."
    >
      <div className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-4">
        <AppLoader label="Ready for History UI" />
      </div>
    </PageShell>
  );
}
