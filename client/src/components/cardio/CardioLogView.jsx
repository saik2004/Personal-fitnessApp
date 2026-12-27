import { useState, useEffect, useMemo } from 'react';
import {
  Activity,
  Clock,
  Route,
  Footprints,
  StickyNote,
  Calendar,
  Edit2,
  Trash2,
  Check,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

const ACTIVITY_PRESETS = [
  'Walk (LISS)',
  'Run',
  'Incline Treadmill',
  'Cycling',
  'Skipping',
  'Custom',
];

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

const getTodayLocal = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getYesterdayLocal = () => {
  const dt = new Date();
  dt.setDate(dt.getDate() - 1);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatDateKey = (year, monthIndex, day) => {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
};

const formatDisplayDate = (dateStr) => {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
};

const formatCompactDate = (dateStr, todayStr) => {
  if (!dateStr) return 'Select';
  if (dateStr === todayStr) return 'Today';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
};

function CardioDatePickerModal({
  isOpen,
  selectedDate,
  todayStr,
  loggedDateSet,
  onSelect,
  onClose,
}) {
  const initialParts = useMemo(() => {
    const base = selectedDate || todayStr;
    const [y, m] = base.split('-').map(Number);
    return { year: y, month: m - 1 };
  }, [selectedDate, todayStr]);

  const [viewYear, setViewYear] = useState(initialParts.year);
  const [viewMonth, setViewMonth] = useState(initialParts.month);

  useEffect(() => {
    if (!isOpen) return;
    setViewYear(initialParts.year);
    setViewMonth(initialParts.month);
  }, [isOpen, initialParts.year, initialParts.month]);

  const todayParts = useMemo(() => {
    const [y, m] = todayStr.split('-').map(Number);
    return { year: y, month: m - 1 };
  }, [todayStr]);

  const yesterdayStr = useMemo(() => getYesterdayLocal(), []);

  const isCurrentMonth =
    viewYear === todayParts.year && viewMonth === todayParts.month;

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;

    const cells = [];
    for (let i = 0; i < startOffset; i += 1) {
      cells.push({ type: 'empty', key: `empty-${i}` });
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
        hasLog: loggedDateSet.has(dateStr),
      });
    }

    return cells;
  }, [viewYear, viewMonth, todayStr, selectedDate, loggedDateSet]);

  if (!isOpen) return null;

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (isCurrentMonth) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#060608]/80 backdrop-blur-md p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Select cardio session date"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm overflow-hidden rounded-t-3xl sm:rounded-2xl border border-[#282B36] bg-gradient-to-b from-[#1A1C22] to-[#121318] pxs-sheen shadow-[0_24px_64px_rgba(0,0,0,0.85)] pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Emerald Telemetry Rail */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, #34D399 50%, transparent 100%)',
            boxShadow: '0 0 14px rgba(52, 211, 153, 0.55)',
          }}
        />
        <div
          className="pointer-events-none absolute -top-12 -left-10 h-28 w-28 rounded-full opacity-[0.16] blur-3xl"
          style={{ backgroundColor: '#34D399' }}
        />

        {/* Modal Header */}
        <div className="relative z-[1] flex items-center justify-between gap-3 border-b border-[#22252F] px-4 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#34D399]/30 bg-[#34D399]/12 text-[#34D399]">
              <Calendar className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#34D399]">
                Session Date
              </p>
              <h3 className="truncate text-sm font-extrabold tracking-tight text-white">
                {formatDisplayDate(selectedDate || todayStr)}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close calendar"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#2C303D] bg-[#1E2028] hover:border-[#3A3F50] hover:bg-[#252834] text-[#9CA3AF] hover:text-white active:scale-95 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Calendar Body */}
        <div className="relative z-[1] p-4">
          {/* Month Controls */}
          <div className="mb-3 flex items-center justify-between gap-2">
            <h4 className="text-[15px] font-extrabold tracking-tight tabular-nums text-white">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </h4>

            <div className="flex items-center gap-1.5">
              {!isCurrentMonth && (
                <button
                  type="button"
                  onClick={() => {
                    setViewYear(todayParts.year);
                    setViewMonth(todayParts.month);
                  }}
                  className="h-8 rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/12 hover:bg-[#F59E0B]/20 px-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#FCD34D] active:scale-95 transition"
                >
                  Today
                </button>
              )}
              <button
                type="button"
                onClick={handlePrevMonth}
                aria-label="Previous month"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2C303D] bg-[#1E2028] hover:border-[#3A3F50] hover:bg-[#252834] text-[#9CA3AF] hover:text-white active:scale-95 transition"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleNextMonth}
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

              const { day, dateStr, isToday, isFuture, isSelected, hasLog } =
                cell;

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
              } else if (hasLog) {
                buttonStyle =
                  'bg-[#34D399]/10 border-[#34D399]/35 text-white font-bold hover:bg-[#34D399]/18 hover:border-[#34D399]/55';
              }

              return (
                <button
                  key={cell.key}
                  type="button"
                  disabled={isFuture}
                  onClick={() => {
                    onSelect(dateStr);
                    onClose();
                  }}
                  className={`relative flex h-10 w-full flex-col items-center justify-center rounded-xl border font-mono text-xs tabular-nums transition-all active:scale-95 ${buttonStyle}`}
                >
                  {isToday && !isSelected && (
                    <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#F59E0B] shadow-[0_0_6px_rgba(245,158,11,0.85)]" />
                  )}

                  <span className="leading-none">{day}</span>

                  {hasLog && (
                    <span
                      className={`mt-1 h-[2.5px] w-3.5 rounded-full ${
                        isSelected
                          ? 'bg-white'
                          : 'bg-[#34D399] shadow-[0_0_6px_rgba(52,211,153,0.75)]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick-Pick Footer & Legend */}
          <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#22252F] pt-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onSelect(todayStr);
                  onClose();
                }}
                className={`h-8 rounded-lg border px-2.5 text-xs font-semibold active:scale-95 transition ${
                  selectedDate === todayStr
                    ? 'border-pxs-accent/60 bg-pxs-accent/18 text-white'
                    : 'border-[#2C303D] bg-[#1E2028] text-[#D1D5DB] hover:text-white'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => {
                  onSelect(yesterdayStr);
                  onClose();
                }}
                className={`h-8 rounded-lg border px-2.5 text-xs font-semibold active:scale-95 transition ${
                  selectedDate === yesterdayStr
                    ? 'border-pxs-accent/60 bg-pxs-accent/18 text-white'
                    : 'border-[#2C303D] bg-[#1E2028] text-[#D1D5DB] hover:text-white'
                }`}
              >
                Yesterday
              </button>
            </div>

            <div className="flex items-center gap-2.5 text-[11px] text-[#9CA3AF]">
              <span className="flex items-center gap-1.5 font-medium">
                <span className="h-[3px] w-3 rounded-full bg-[#34D399]" />
                Logged
              </span>
              <span className="flex items-center gap-1.5 font-medium">
                <span className="h-2.5 w-2.5 rounded-[4px] border border-[#F59E0B]/70 bg-[#F59E0B]/20" />
                Today
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CardioLogView({
  logs,
  onSaveCardio,
  onUpdateCardio,
  onDeleteCardio,
  saving,
}) {
  const todayStr = useMemo(() => getTodayLocal(), []);

  const [selectedChip, setSelectedChip] = useState('Walk (LISS)');
  const [customActivity, setCustomActivity] = useState('');
  const [durationMin, setDurationMin] = useState('');
  const [distanceKm, setDistanceKm] = useState('');
  const [steps, setSteps] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(getTodayLocal);
  const [formError, setFormError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({
    activityType: '',
    durationMin: '',
    distanceKm: '',
    steps: '',
    note: '',
    date: '',
  });
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // 'quick' | 'edit' | null
  const [datePickerTarget, setDatePickerTarget] = useState(null);

  const sortedLogs = useMemo(() => {
    return [...logs].sort((a, b) => {
      const cmp = (b.date || '').localeCompare(a.date || '');
      if (cmp !== 0) return cmp;
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });
  }, [logs]);

  const loggedDateSet = useMemo(() => {
    const set = new Set();
    logs.forEach((item) => {
      if (item.date) set.add(item.date);
    });
    return set;
  }, [logs]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const activityType =
      selectedChip === 'Custom' ? customActivity.trim() : selectedChip;

    if (!activityType) {
      setFormError('Enter a custom activity name.');
      return;
    }

    const parsedDuration = parseFloat(durationMin);
    if (Number.isNaN(parsedDuration) || parsedDuration <= 0) {
      setFormError('Duration must be greater than 0 minutes.');
      return;
    }

    const parsedDistance =
      distanceKm !== '' ? parseFloat(distanceKm) : null;
    const parsedSteps = steps !== '' ? parseInt(steps, 10) : null;

    const ok = await onSaveCardio({
      date,
      activityType,
      durationMin: Math.round(parsedDuration * 10) / 10,
      distanceKm:
        parsedDistance !== null && !Number.isNaN(parsedDistance)
          ? Math.round(parsedDistance * 100) / 100
          : null,
      steps:
        parsedSteps !== null && !Number.isNaN(parsedSteps) ? parsedSteps : null,
      note: note.trim(),
    });

    if (ok) {
      setDurationMin('');
      setDistanceKm('');
      setSteps('');
      setNote('');
      if (selectedChip === 'Custom') {
        setCustomActivity('');
      }
    }
  };

  const startEdit = (item) => {
    setConfirmDeleteId(null);
    setEditingId(item._id);
    setEditForm({
      activityType: item.activityType || '',
      durationMin: item.durationMin != null ? String(item.durationMin) : '',
      distanceKm: item.distanceKm != null ? String(item.distanceKm) : '',
      steps: item.steps != null ? String(item.steps) : '',
      note: item.note || '',
      date: item.date || getTodayLocal(),
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
  };

  const submitEdit = async (id) => {
    const parsedDuration = parseFloat(editForm.durationMin);
    if (
      !editForm.activityType.trim() ||
      Number.isNaN(parsedDuration) ||
      parsedDuration <= 0 ||
      !editForm.date
    ) {
      return;
    }

    const parsedDistance =
      editForm.distanceKm !== '' ? parseFloat(editForm.distanceKm) : null;
    const parsedSteps = editForm.steps !== '' ? parseInt(editForm.steps, 10) : null;

    const ok = await onUpdateCardio(id, {
      date: editForm.date,
      activityType: editForm.activityType.trim(),
      durationMin: Math.round(parsedDuration * 10) / 10,
      distanceKm:
        parsedDistance !== null && !Number.isNaN(parsedDistance)
          ? Math.round(parsedDistance * 100) / 100
          : null,
      steps:
        parsedSteps !== null && !Number.isNaN(parsedSteps) ? parsedSteps : null,
      note: editForm.note.trim(),
    });

    if (ok) {
      setEditingId(null);
    }
  };

  const handleConfirmDelete = async (id) => {
    const ok = await onDeleteCardio(id);
    if (ok) {
      setConfirmDeleteId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Manual Cardio Form */}
      <form
        onSubmit={handleSubmit}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen p-4 space-y-4 shadow-[0_14px_36px_rgba(0,0,0,0.45)]"
      >
        {/* Top Emerald Telemetry Rail */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, #34D399 50%, transparent 100%)',
            opacity: 0.78,
          }}
        />

        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#34D399]/30 bg-[#34D399]/12 text-[#34D399]">
            <Activity className="w-4 h-4" />
          </div>
          <h2 className="text-[15px] font-extrabold tracking-tight text-white">
            Log Session
          </h2>
        </div>

        {/* Activity Chips */}
        <div className="flex flex-wrap gap-1.5">
          {ACTIVITY_PRESETS.map((chip) => {
            const active = selectedChip === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => setSelectedChip(chip)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border active:scale-95 transition ${
                  active
                    ? 'bg-[#34D399]/16 text-[#6EE7B7] border-[#34D399]/55 shadow-[0_0_12px_rgba(52,211,153,0.16)]'
                    : 'bg-[#0F1015] text-[#9CA3AF] border-[#252833] hover:border-[#363B4D] hover:text-white'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>

        {selectedChip === 'Custom' && (
          <div>
            <label className="block text-[11px] font-semibold text-[#9CA3AF] mb-1.5">
              Custom Activity
            </label>
            <input
              type="text"
              placeholder="e.g., Rowing, StairMaster, Lake Walk"
              value={customActivity}
              onChange={(e) => setCustomActivity(e.target.value)}
              className="min-h-[44px] w-full rounded-xl bg-[#0F1015] border border-[#262934] focus:border-pxs-accent focus:outline-none px-3.5 py-2.5 text-sm text-white placeholder:text-[#4B5563] transition"
            />
          </div>
        )}

        {/* Duration + Custom Popup Date */}
        <div className="grid grid-cols-5 gap-2.5">
          <div className="col-span-3">
            <label className="block text-[11px] font-semibold text-[#9CA3AF] mb-1.5">
              Duration (min) *
            </label>
            <div className="relative">
              <input
                type="number"
                inputMode="decimal"
                step="any"
                min="1"
                placeholder="45"
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
                required
                className="min-h-[46px] w-full rounded-xl bg-[#0F1015] border border-[#262934] focus:border-pxs-accent focus:outline-none px-3.5 py-2.5 pr-12 font-mono text-base font-bold text-white tabular-nums placeholder:text-[#4B5563] transition"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-[11px] font-semibold text-[#6B7280]">
                min
              </span>
            </div>
          </div>

          <div className="col-span-2">
            <label className="block text-[11px] font-semibold text-[#9CA3AF] mb-1.5">
              Date
            </label>
            <button
              type="button"
              onClick={() => setDatePickerTarget('quick')}
              className="flex min-h-[46px] w-full items-center justify-between gap-1.5 rounded-xl bg-[#0F1015] border border-[#262934] hover:border-[#3A3F50] focus:border-pxs-accent focus:outline-none px-3 py-2.5 text-left active:scale-[0.98] transition"
            >
              <span className="truncate font-mono text-xs font-bold tabular-nums text-white">
                {formatCompactDate(date, todayStr)}
              </span>
              <Calendar className="h-4 w-4 shrink-0 text-[#34D399]" />
            </button>
          </div>
        </div>

        {/* Optional Distance + Steps */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-[#9CA3AF] mb-1.5">
              Distance (km)
            </label>
            <div className="relative">
              <input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                placeholder="Optional"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                className="min-h-[44px] w-full rounded-xl bg-[#0F1015] border border-[#262934] focus:border-pxs-accent focus:outline-none px-3.5 py-2.5 pr-10 font-mono text-sm font-semibold text-white tabular-nums placeholder:font-sans placeholder:font-normal placeholder:text-[#4B5563] transition"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[11px] font-semibold text-[#6B7280]">
                km
              </span>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-[#9CA3AF] mb-1.5">
              Steps
            </label>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              placeholder="Optional"
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
              className="min-h-[44px] w-full rounded-xl bg-[#0F1015] border border-[#262934] focus:border-pxs-accent focus:outline-none px-3.5 py-2.5 font-mono text-sm font-semibold text-white tabular-nums placeholder:font-sans placeholder:font-normal placeholder:text-[#4B5563] transition"
            />
          </div>
        </div>

        {/* Optional Note */}
        <div>
          <label className="block text-[11px] font-semibold text-[#9CA3AF] mb-1.5">
            Note
          </label>
          <input
            type="text"
            placeholder="Optional (e.g., easy pace around lake)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="min-h-[44px] w-full rounded-xl bg-[#0F1015] border border-[#262934] focus:border-pxs-accent focus:outline-none px-3.5 py-2.5 text-sm text-white placeholder:text-[#4B5563] transition"
          />
        </div>

        {formError && (
          <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#FCA5A5]">
            {formError}
          </div>
        )}

        <button
          type="submit"
          disabled={saving || !durationMin}
          className="w-full min-h-[48px] rounded-xl font-semibold text-sm text-white bg-pxs-accent hover:brightness-110 shadow-[0_8px_24px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed"
        >
          {saving ? 'Saving...' : 'Log Cardio'}
        </button>
      </form>

      {/* Recent Cardio List */}
      <div className="rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen overflow-hidden shadow-[0_12px_32px_rgba(0,0,0,0.4)]">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#22252F] bg-[#14161D]/70">
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-bold tracking-tight text-white">
              Recent Sessions
            </span>
            <span className="rounded-md bg-[#0F1015] border border-[#252833] px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-[#9CA3AF]">
              {sortedLogs.length}
            </span>
          </div>
          <span className="font-mono text-[10px] font-medium text-[#6B7280]">
            Swipe left for Stats →
          </span>
        </div>

        {sortedLogs.length === 0 ? (
          <div className="px-4 py-10 text-center space-y-2">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-[#2C303D] bg-[#1E2028] text-[#6B7280]">
              <Activity className="w-5 h-5" />
            </div>
            <p className="text-sm font-bold tracking-tight text-white">
              No cardio logged yet
            </p>
            <p className="text-xs text-[#9CA3AF]">
              Pick an activity above and log your minutes.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#1F222C] bg-[#0F1015]/60">
            {sortedLogs.map((item) => {
              const isEditing = editingId === item._id;
              const isConfirmingDelete = confirmDeleteId === item._id;

              return (
                <li key={item._id} className="px-4 py-3.5">
                  {isEditing ? (
                    <div className="space-y-2.5 rounded-xl bg-[#161820] border border-[#282C38] p-3">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={editForm.activityType}
                          onChange={(e) =>
                            setEditForm((f) => ({
                              ...f,
                              activityType: e.target.value,
                            }))
                          }
                          placeholder="Activity"
                          className="min-h-[40px] rounded-lg bg-[#0F1015] border border-[#282C38] focus:border-pxs-accent focus:outline-none px-2.5 py-2 text-xs font-semibold text-white transition"
                        />
                        <button
                          type="button"
                          onClick={() => setDatePickerTarget('edit')}
                          className="flex min-h-[40px] items-center justify-between gap-2 rounded-lg bg-[#0F1015] border border-[#282C38] hover:border-[#3A3F50] px-2.5 py-2 font-mono text-xs font-semibold tabular-nums text-white active:scale-[0.98] transition"
                        >
                          <span className="truncate">
                            {editForm.date || 'Select date'}
                          </span>
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-[#34D399]" />
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="number"
                          inputMode="decimal"
                          step="any"
                          placeholder="Min"
                          value={editForm.durationMin}
                          onChange={(e) =>
                            setEditForm((f) => ({
                              ...f,
                              durationMin: e.target.value,
                            }))
                          }
                          className="min-h-[40px] rounded-lg bg-[#0F1015] border border-[#282C38] focus:border-pxs-accent focus:outline-none px-2.5 py-2 font-mono text-xs font-semibold tabular-nums text-white transition"
                        />
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          placeholder="km"
                          value={editForm.distanceKm}
                          onChange={(e) =>
                            setEditForm((f) => ({
                              ...f,
                              distanceKm: e.target.value,
                            }))
                          }
                          className="min-h-[40px] rounded-lg bg-[#0F1015] border border-[#282C38] focus:border-pxs-accent focus:outline-none px-2.5 py-2 font-mono text-xs font-semibold tabular-nums text-white transition"
                        />
                        <input
                          type="number"
                          inputMode="numeric"
                          placeholder="Steps"
                          value={editForm.steps}
                          onChange={(e) =>
                            setEditForm((f) => ({ ...f, steps: e.target.value }))
                          }
                          className="min-h-[40px] rounded-lg bg-[#0F1015] border border-[#282C38] focus:border-pxs-accent focus:outline-none px-2.5 py-2 font-mono text-xs font-semibold tabular-nums text-white transition"
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="Note"
                        value={editForm.note}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, note: e.target.value }))
                        }
                        className="min-h-[40px] w-full rounded-lg bg-[#0F1015] border border-[#282C38] focus:border-pxs-accent focus:outline-none px-2.5 py-2 text-xs text-white transition"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={cancelEdit}
                          className="flex min-h-[36px] items-center gap-1 px-3 rounded-lg text-xs font-semibold text-[#D1D5DB] bg-[#1E212B] border border-[#2C303D] hover:text-white active:scale-95 transition"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => submitEdit(item._id)}
                          className="flex min-h-[36px] items-center gap-1 px-3.5 rounded-lg text-xs font-semibold text-white bg-pxs-accent hover:brightness-110 active:scale-95 transition disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-extrabold tracking-tight text-white">
                            {item.activityType}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-[#9CA3AF]">
                            <Calendar className="w-3 h-3 text-[#6B7280]" />
                            {formatDisplayDate(item.date)}
                          </span>
                        </div>

                        <div className="flex items-center flex-wrap gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-md border border-[#34D399]/30 bg-[#34D399]/10 px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums text-[#34D399]">
                            <Clock className="w-3 h-3" />
                            {item.durationMin} min
                          </span>
                          {item.distanceKm != null && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#7DD3FC]">
                              <Route className="w-3 h-3" />
                              {Number(item.distanceKm).toFixed(2)} km
                            </span>
                          )}
                          {item.steps != null && (
                            <span className="inline-flex items-center gap-1 rounded-md border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#FCD34D]">
                              <Footprints className="w-3 h-3" />
                              {Number(item.steps).toLocaleString()} steps
                            </span>
                          )}
                        </div>

                        {item.note && (
                          <p className="flex items-start gap-1.5 border-l-2 border-[#323646] pl-2 text-xs text-[#9CA3AF]">
                            <StickyNote className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#6B7280]" />
                            <span className="break-words leading-relaxed">{item.note}</span>
                          </p>
                        )}
                      </div>

                      <div className="shrink-0">
                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleConfirmDelete(item._id)}
                              className="min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold bg-[#EF4444]/15 text-[#EF4444] border border-[#EF4444]/40 hover:bg-[#EF4444]/25 active:scale-95 transition"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1E2028] border border-[#2C303D] text-[#9CA3AF] hover:text-white active:scale-95 transition"
                              aria-label="Cancel delete"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEdit(item)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#181B23] border border-[#262934] text-[#9CA3AF] hover:border-[#3A3F50] hover:text-white active:scale-95 transition"
                              aria-label="Edit cardio"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingId(null);
                                setConfirmDeleteId(item._id);
                              }}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#181B23] border border-[#262934] text-[#9CA3AF] hover:border-[#EF4444]/40 hover:bg-[#EF4444]/12 hover:text-[#EF4444] active:scale-95 transition"
                              aria-label="Delete cardio"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Custom Date Picker Popup Modal */}
      <CardioDatePickerModal
        isOpen={Boolean(datePickerTarget)}
        selectedDate={datePickerTarget === 'edit' ? editForm.date : date}
        todayStr={todayStr}
        loggedDateSet={loggedDateSet}
        onSelect={(pickedDate) => {
          if (datePickerTarget === 'edit') {
            setEditForm((f) => ({ ...f, date: pickedDate }));
          } else {
            setDate(pickedDate);
          }
        }}
        onClose={() => setDatePickerTarget(null)}
      />
    </div>
  );
}
