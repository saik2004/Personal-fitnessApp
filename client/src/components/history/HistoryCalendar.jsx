import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function formatDateKey(year, monthIndex, day) {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export default function HistoryCalendar({
  viewYear,
  viewMonth,
  todayStr,
  selectedDate,
  workoutDateSet,
  onPrevMonth,
  onNextMonth,
  onJumpToToday,
  onSelectDate,
}) {
  const todayParts = useMemo(() => {
    const [y, m] = todayStr.split('-').map(Number);
    return { year: y, month: m - 1 };
  }, [todayStr]);

  const isCurrentMonth =
    viewYear === todayParts.year && viewMonth === todayParts.month;

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Convert Sunday (0) .. Saturday (6) to Monday-first index (0..6)
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;

    const cells = [];
    for (let i = 0; i < startOffset; i += 1) {
      cells.push({ type: 'empty', key: `empty-start-${i}` });
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateStr = formatDateKey(viewYear, viewMonth, day);
      cells.push({
        type: 'day',
        key: dateStr,
        day,
        dateStr,
        isToday: dateStr === todayStr,
        isFuture: dateStr > todayStr,
        isSelected: dateStr === selectedDate,
        hasWorkout: workoutDateSet.has(dateStr),
      });
    }

    return cells;
  }, [viewYear, viewMonth, todayStr, selectedDate, workoutDateSet]);

  const loggedThisMonth = useMemo(
    () => calendarCells.filter((c) => c.type === 'day' && c.hasWorkout).length,
    [calendarCells]
  );

  return (
    <section className="relative overflow-hidden rounded-2xl border border-[#282B36] bg-gradient-to-b from-[#1A1C22] to-[#121318] pxs-sheen p-3.5 shadow-[0_14px_36px_rgba(0,0,0,0.45)]">
      {/* Subtle Top Accent Rail */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, var(--pxs-accent) 50%, transparent 100%)',
          opacity: 0.75,
        }}
      />

      {/* Month Navigation Header */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="truncate text-[15px] font-extrabold tracking-tight tabular-nums text-white">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </h2>
          {loggedThisMonth > 0 && (
            <span className="shrink-0 rounded-full bg-[#34D399]/12 border border-[#34D399]/30 px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-[#34D399]">
              {loggedThisMonth}d
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {(!isCurrentMonth || selectedDate) && (
            <button
              type="button"
              onClick={onJumpToToday}
              className="h-8 rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/12 hover:bg-[#F59E0B]/20 px-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#FCD34D] active:scale-95 transition"
            >
              Today
            </button>
          )}
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Previous month"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2C303D] bg-[#1E2028] hover:border-[#3A3F50] hover:bg-[#252834] text-[#9CA3AF] hover:text-white active:scale-95 transition"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onNextMonth}
            disabled={isCurrentMonth}
            aria-label="Next month"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2C303D] bg-[#1E2028] hover:border-[#3A3F50] hover:bg-[#252834] text-[#9CA3AF] hover:text-white active:scale-95 transition disabled:cursor-not-allowed disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Weekday Labels */}
      <div className="mb-1.5 grid grid-cols-7 gap-1.5 text-center">
        {WEEKDAYS.map((dayName, idx) => (
          <div
            key={dayName}
            className={`py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] ${
              idx >= 5 ? 'text-[#6B7280]' : 'text-[#9CA3AF]'
            }`}
          >
            {dayName}
          </div>
        ))}
      </div>

      {/* Full-Width Day Grid */}
      <div className="grid grid-cols-7 gap-1.5">
        {calendarCells.map((cell) => {
          if (cell.type === 'empty') {
            return <div key={cell.key} className="h-10" />;
          }

          const { day, dateStr, isToday, isFuture, isSelected, hasWorkout } = cell;

          let buttonStyle =
            'bg-[#0E1015] border-[#1E212B] text-[#9CA3AF] hover:border-[#34394A] hover:text-white';
          if (isFuture) {
            buttonStyle =
              'bg-transparent border-transparent text-[#3F4452] cursor-not-allowed';
          } else if (isSelected) {
            buttonStyle =
              'bg-pxs-accent border-pxs-accent text-white font-extrabold shadow-[0_6px_16px_rgba(var(--pxs-accent-rgb),0.38),inset_0_1px_0_rgba(255,255,255,0.25)]';
          } else if (isToday) {
            buttonStyle =
              'bg-[#F59E0B]/14 border-[#F59E0B]/65 text-[#FDE68A] font-extrabold shadow-[inset_0_0_12px_rgba(245,158,11,0.14)] hover:bg-[#F59E0B]/22';
          } else if (hasWorkout) {
            buttonStyle =
              'bg-[#34D399]/10 border-[#34D399]/35 text-white font-bold hover:bg-[#34D399]/18 hover:border-[#34D399]/55';
          }

          return (
            <button
              key={cell.key}
              type="button"
              disabled={isFuture}
              onClick={() => onSelectDate(dateStr)}
              className={`relative flex h-10 w-full flex-col items-center justify-center rounded-xl border font-mono text-xs tabular-nums transition-all active:scale-95 ${buttonStyle}`}
            >
              {/* Unique Today Corner Marker */}
              {isToday && !isSelected && (
                <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#F59E0B] shadow-[0_0_6px_rgba(245,158,11,0.85)]" />
              )}

              <span className="leading-none">{day}</span>

              {/* Logged Workout Telemetry Bar */}
              {hasWorkout && (
                <span
                  className={`mt-1 h-[2.5px] w-3.5 rounded-full ${
                    isSelected
                      ? 'bg-white'
                      : 'bg-[#34D399] shadow-[0_0_6px_rgba(52,211,153,0.7)]'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Compact Legend */}
      <div className="mt-3 flex items-center justify-between border-t border-[#22252F] pt-2.5 text-[11px] text-[#9CA3AF]">
        <div className="flex items-center gap-3.5">
          <span className="flex items-center gap-1.5 font-medium">
            <span className="h-[3px] w-3 rounded-full bg-[#34D399]" />
            Logged
          </span>
          <span className="flex items-center gap-1.5 font-medium">
            <span className="h-2.5 w-2.5 rounded-[4px] border border-[#F59E0B]/70 bg-[#F59E0B]/20" />
            Today
          </span>
        </div>
        <span className="text-[#6B7280]">Tap date to inspect</span>
      </div>
    </section>
  );
}
