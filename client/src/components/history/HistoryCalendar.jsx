import { useMemo } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';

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

  return (
    <section className="rounded-2xl border border-[#2A2A2A] bg-[#1E1E1E] p-4">
      {/* Month Navigation Header */}
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarIcon className="h-4 w-4 text-[#007BFF]" />
          <h2 className="text-sm font-semibold tracking-tight text-white">
            {MONTH_NAMES[viewMonth]} {viewYear}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          {(!isCurrentMonth || selectedDate) && (
            <button
              type="button"
              onClick={onJumpToToday}
              className="mr-1 rounded-full border border-[#2A2A2A] bg-[#121212] px-2.5 py-1 text-[11px] font-medium text-[#9CA3AF] transition-colors hover:border-[#007BFF]/50 hover:text-white"
            >
              Today
            </button>
          )}
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Previous month"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2A2A2A] bg-[#121212] text-[#9CA3AF] transition-colors hover:border-[#007BFF]/50 hover:text-white active:scale-95"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onNextMonth}
            disabled={isCurrentMonth}
            aria-label="Next month"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2A2A2A] bg-[#121212] text-[#9CA3AF] transition-colors hover:border-[#007BFF]/50 hover:text-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Weekday Labels */}
      <div className="mb-1.5 grid grid-cols-7 text-center">
        {WEEKDAYS.map((dayName) => (
          <div
            key={dayName}
            className="py-1 text-[11px] font-medium uppercase tracking-wider text-[#9CA3AF]"
          >
            {dayName}
          </div>
        ))}
      </div>

      {/* Day Grid */}
      <div className="grid grid-cols-7 gap-y-1">
        {calendarCells.map((cell) => {
          if (cell.type === 'empty') {
            return <div key={cell.key} className="h-10" />;
          }

          const { day, dateStr, isToday, isFuture, isSelected, hasWorkout } = cell;

          let buttonStyle =
            'text-white hover:bg-[#2A2A2A]/70';
          if (isFuture) {
            buttonStyle = 'text-[#9CA3AF]/30 cursor-not-allowed';
          } else if (isSelected) {
            buttonStyle =
              'bg-[#007BFF] text-white font-semibold shadow-sm shadow-[#007BFF]/30';
          } else if (isToday) {
            buttonStyle =
              'border border-[#007BFF]/70 bg-[#007BFF]/10 text-white font-semibold hover:bg-[#007BFF]/20';
          } else if (hasWorkout) {
            buttonStyle =
              'bg-[#121212] text-white font-medium hover:bg-[#2A2A2A]';
          }

          return (
            <div key={cell.key} className="flex items-center justify-center">
              <button
                type="button"
                disabled={isFuture}
                onClick={() => onSelectDate(dateStr)}
                className={`relative flex h-9 w-9 flex-col items-center justify-center rounded-xl text-xs transition-all active:scale-95 ${buttonStyle}`}
              >
                <span>{day}</span>
                {hasWorkout && (
                  <span
                    className={`absolute bottom-1 h-1 w-1 rounded-full ${
                      isSelected ? 'bg-white' : 'bg-[#007BFF]'
                    }`}
                  />
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="mt-3 flex items-center justify-between border-t border-[#2A2A2A] pt-2.5 text-[11px] text-[#9CA3AF]">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-[#007BFF]" />
            Logged workout
          </span>
        </div>
        <span>Tap any date to inspect</span>
      </div>
    </section>
  );
}
