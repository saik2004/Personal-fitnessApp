import { useState, useEffect } from 'react';
import {
  Plus,
  CheckCircle2,
  Pencil,
  Copy,
  Trash2,
  Calendar,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  SlidersHorizontal,
  X,
  ArrowRight,
  RotateCcw,
  SkipForward,
  Loader2,
} from 'lucide-react';
import api from '../api/axios';
import AppLoader from '../components/AppLoader';
import MuscleBadge from '../components/MuscleBadge';
import SplitEditorModal from '../components/splits/SplitEditorModal';
import useAppStore from '../store/useAppStore';
import {
  getCurrentMesocycleWeek,
  getRirBadgeClasses,
} from '../utils/mesocycle';

function ManageWeekModal({ split, onClose, onUpdated }) {
  const advanceSplitMesocycle = useAppStore((s) => s.advanceSplitMesocycle);
  const meso = split?.mesocycle;

  const [newStartRir, setNewStartRir] = useState(meso?.startRir ?? 3);
  const [includeDeload, setIncludeDeload] = useState(meso?.includeDeload ?? true);
  const [showNewMeso, setShowNewMeso] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [modalError, setModalError] = useState('');

  useEffect(() => {
    if (!split) return;
    setNewStartRir(split?.mesocycle?.startRir ?? 3);
    setIncludeDeload(split?.mesocycle?.includeDeload ?? true);
    setShowNewMeso(false);
    setModalError('');
  }, [split]);

  if (!split || !meso?.enabled) return null;

  const currentWeek = getCurrentMesocycleWeek(meso);
  const totalWeeks = meso?.weeks?.length || 0;
  const currentWkNum = (Number(meso?.currentWeekIndex) || 0) + 1;

  const runAction = async (payload) => {
    setIsBusy(true);
    setModalError('');
    try {
      const updated = await advanceSplitMesocycle(split._id, payload);
      if (updated) {
        onUpdated(updated);
      }
      onClose();
    } catch (err) {
      setModalError(err.message || 'Failed to update mesocycle week.');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
      onClick={() => !isBusy && onClose()}
    >
      <div
        className="w-full max-w-sm bg-[#1E1E1E] border border-[#2A2A2A] rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-[#2A2A2A]">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white truncate">
              Manage Mesocycle Week
            </h3>
            <p className="text-[11px] text-[#9CA3AF] truncate tabular-nums">
              {split.name} · Meso {meso.cycleNumber || 1} · Wk {currentWkNum}/
              {totalWeeks}
            </p>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-[#2A2A2A]"
            aria-label="Close manage week modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-3.5">
          {modalError && (
            <div className="px-3 py-2 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400">
              {modalError}
            </div>
          )}

          {/* Current Rule */}
          <div className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-[#121212] border border-[#2A2A2A]">
            <span className="text-xs text-[#9CA3AF]">Current Rule</span>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-medium ${getRirBadgeClasses(
                currentWeek
              )}`}
            >
              {currentWeek?.label || '—'}
            </span>
          </div>

          {/* Advance / Repeat */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => runAction({ action: 'advance' })}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#007BFF] hover:bg-[#0069D9] text-xs font-semibold text-white transition-colors disabled:opacity-50"
            >
              {isBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ArrowRight className="w-3.5 h-3.5" />
              )}
              <span>Advance Week</span>
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => runAction({ action: 'repeat' })}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-[#121212] border border-[#2A2A2A] hover:border-[#3A3A3A] text-xs font-medium text-white transition-colors disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#9CA3AF]" />
              <span>Repeat Week</span>
            </button>
          </div>

          {/* Skip Deload -> New Mesocycle */}
          <div className="rounded-xl bg-[#121212] border border-[#2A2A2A] p-3">
            <button
              type="button"
              onClick={() => setShowNewMeso((prev) => !prev)}
              className="w-full flex items-center justify-between text-left text-xs font-medium text-white"
            >
              <span className="inline-flex items-center gap-1.5">
                <SkipForward className="w-3.5 h-3.5 text-[#007BFF]" />
                <span>Skip Deload → New Mesocycle</span>
              </span>
              <span className="text-[11px] text-[#9CA3AF]">
                {showNewMeso ? 'Hide' : 'Set RIR'}
              </span>
            </button>

            {showNewMeso && (
              <div className="mt-3 pt-3 border-t border-[#2A2A2A] space-y-2.5">
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <label className="block text-[11px] text-[#9CA3AF] mb-1">
                      Starting RIR
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={newStartRir}
                      onChange={(e) =>
                        setNewStartRir(
                          Math.max(0, Math.min(10, Number(e.target.value) || 0))
                        )
                      }
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#1E1E1E] border border-[#2A2A2A] text-xs tabular-nums text-white focus:outline-none focus:border-[#007BFF]"
                    />
                  </div>
                  <div className="pt-4">
                    <button
                      type="button"
                      onClick={() => setIncludeDeload((prev) => !prev)}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors ${
                        includeDeload
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                          : 'bg-[#1E1E1E] border-[#2A2A2A] text-[#9CA3AF]'
                      }`}
                    >
                      Deload: {includeDeload ? 'ON' : 'OFF'}
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() =>
                    runAction({
                      action: 'skip_deload_new_cycle',
                      newStartRir,
                      includeDeload,
                    })
                  }
                  className="w-full py-2 rounded-lg bg-[#007BFF]/20 hover:bg-[#007BFF]/30 text-xs font-semibold text-[#4DA3FF] transition-colors disabled:opacity-50"
                >
                  Start Meso {(meso.cycleNumber || 1) + 1} at {newStartRir} RIR
                </button>
              </div>
            )}
          </div>

          {/* Jump to Week */}
          <div className="space-y-2">
            <p className="text-[11px] font-medium text-[#9CA3AF]">
              Jump to Week
            </p>
            <div className="flex flex-wrap gap-1.5">
              {(meso.weeks || []).map((week, idx) => {
                const isCurrent = idx === (Number(meso.currentWeekIndex) || 0);
                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={isBusy || isCurrent}
                    onClick={() =>
                      runAction({ action: 'jump', targetWeekIndex: idx })
                    }
                    className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium tabular-nums transition-colors ${
                      isCurrent
                        ? 'bg-[#007BFF]/20 border-[#007BFF] text-white'
                        : 'bg-[#121212] border-[#2A2A2A] text-[#9CA3AF] hover:text-white hover:border-[#3A3A3A]'
                    }`}
                  >
                    Wk {idx + 1} · {week.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SplitTemplates() {
  const exercises = useAppStore((s) => s.exercises || []);
  const setExercises = useAppStore((s) => s.setExercises);
  const setActiveSplit = useAppStore((s) => s.setActiveSplit);

  const [splits, setSplits] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const [expandedSplitId, setExpandedSplitId] = useState(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingSplit, setEditingSplit] = useState(null);
  const [managingWeekSplit, setManagingWeekSplit] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [confirmDeleteSplit, setConfirmDeleteSplit] = useState(null);

  const syncActiveSplitToStore = (list) => {
    const active = list.find((s) => s.isActive) || null;
    if (setActiveSplit) setActiveSplit(active);
  };

  const fetchSplitsAndLibrary = async () => {
    setError('');
    setIsLoading(true);
    try {
      const requests = [api.get('/splits')];
      if (exercises.length === 0) {
        requests.push(api.get('/exercises'));
      }

      const [splitsRes, exercisesRes] = await Promise.all(requests);

      const splitList = Array.isArray(splitsRes.data)
        ? splitsRes.data
        : Array.isArray(splitsRes.data?.data)
        ? splitsRes.data.data
        : [];

      setSplits(splitList);
      syncActiveSplitToStore(splitList);

      const active = splitList.find((s) => s.isActive);
      if (active) {
        setExpandedSplitId(active._id);
      } else if (splitList[0]) {
        setExpandedSplitId(splitList[0]._id);
      }

      if (exercisesRes && setExercises) {
        const exList = Array.isArray(exercisesRes.data)
          ? exercisesRes.data
          : Array.isArray(exercisesRes.data?.data)
          ? exercisesRes.data.data
          : [];
        setExercises(exList);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || 'Could not load split templates.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSplitsAndLibrary();
  }, []);

  const handleSaved = (savedSplit, wasEditing) => {
    if (!savedSplit) return;
    let nextSplits;
    if (wasEditing) {
      nextSplits = splits.map((s) =>
        s._id === savedSplit._id ? savedSplit : s
      );
    } else {
      nextSplits = [savedSplit, ...splits];
    }
    setSplits(nextSplits);
    setExpandedSplitId(savedSplit._id);
    syncActiveSplitToStore(nextSplits);
  };

  const handleMesocycleUpdated = (updatedSplit) => {
    if (!updatedSplit?._id) return;
    const nextSplits = splits.map((s) =>
      s._id === updatedSplit._id ? updatedSplit : s
    );
    setSplits(nextSplits);
    syncActiveSplitToStore(nextSplits);
  };

  const handleSetActive = async (split) => {
    if (!split?._id || split.isActive) return;
    setBusyId(split._id);
    setError('');
    try {
      try {
        await api.patch(`/splits/${split._id}/activate`);
      } catch (patchErr) {
        if (patchErr.response?.status === 404) {
          await api.put(`/splits/${split._id}`, {
            ...split,
            isActive: true,
          });
        } else {
          throw patchErr;
        }
      }

      const nextSplits = splits.map((s) => ({
        ...s,
        isActive: s._id === split._id,
      }));
      setSplits(nextSplits);
      syncActiveSplitToStore(nextSplits);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to set active split.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = async (split) => {
    setBusyId(split._id);
    setError('');
    try {
      const payload = {
        name: `${split.name} (Copy)`,
        isActive: false,
        days: (split.days || []).map((d) => ({
          dayOfWeek: d.dayOfWeek,
          label: d.label,
          isRest: d.isRest,
          exercises: (d.exercises || []).map((ex) => ({
            exerciseId: ex.exerciseId || null,
            name: ex.name,
            muscleGroup: ex.muscleGroup,
            notes: ex.notes || '',
          })),
        })),
        ...(split?.mesocycle?.enabled
          ? {
              mesocycle: {
                ...split.mesocycle,
                currentWeekIndex: 0,
                weekStartedAt: null,
              },
            }
          : {}),
      };

      const res = await api.post('/splits', payload);
      const created = res.data?.data ?? res.data;
      const nextSplits = [created, ...splits];
      setSplits(nextSplits);
      setExpandedSplitId(created._id);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to duplicate split.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteSplit?._id) return;
    const id = confirmDeleteSplit._id;
    setBusyId(id);
    setError('');
    try {
      await api.delete(`/splits/${id}`);
      const nextSplits = splits.filter((s) => s._id !== id);
      setSplits(nextSplits);
      syncActiveSplitToStore(nextSplits);
      setConfirmDeleteSplit(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete split.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#121212] text-white pb-28">
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 bg-[#121212]/95 backdrop-blur-md border-b border-[#2A2A2A]">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">
              Split Templates
            </h1>
            <p className="text-xs text-[#9CA3AF]">
              Manage routines & pick 1 active weekly split
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingSplit(null);
              setIsEditorOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#007BFF] hover:bg-[#0069D9] text-xs font-semibold text-white transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>New Split</span>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-lg mx-auto px-4 pt-4 space-y-4">
        {error && (
          <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-red-400">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchSplitsAndLibrary}
              className="text-xs font-semibold text-white px-2.5 py-1 rounded-lg bg-red-500/20"
            >
              Retry
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="py-16 flex justify-center">
            <AppLoader />
          </div>
        ) : splits.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] flex items-center justify-center mx-auto">
              <Calendar className="w-6 h-6 text-[#9CA3AF]" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-white">
                No split templates yet
              </p>
              <p className="text-xs text-[#9CA3AF]">
                Create your Mon–Sun schedule and set it active to drive your
                Home Dashboard.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingSplit(null);
                setIsEditorOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#007BFF] text-xs font-semibold text-white"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Split</span>
            </button>
          </div>
        ) : (
          splits.map((split) => {
            const isExpanded = expandedSplitId === split._id;
            const isBusy = busyId === split._id;
            const trainingDaysCount = (split.days || []).filter(
              (d) => !d.isRest
            ).length;
            const meso = split?.mesocycle;
            const currentWeek = getCurrentMesocycleWeek(meso);
            const totalWeeks = meso?.weeks?.length || 0;
            const currentWkNum = (Number(meso?.currentWeekIndex) || 0) + 1;

            return (
              <div
                key={split._id}
                className={`rounded-2xl bg-[#1E1E1E] border overflow-hidden transition-colors ${
                  split.isActive ? 'border-[#007BFF]' : 'border-[#2A2A2A]'
                }`}
              >
                {/* Card Header */}
                <div className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSplitId(isExpanded ? null : split._id)
                      }
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-semibold text-white truncate">
                          {split.name}
                        </h2>
                        {split.isActive && (
                          <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#007BFF]/20 text-[#007BFF] text-[10px] font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            Active
                          </span>
                        )}
                      </div>

                      {/* Compact Mesocycle Status Line */}
                      {meso?.enabled && currentWeek && (
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] tabular-nums text-[#9CA3AF]">
                          <span>
                            Meso {meso.cycleNumber || 1} · Wk {currentWkNum}/
                            {totalWeeks} · Rule:
                          </span>
                          <span
                            className={`inline-flex items-center px-1.5 py-0.5 rounded-full border text-[10px] font-medium ${getRirBadgeClasses(
                              currentWeek
                            )}`}
                          >
                            {currentWeek.label}
                          </span>
                        </div>
                      )}

                      <p className="text-xs text-[#9CA3AF] mt-0.5">
                        {trainingDaysCount} training{' '}
                        {trainingDaysCount === 1 ? 'day' : 'days'} / week
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSplitId(isExpanded ? null : split._id)
                      }
                      className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-white"
                      aria-label="Toggle split schedule"
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {/* Compact Mon–Sun Pills Strip */}
                  <div className="grid grid-cols-7 gap-1">
                    {(split.days || []).map((d) => (
                      <div
                        key={d.dayOfWeek}
                        className={`py-1 rounded-lg text-center border text-[10px] font-medium ${
                          d.isRest
                            ? 'bg-[#121212] border-[#2A2A2A] text-[#9CA3AF]/60'
                            : 'bg-[#007BFF]/10 border-[#007BFF]/30 text-white'
                        }`}
                        title={`${d.dayOfWeek}: ${
                          d.isRest ? 'Rest' : d.label
                        }`}
                      >
                        {d.dayOfWeek.slice(0, 2)}
                      </div>
                    ))}
                  </div>

                  {/* Action Bar */}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    {!split.isActive ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSetActive(split)}
                        className="px-3 py-1.5 rounded-xl bg-[#007BFF] hover:bg-[#0069D9] text-xs font-semibold text-white transition-colors disabled:opacity-50"
                      >
                        Set Active
                      </button>
                    ) : (
                      <span className="text-xs text-[#007BFF] font-medium">
                        Currently Active
                      </span>
                    )}

                    <div className="flex items-center gap-1.5">
                      {meso?.enabled && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setManagingWeekSplit(split)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#121212] border border-[#2A2A2A] text-[11px] font-medium text-white hover:border-[#007BFF]/60 transition-colors"
                          title="Manage mesocycle week"
                        >
                          <SlidersHorizontal className="w-3 h-3 text-[#007BFF]" />
                          <span>Week</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setEditingSplit(split);
                          setIsEditorOpen(true);
                        }}
                        className="p-2 rounded-xl bg-[#121212] border border-[#2A2A2A] text-[#9CA3AF] hover:text-white transition-colors"
                        title="Edit split"
                        aria-label={`Edit ${split.name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDuplicate(split)}
                        className="p-2 rounded-xl bg-[#121212] border border-[#2A2A2A] text-[#9CA3AF] hover:text-white transition-colors"
                        title="Duplicate split"
                        aria-label={`Duplicate ${split.name}`}
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteSplit(split)}
                        className="p-2 rounded-xl bg-[#121212] border border-[#2A2A2A] text-[#9CA3AF] hover:text-red-400 hover:border-red-500/40 transition-colors"
                        title="Delete split"
                        aria-label={`Delete ${split.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expanded Mon–Sun Day Breakdown */}
                {isExpanded && (
                  <div className="border-t border-[#2A2A2A] divide-y divide-[#2A2A2A] bg-[#161616]">
                    {(split.days || []).map((day) => (
                      <div key={day.dayOfWeek} className="px-4 py-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-9 text-center py-0.5 rounded-md text-[11px] font-bold ${
                                day.isRest
                                  ? 'bg-[#2A2A2A] text-[#9CA3AF]'
                                  : 'bg-[#007BFF]/15 text-[#007BFF]'
                              }`}
                            >
                              {day.dayOfWeek}
                            </span>
                            <span className="text-xs font-semibold text-white">
                              {day.isRest ? 'Rest Day' : day.label}
                            </span>
                          </div>
                          {!day.isRest && (
                            <span className="text-[11px] text-[#9CA3AF]">
                              {day.exercises?.length || 0} exercises
                            </span>
                          )}
                        </div>

                        {!day.isRest && day.exercises?.length > 0 && (
                          <div className="pl-11 space-y-2">
                            {day.exercises.map((ex, idx) => (
                              <div
                                key={`${ex.name}-${idx}`}
                                className="flex items-center justify-between gap-2"
                              >
                                <MuscleBadge
                                  muscleGroup={ex.muscleGroup}
                                  exerciseName={ex.name}
                                />
                                {ex.notes && (
                                  <span className="text-[11px] text-[#9CA3AF] shrink-0">
                                    {ex.notes}
                                  </span>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Split Editor Modal */}
      <SplitEditorModal
        isOpen={isEditorOpen}
        onClose={() => setIsEditorOpen(false)}
        split={editingSplit}
        libraryExercises={exercises}
        onSaved={handleSaved}
      />

      {/* Manage Mesocycle Week Modal */}
      <ManageWeekModal
        split={managingWeekSplit}
        onClose={() => setManagingWeekSplit(null)}
        onUpdated={handleMesocycleUpdated}
      />

      {/* Delete Confirmation Modal */}
      {confirmDeleteSplit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => !busyId && setConfirmDeleteSplit(null)}
        >
          <div
            className="w-full max-w-xs bg-[#1E1E1E] border border-[#2A2A2A] rounded-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-white">
                Delete Split?
              </h3>
              <p className="text-xs text-[#9CA3AF]">
                Permanently remove{' '}
                <span className="text-white font-medium">
                  {confirmDeleteSplit.name}
                </span>
                ? Past workout logs will not be affected.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => setConfirmDeleteSplit(null)}
                className="flex-1 py-2 rounded-xl bg-[#121212] border border-[#2A2A2A] text-xs font-medium text-[#9CA3AF] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={handleConfirmDelete}
                className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-semibold text-white disabled:opacity-60"
              >
                {busyId ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
