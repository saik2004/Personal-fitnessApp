import { useState, useMemo } from 'react';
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
} from 'lucide-react';

const ACTIVITY_PRESETS = [
  'Walk (LISS)',
  'Run',
  'Incline Treadmill',
  'Cycling',
  'Skipping',
  'Custom',
];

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

export default function CardioLogView({
  logs,
  onSaveCardio,
  onUpdateCardio,
  onDeleteCardio,
  saving,
}) {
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

  const sortedLogs = useMemo(() => {
    return [...logs].sort((a, b) => {
      const cmp = (b.date || '').localeCompare(a.date || '');
      if (cmp !== 0) return cmp;
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });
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
    const parsedSteps =
      editForm.steps !== '' ? parseInt(editForm.steps, 10) : null;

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
    <div className="space-y-5">
      {/* Manual Cardio Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-4 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#007BFF]" />
          <h2 className="text-sm font-semibold text-white">Log Session</h2>
        </div>

        {/* Activity Chips */}
        <div className="flex flex-wrap gap-2">
          {ACTIVITY_PRESETS.map((chip) => {
            const active = selectedChip === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => setSelectedChip(chip)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                  active
                    ? 'bg-[#007BFF] text-white border-[#007BFF]'
                    : 'bg-[#121212] text-[#9CA3AF] border-[#2A2A2A] hover:text-white'
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>

        {selectedChip === 'Custom' && (
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#9CA3AF] mb-1">
              Custom Activity
            </label>
            <input
              type="text"
              placeholder="e.g., Rowing, StairMaster, Lake Walk"
              value={customActivity}
              onChange={(e) => setCustomActivity(e.target.value)}
              className="w-full rounded-xl bg-[#121212] border border-[#2A2A2A] focus:border-[#007BFF] focus:outline-none px-3 py-2.5 text-sm text-white placeholder:text-[#4B5563]"
            />
          </div>
        )}

        {/* Duration + Date */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#9CA3AF] mb-1">
              Duration (min) *
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="any"
              min="1"
              placeholder="45"
              value={durationMin}
              onChange={(e) => setDurationMin(e.target.value)}
              required
              className="w-full rounded-xl bg-[#121212] border border-[#2A2A2A] focus:border-[#007BFF] focus:outline-none px-3 py-2.5 text-sm font-semibold text-white tabular-nums placeholder:text-[#4B5563]"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#9CA3AF] mb-1">
              Date
            </label>
            <input
              type="date"
              value={date}
              max={getTodayLocal()}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-xl bg-[#121212] border border-[#2A2A2A] focus:border-[#007BFF] focus:outline-none px-2.5 py-2.5 text-xs font-medium text-white [color-scheme:dark]"
            />
          </div>
        </div>

        {/* Optional Distance + Steps */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#9CA3AF] mb-1">
              Distance (km)
            </label>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="Optional"
              value={distanceKm}
              onChange={(e) => setDistanceKm(e.target.value)}
              className="w-full rounded-xl bg-[#121212] border border-[#2A2A2A] focus:border-[#007BFF] focus:outline-none px-3 py-2.5 text-sm text-white tabular-nums placeholder:text-[#4B5563]"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-wider text-[#9CA3AF] mb-1">
              Steps
            </label>
            <input
              type="number"
              inputMode="numeric"
              min="0"
              placeholder="Optional"
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
              className="w-full rounded-xl bg-[#121212] border border-[#2A2A2A] focus:border-[#007BFF] focus:outline-none px-3 py-2.5 text-sm text-white tabular-nums placeholder:text-[#4B5563]"
            />
          </div>
        </div>

        {/* Optional Note */}
        <div>
          <label className="block text-[11px] uppercase tracking-wider text-[#9CA3AF] mb-1">
            Note
          </label>
          <input
            type="text"
            placeholder="Optional (e.g., easy pace around lake)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full rounded-xl bg-[#121212] border border-[#2A2A2A] focus:border-[#007BFF] focus:outline-none px-3 py-2.5 text-sm text-white placeholder:text-[#4B5563]"
          />
        </div>

        {formError && <p className="text-xs text-rose-400">{formError}</p>}

        <button
          type="submit"
          disabled={saving || !durationMin}
          className="w-full py-3 rounded-xl font-semibold text-sm text-white bg-[#007BFF] hover:bg-[#0069D9] active:scale-[0.99] transition disabled:opacity-45 disabled:cursor-not-allowed"
        >
          {saving ? 'Saving...' : 'Log Cardio'}
        </button>
      </form>

      {/* Recent Cardio List */}
      <div className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#2A2A2A]">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
            Recent Sessions ({sortedLogs.length})
          </span>
          <span className="text-[11px] text-[#9CA3AF]">
            Swipe left for Stats →
          </span>
        </div>

        {sortedLogs.length === 0 ? (
          <div className="px-4 py-10 text-center space-y-1.5">
            <Activity className="w-7 h-7 text-[#4B5563] mx-auto" />
            <p className="text-sm font-medium text-white">No cardio logged yet</p>
            <p className="text-xs text-[#9CA3AF]">
              Pick an activity above and log your minutes.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#2A2A2A]">
            {sortedLogs.map((item) => {
              const isEditing = editingId === item._id;
              const isConfirmingDelete = confirmDeleteId === item._id;

              return (
                <li key={item._id} className="px-4 py-3.5">
                  {isEditing ? (
                    <div className="space-y-2.5">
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
                          className="rounded-lg bg-[#121212] border border-[#2A2A2A] focus:border-[#007BFF] focus:outline-none px-2.5 py-2 text-xs text-white"
                        />
                        <input
                          type="date"
                          value={editForm.date}
                          max={getTodayLocal()}
                          onChange={(e) =>
                            setEditForm((f) => ({ ...f, date: e.target.value }))
                          }
                          className="rounded-lg bg-[#121212] border border-[#2A2A2A] focus:border-[#007BFF] focus:outline-none px-2.5 py-2 text-xs text-white [color-scheme:dark]"
                        />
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
                          className="rounded-lg bg-[#121212] border border-[#2A2A2A] focus:border-[#007BFF] focus:outline-none px-2.5 py-2 text-xs text-white"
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
                          className="rounded-lg bg-[#121212] border border-[#2A2A2A] focus:border-[#007BFF] focus:outline-none px-2.5 py-2 text-xs text-white"
                        />
                        <input
                          type="number"
                          inputMode="numeric"
                          placeholder="Steps"
                          value={editForm.steps}
                          onChange={(e) =>
                            setEditForm((f) => ({ ...f, steps: e.target.value }))
                          }
                          className="rounded-lg bg-[#121212] border border-[#2A2A2A] focus:border-[#007BFF] focus:outline-none px-2.5 py-2 text-xs text-white"
                        />
                      </div>
                      <input
                        type="text"
                        placeholder="Note"
                        value={editForm.note}
                        onChange={(e) =>
                          setEditForm((f) => ({ ...f, note: e.target.value }))
                        }
                        className="w-full rounded-lg bg-[#121212] border border-[#2A2A2A] focus:border-[#007BFF] focus:outline-none px-2.5 py-2 text-xs text-white"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={cancelEdit}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-[#9CA3AF] bg-[#121212] border border-[#2A2A2A]"
                        >
                          <X className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => submitEdit(item._id)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#007BFF]"
                        >
                          <Check className="w-3.5 h-3.5" />
                          Save
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-white">
                            {item.activityType}
                          </span>
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#9CA3AF]">
                            <Calendar className="w-3 h-3" />
                            {formatDisplayDate(item.date)}
                          </span>
                        </div>

                        <div className="flex items-center flex-wrap gap-x-3 gap-y-1 text-xs text-[#9CA3AF]">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#007BFF] tabular-nums">
                            <Clock className="w-3.5 h-3.5" />
                            {item.durationMin} min
                          </span>
                          {item.distanceKm != null && (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Route className="w-3.5 h-3.5 text-emerald-400" />
                              {Number(item.distanceKm).toFixed(2)} km
                            </span>
                          )}
                          {item.steps != null && (
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Footprints className="w-3.5 h-3.5 text-amber-400" />
                              {Number(item.steps).toLocaleString()} steps
                            </span>
                          )}
                        </div>

                        {item.note && (
                          <p className="flex items-start gap-1.5 text-xs text-[#9CA3AF] pt-0.5">
                            <StickyNote className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#6B7280]" />
                            <span className="break-words">{item.note}</span>
                          </p>
                        )}
                      </div>

                      <div className="shrink-0">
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
                              onClick={() => startEdit(item)}
                              className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-[#2A2A2A] transition"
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
                              className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-rose-400 hover:bg-[#2A2A2A] transition"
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
    </div>
  );
}
