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
} from 'lucide-react';

const getTodayLocal = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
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

export default function WeightLogView({
  logs,
  goal,
  onSaveWeight,
  onUpdateWeight,
  onDeleteWeight,
  saving,
}) {
  const [date, setDate] = useState(getTodayLocal);
  const [weightInput, setWeightInput] = useState('');
  const [formError, setFormError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editWeight, setEditWeight] = useState('');
  const [editDate, setEditDate] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const sortedLogs = useMemo(() => {
    return [...logs].sort((a, b) => {
      const cmp = (b.date || '').localeCompare(a.date || '');
      if (cmp !== 0) return cmp;
      return new Date(b.timestamp || 0) - new Date(a.timestamp || 0);
    });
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
      colorClass: isFavorable ? 'text-emerald-400' : 'text-rose-400',
      Icon: isPositive ? TrendingUp : TrendingDown,
    };
  };

  return (
    <div className="space-y-5">
      {/* Quick Log Input Card */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-4 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#007BFF]" />
            <h2 className="text-sm font-semibold text-white tracking-wide">
              Quick Weigh-In
            </h2>
          </div>
          {existingForDate && (
            <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[#007BFF]/15 text-[#007BFF] border border-[#007BFF]/30">
              Logged: {Number(existingForDate.weightKg).toFixed(2)} kg
            </span>
          )}
        </div>

        <div className="grid grid-cols-5 gap-3">
          {/* Weight Input */}
          <div className="col-span-3">
            <label className="block text-[11px] uppercase tracking-wider text-[#9CA3AF] mb-1.5">
              Weight (kg)
            </label>
            <div className="relative">
              <input
                type="text"
                inputMode="decimal"
                placeholder="62.55"
                value={weightInput}
                onChange={(e) => setWeightInput(sanitizeDecimalInput(e.target.value))}
                className="w-full rounded-xl bg-[#121212] border border-[#2A2A2A] focus:border-[#007BFF] focus:outline-none px-3.5 py-3 pr-10 text-xl font-bold text-white tabular-nums placeholder:text-[#4B5563]"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-[#9CA3AF]">
                kg
              </span>
            </div>
          </div>

          {/* Date Picker */}
          <div className="col-span-2">
            <label className="block text-[11px] uppercase tracking-wider text-[#9CA3AF] mb-1.5">
              Date
            </label>
            <div className="relative">
              <input
                type="date"
                value={date}
                max={getTodayLocal()}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-xl bg-[#121212] border border-[#2A2A2A] focus:border-[#007BFF] focus:outline-none px-2.5 py-3 text-xs font-medium text-white [color-scheme:dark]"
              />
            </div>
          </div>
        </div>

        {formError && (
          <p className="text-xs text-rose-400">{formError}</p>
        )}

        <button
          type="submit"
          disabled={saving || !weightInput}
          className="w-full py-3 rounded-xl font-semibold text-sm text-white bg-[#007BFF] hover:bg-[#0069D9] active:scale-[0.99] transition disabled:opacity-45 disabled:cursor-not-allowed"
        >
          {saving
            ? 'Saving...'
            : existingForDate
            ? 'Update Weight'
            : 'Log Weight'}
        </button>
      </form>

      {/* History List */}
      <div className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#2A2A2A]">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
            History ({sortedLogs.length})
          </span>
          <span className="text-[11px] text-[#9CA3AF]">
            Swipe left for Stats →
          </span>
        </div>

        {sortedLogs.length === 0 ? (
          <div className="px-4 py-10 text-center space-y-1.5">
            <Scale className="w-7 h-7 text-[#4B5563] mx-auto" />
            <p className="text-sm font-medium text-white">No weigh-ins yet</p>
            <p className="text-xs text-[#9CA3AF]">
              Log your first weight above to start tracking trends.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#2A2A2A]">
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
                    <div className="space-y-2.5">
                      <div className="grid grid-cols-2 gap-2.5">
                        <input
                          type="date"
                          value={editDate}
                          max={getTodayLocal()}
                          onChange={(e) => setEditDate(e.target.value)}
                          className="rounded-lg bg-[#121212] border border-[#2A2A2A] focus:border-[#007BFF] focus:outline-none px-2.5 py-2 text-xs text-white [color-scheme:dark]"
                        />
                        <div className="relative">
                          <input
                            type="text"
                            inputMode="decimal"
                            value={editWeight}
                            onChange={(e) =>
                              setEditWeight(sanitizeDecimalInput(e.target.value))
                            }
                            className="w-full rounded-lg bg-[#121212] border border-[#2A2A2A] focus:border-[#007BFF] focus:outline-none px-2.5 py-2 pr-8 text-sm font-semibold text-white tabular-nums"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] text-[#9CA3AF]">
                            kg
                          </span>
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={cancelInlineEdit}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-[#9CA3AF] bg-[#121212] border border-[#2A2A2A]"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => submitInlineEdit(item._id)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#007BFF]"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-sm font-medium text-white">
                          <Calendar className="w-3.5 h-3.5 text-[#9CA3AF] shrink-0" />
                          <span>{formatDisplayDate(item.date)}</span>
                        </div>
                        <p className="text-[11px] text-[#9CA3AF] mt-0.5 pl-5">
                          {item.date}
                          {item.timestamp ? ` · ${formatTimestamp(item.timestamp)}` : ''}
                        </p>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <div className="text-base font-bold text-white tabular-nums">
                            {Number(item.weightKg).toFixed(2)}
                            <span className="text-xs font-normal text-[#9CA3AF] ml-0.5">
                              kg
                            </span>
                          </div>
                          {deltaMeta ? (
                            <div
                              className={`flex items-center justify-end gap-0.5 text-[11px] font-medium tabular-nums ${deltaMeta.colorClass}`}
                            >
                              <deltaMeta.Icon className="w-3 h-3" />
                              <span>{deltaMeta.label} kg</span>
                            </div>
                          ) : (
                            <div className="text-[11px] text-[#6B7280]">Start</div>
                          )}
                        </div>

                        {isConfirmingDelete ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleConfirmDelete(item._id)}
                              className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-rose-500/20 text-rose-400 border border-rose-500/40"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="p-1 rounded-lg text-[#9CA3AF] hover:text-white"
                              aria-label="Cancel delete"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startInlineEdit(item)}
                              className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-[#2A2A2A] transition"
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
                              className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-rose-400 hover:bg-[#2A2A2A] transition"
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
    </div>
  );
}
