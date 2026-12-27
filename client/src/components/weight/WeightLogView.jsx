import { useState, useEffect, useMemo } from 'react';
import {
  Scale,
  Calendar,
  Edit2,
  Trash2,
  Check,
  X,
  TrendingDown,
  TrendingUp,
  Minus,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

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

const formatTimestamp = (ts) => {
  if (!ts) return '';
  const dt = new Date(ts);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
};

const sanitizeDecimalInput = (raw) => {
  const cleaned = raw.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length > 2) {
    return `${parts[0]}.${parts.slice(1).join('').slice(0, 2)}`;
  }
  if (parts.length === 2) {
    return `${parts[0]}.${parts[1].slice(0, 2)}`;
  }
  return cleaned;
};

function WeightDatePickerModal({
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
      aria-label="Select weigh-in date"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm overflow-hidden rounded-t-3xl sm:rounded-2xl border border-[#282B36] bg-gradient-to-b from-[#1A1C22] to-[#121318] pxs-sheen shadow-[0_24px_64px_rgba(0,0,0,0.85)] pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Sky Telemetry Rail */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, #38BDF8 50%, transparent 100%)',
            boxShadow: '0 0 14px rgba(56, 189, 248, 0.55)',
          }}
        />
        <div
          className="pointer-events-none absolute -top-12 -left-10 h-28 w-28 rounded-full opacity-[0.16] blur-3xl"
          style={{ backgroundColor: '#38BDF8' }}
        />

        {/* Modal Header */}
        <div className="relative z-[1] flex items-center justify-between gap-3 border-b border-[#22252F] px-4 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/12 text-[#7DD3FC]">
              <Calendar className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#7DD3FC]">
                Weigh-In Date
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
                  'bg-[#38BDF8]/10 border-[#38BDF8]/35 text-white font-bold hover:bg-[#38BDF8]/18 hover:border-[#38BDF8]/55';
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
                          : 'bg-[#38BDF8] shadow-[0_0_6px_rgba(56,189,248,0.75)]'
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
                <span className="h-[3px] w-3 rounded-full bg-[#38BDF8]" />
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

export default function WeightLogView({
  logs,
  goal,
  onSaveWeight,
  onUpdateWeight,
  onDeleteWeight,
  saving,
}) {
  const todayStr = useMemo(() => getTodayLocal(), []);

  const [date, setDate] = useState(getTodayLocal);
  const [weightInput, setWeightInput] = useState('');
  const [formError, setFormError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editWeight, setEditWeight] = useState('');
  const [editDate, setEditDate] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // 'quick' | 'edit' | null
  const [datePickerTarget, setDatePickerTarget] = useState(null);

  const sortedLogs = useMemo(() => {
    return [...logs].sort((a, b) => {
      const cmp = (b.date || '').localeCompare(a.date || '');
      if (cmp !== 0) return cmp;
      return new Date(b.timestamp || 0) - new Date(a.timestamp || 0);
    });
  }, [logs]);

  const loggedDateSet = useMemo(() => {
    const set = new Set();
    logs.forEach((item) => {
      if (item.date) set.add(item.date);
    });
    return set;
  }, [logs]);

  const existingForDate = useMemo(
    () => sortedLogs.find((item) => item.date === date) || null,
    [sortedLogs, date]
  );

  useEffect(() => {
    if (existingForDate) {
      setWeightInput(Number(existingForDate.weightKg).toFixed(2));
    } else {
      setWeightInput('');
    }
    setFormError('');
  }, [date, existingForDate?._id]);

  const isBulkingGoal = useMemo(() => {
    if (!goal || goal.targetWeightKg == null || goal.startWeightKg == null) {
      return false;
    }
    return Number(goal.targetWeightKg) > Number(goal.startWeightKg);
  }, [goal]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const parsed = parseFloat(weightInput);
    if (Number.isNaN(parsed) || parsed < 20 || parsed > 350) {
      setFormError('Enter a valid weight between 20.00 and 350.00 kg.');
      return;
    }

    const rounded = Math.round(parsed * 100) / 100;

    if (existingForDate) {
      await onUpdateWeight(existingForDate._id, {
        date,
        weightKg: rounded,
        timestamp: new Date().toISOString(),
      });
    } else {
      await onSaveWeight({
        date,
        weightKg: rounded,
        timestamp: new Date().toISOString(),
      });
    }
  };

  const startInlineEdit = (item) => {
    setConfirmDeleteId(null);
    setEditingId(item._id);
    setEditWeight(Number(item.weightKg).toFixed(2));
    setEditDate(item.date);
  };

  const cancelInlineEdit = () => {
    setEditingId(null);
    setEditWeight('');
    setEditDate('');
  };

  const submitInlineEdit = async (id) => {
    const parsed = parseFloat(editWeight);
    if (Number.isNaN(parsed) || parsed < 20 || parsed > 350 || !editDate) {
      return;
    }
    const rounded = Math.round(parsed * 100) / 100;
    const ok = await onUpdateWeight(id, {
      date: editDate,
      weightKg: rounded,
      timestamp: new Date().toISOString(),
    });
    if (ok) {
      cancelInlineEdit();
    }
  };

  const handleConfirmDelete = async (id) => {
    const ok = await onDeleteWeight(id);
    if (ok) {
      setConfirmDeleteId(null);
    }
  };

  const getDeltaMeta = (delta) => {
    if (delta === null) return null;
    const abs = Math.abs(delta);
    if (abs < 0.005) {
      return {
        label: '0.00',
        colorClass: 'text-[#9CA3AF]',
        Icon: Minus,
      };
    }
    const isPositive = delta > 0;
    const isFavorable = isBulkingGoal ? isPositive : !isPositive;
    return {
      label: `${isPositive ? '+' : '-'}${abs.toFixed(2)}`,
      colorClass: isFavorable ? 'text-[#34D399]' : 'text-[#FB7185]',
      Icon: isPositive ? TrendingUp : TrendingDown,
    };
  };

  return (
    <div className="space-y-4">
      {/* Quick Log Input Card */}
      <form
        onSubmit={handleSubmit}
        className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen p-4 space-y-4 shadow-[0_14px_36px_rgba(0,0,0,0.45)]"
      >
        {/* Top Sky Telemetry Rail */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, #38BDF8 50%, transparent 100%)',
            opacity: 0.75,
          }}
        />

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/12 text-[#7DD3FC]">
              <Scale className="w-4 h-4" />
            </div>
            <h2 className="text-[15px] font-extrabold tracking-tight text-white">
              Quick Weigh-In
            </h2>
          </div>
          {existingForDate && (
            <span className="shrink-0 font-mono text-[10px] font-bold tabular-nums px-2.5 py-1 rounded-full bg-[#34D399]/12 text-[#34D399] border border-[#34D399]/30">
              {Number(existingForDate.weightKg).toFixed(2)} kg logged
            </span>
          )}
        </div>

        <div className="grid grid-cols-5 gap-2.5">
          {/* Weight Input */}
          <div className="col-span-3">
            <label className="block text-[11px] font-semibold text-[#9CA3AF] mb-1.5">
              Weight (kg)
            </label>
            <div className="relative">
              <input
                type="text"
                inputMode="decimal"
                placeholder="62.55"
                value={weightInput}
                onChange={(e) => setWeightInput(sanitizeDecimalInput(e.target.value))}
                className="min-h-[48px] w-full rounded-xl bg-[#0F1015] border border-[#262934] focus:border-pxs-accent focus:outline-none px-3.5 py-2.5 pr-11 font-mono text-xl font-bold text-white tabular-nums placeholder:text-[#4B5563] transition"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-[#6B7280]">
                kg
              </span>
            </div>
          </div>

          {/* Custom Popup Date Trigger */}
          <div className="col-span-2">
            <label className="block text-[11px] font-semibold text-[#9CA3AF] mb-1.5">
              Date
            </label>
            <button
              type="button"
              onClick={() => setDatePickerTarget('quick')}
              className="flex min-h-[48px] w-full items-center justify-between gap-1.5 rounded-xl bg-[#0F1015] border border-[#262934] hover:border-[#3A3F50] focus:border-pxs-accent focus:outline-none px-3 py-2.5 text-left active:scale-[0.98] transition"
            >
              <span className="truncate font-mono text-xs font-bold tabular-nums text-white">
                {formatCompactDate(date, todayStr)}
              </span>
              <Calendar className="h-4 w-4 shrink-0 text-[#7DD3FC]" />
            </button>
          </div>
        </div>

        {formError && (
          <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#FCA5A5]">
            {formError}
          </div>
        )}

        <button
          type="submit"
          disabled={saving || !weightInput}
          className="w-full min-h-[48px] rounded-xl font-semibold text-sm text-white bg-pxs-accent hover:brightness-110 shadow-[0_8px_24px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition disabled:opacity-40 disabled:shadow-none disabled:cursor-not-allowed"
        >
          {saving
            ? 'Saving...'
            : existingForDate
            ? 'Update Weight'
            : 'Log Weight'}
        </button>
      </form>

      {/* History List */}
      <div className="rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen overflow-hidden shadow-[0_12px_32px_rgba(0,0,0,0.4)]">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#22252F] bg-[#14161D]/70">
          <div className="flex items-center gap-2">
            <span className="text-[13px] font-bold tracking-tight text-white">
              Weigh-In History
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
              <Scale className="w-5 h-5" />
            </div>
            <p className="text-sm font-bold tracking-tight text-white">
              No weigh-ins yet
            </p>
            <p className="text-xs text-[#9CA3AF]">
              Log your first weight above to start tracking trends.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#1F222C] bg-[#0F1015]/60">
            {sortedLogs.map((item, idx) => {
              const prev = sortedLogs[idx + 1] || null;
              const delta = prev
                ? Number(item.weightKg) - Number(prev.weightKg)
                : null;
              const deltaMeta = getDeltaMeta(delta);
              const isEditing = editingId === item._id;
              const isConfirmingDelete = confirmDeleteId === item._id;

              return (
                <li key={item._id} className="px-4 py-3.5">
                  {isEditing ? (
                    <div className="space-y-2.5 rounded-xl bg-[#161820] border border-[#282C38] p-3">
                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setDatePickerTarget('edit')}
                          className="flex min-h-[40px] items-center justify-between gap-2 rounded-lg bg-[#0F1015] border border-[#282C38] hover:border-[#3A3F50] px-2.5 py-2 font-mono text-xs font-semibold tabular-nums text-white active:scale-[0.98] transition"
                        >
                          <span className="truncate">
                            {editDate || 'Select date'}
                          </span>
                          <Calendar className="h-3.5 w-3.5 shrink-0 text-[#7DD3FC]" />
                        </button>
                        <div className="relative">
                          <input
                            type="text"
                            inputMode="decimal"
                            value={editWeight}
                            onChange={(e) =>
                              setEditWeight(sanitizeDecimalInput(e.target.value))
                            }
                            className="min-h-[40px] w-full rounded-lg bg-[#0F1015] border border-[#282C38] focus:border-pxs-accent focus:outline-none px-2.5 py-2 pr-8 font-mono text-sm font-bold text-white tabular-nums transition"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-[11px] text-[#6B7280]">
                            kg
                          </span>
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={cancelInlineEdit}
                          className="flex min-h-[36px] items-center gap-1 px-3 rounded-lg text-xs font-semibold text-[#D1D5DB] bg-[#1E212B] border border-[#2C303D] hover:text-white active:scale-95 transition"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => submitInlineEdit(item._id)}
                          className="flex min-h-[36px] items-center gap-1 px-3.5 rounded-lg text-xs font-semibold text-white bg-pxs-accent hover:brightness-110 active:scale-95 transition disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-sm font-bold tracking-tight text-white">
                          <Calendar className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
                          <span>{formatDisplayDate(item.date)}</span>
                        </div>
                        <p className="font-mono text-[11px] tabular-nums text-[#9CA3AF] mt-0.5 pl-5">
                          {item.date}
                          {item.timestamp ? ` · ${formatTimestamp(item.timestamp)}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="text-right">
                          <div className="font-mono text-base font-bold text-white tabular-nums leading-tight">
                            {Number(item.weightKg).toFixed(2)}
                            <span className="text-[11px] font-medium text-[#6B7280] ml-0.5">
                              kg
                            </span>
                          </div>
                          {deltaMeta ? (
                            <div
                              className={`mt-0.5 flex items-center justify-end gap-0.5 font-mono text-[11px] font-semibold tabular-nums ${deltaMeta.colorClass}`}
                            >
                              <deltaMeta.Icon className="w-3 h-3" />
                              <span>{deltaMeta.label} kg</span>
                            </div>
                          ) : (
                            <div className="mt-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6B7280]">
                              Start
                            </div>
                          )}
                        </div>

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
                              onClick={() => startInlineEdit(item)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#181B23] border border-[#262934] text-[#9CA3AF] hover:border-[#3A3F50] hover:text-white active:scale-95 transition"
                              aria-label="Edit weight"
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
                              aria-label="Delete weight"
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
      <WeightDatePickerModal
        isOpen={Boolean(datePickerTarget)}
        selectedDate={datePickerTarget === 'edit' ? editDate : date}
        todayStr={todayStr}
        loggedDateSet={loggedDateSet}
        onSelect={(pickedDate) => {
          if (datePickerTarget === 'edit') {
            setEditDate(pickedDate);
          } else {
            setDate(pickedDate);
          }
        }}
        onClose={() => setDatePickerTarget(null)}
      />
    </div>
  );
}
