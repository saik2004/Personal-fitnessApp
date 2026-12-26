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

const DAY_BADGE_STYLES = {
  Mon: 'bg-[#38BDF8]/12 border-[#38BDF8]/30 text-[#7DD3FC]',
  Tue: 'bg-[#818CF8]/12 border-[#818CF8]/30 text-[#A5B4FC]',
  Wed: 'bg-[#2DD4BF]/12 border-[#2DD4BF]/30 text-[#5EEAD4]',
  Thu: 'bg-[#F59E0B]/12 border-[#F59E0B]/30 text-[#FCD34D]',
  Fri: 'bg-[#FB7185]/12 border-[#FB7185]/30 text-[#FDA4AF]',
  Sat: 'bg-[#C084FC]/12 border-[#C084FC]/30 text-[#D8B4FE]',
  Sun: 'bg-[#94A3B8]/12 border-[#94A3B8]/30 text-[#CBD5E1]',
};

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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#060608]/80 backdrop-blur-md p-0 sm:p-4"
      onClick={() => !isBusy && onClose()}
    >
      <div
        className="relative w-full max-w-sm bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.85)] pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Amber Mesocycle Rail */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, #F59E0B 50%, transparent 100%)',
            boxShadow: '0 0 12px rgba(245, 158, 11, 0.45)',
          }}
        />

        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-[#14161D] border-b border-[#22252F]">
          <div className="min-w-0">
            <h3 className="text-base font-bold tracking-tight text-white truncate">
              Manage Mesocycle Week
            </h3>
            <p className="mt-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF] truncate tabular-nums">
              {split.name} · Meso {meso.cycleNumber || 1} · Wk {currentWkNum}/
              {totalWeeks}
            </p>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1C1F28] hover:bg-[#242834] border border-[#2A2E3B] text-[#9CA3AF] hover:text-white active:scale-[0.96] transition disabled:opacity-50"
            aria-label="Close manage week modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4">
          {modalError && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#EF4444]">
              {modalError}
            </div>
          )}

          {/* Current Rule */}
          <div className="flex items-center justify-between px-3.5 py-3 rounded-xl bg-[#0F1015] border border-[#252833]">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF]">
              Current Rule
            </span>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full border font-mono text-[11px] font-semibold tabular-nums ${getRirBadgeClasses(
                currentWeek
              )}`}
            >
              {currentWeek?.label || '—'}
            </span>
          </div>

          {/* Advance / Repeat */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => runAction({ action: 'advance' })}
              className="flex min-h-[44px] items-center justify-center gap-1.5 px-3 rounded-xl bg-pxs-accent hover:brightness-110 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition disabled:opacity-50"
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
              className="flex min-h-[44px] items-center justify-center gap-1.5 px-3 rounded-xl bg-[#1E2028] hover:bg-[#252834] border border-[#2C303D] hover:border-[#3A3F50] pxs-sheen text-xs font-semibold text-white active:scale-[0.98] transition disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5 text-[#9CA3AF]" />
              <span>Repeat Week</span>
            </button>
          </div>

          {/* Skip Deload -> New Mesocycle */}
          <div className="rounded-xl bg-[#0F1015] border border-[#252833] p-3.5">
            <button
              type="button"
              onClick={() => setShowNewMeso((prev) => !prev)}
              className="w-full flex items-center justify-between text-left text-xs font-semibold text-white"
            >
              <span className="inline-flex items-center gap-2">
                <SkipForward className="w-3.5 h-3.5 text-[#F59E0B]" />
                <span>Skip Deload → New Mesocycle</span>
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#9CA3AF]">
                {showNewMeso ? 'Hide' : 'Set RIR'}
              </span>
            </button>

            {showNewMeso && (
              <div className="mt-3 pt-3 border-t border-[#22252F] space-y-3">
                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF] mb-1.5">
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
                      className="min-h-[40px] w-full px-3 py-1.5 rounded-xl bg-[#181B23] border border-[#282C38] font-mono text-xs font-semibold tabular-nums text-white focus:outline-none focus:border-pxs-accent transition"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setIncludeDeload((prev) => !prev)}
                    className={`min-h-[40px] px-3 rounded-xl border text-xs font-semibold active:scale-[0.97] transition ${
                      includeDeload
                        ? 'bg-[#34D399]/12 border-[#34D399]/35 text-[#34D399]'
                        : 'bg-[#181B23] border-[#282C38] text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    Deload: {includeDeload ? 'ON' : 'OFF'}
                  </button>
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
                  className="w-full min-h-[40px] rounded-xl bg-[#1E212B] hover:bg-[#262A36] border border-[#323747] text-xs font-semibold tabular-nums text-white active:scale-[0.98] transition disabled:opacity-50"
                >
                  Start Meso {(meso.cycleNumber || 1) + 1} at {newStartRir} RIR
                </button>
              </div>
            )}
          </div>

          {/* Jump to Week */}
          <div className="space-y-2 pb-1 sm:pb-0">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF]">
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
                    className={`px-2.5 py-1.5 rounded-lg border font-mono text-[11px] font-semibold tabular-nums active:scale-[0.96] transition ${
                      isCurrent
                        ? 'bg-pxs-accent/18 border-pxs-accent/55 text-white'
                        : 'bg-[#0F1015] border-[#252833] text-[#9CA3AF] hover:text-white hover:border-[#3A3F50]'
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
    <div className="min-h-dvh bg-[#060608] text-white pb-[calc(7.5rem+env(safe-area-inset-bottom,0px))]">
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 bg-[#060608]/85 backdrop-blur-md border-b border-[#22252F]">
        <div className="max-w-lg mx-auto px-4 py-4 flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-white leading-tight">
              Split Templates
            </h1>
            <p className="mt-0.5 text-xs text-[#9CA3AF]">
              Manage routines &amp; pick 1 active weekly split
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingSplit(null);
              setIsEditorOpen(true);
            }}
            className="flex h-10 shrink-0 items-center gap-1.5 px-3.5 rounded-xl bg-pxs-accent hover:brightness-110 text-xs font-semibold text-white shadow-[0_6px_20px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition"
          >
            <Plus className="w-4 h-4" />
            <span>New Split</span>
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-lg mx-auto px-4 pt-4 space-y-4">
        {error && (
          <div className="p-3.5 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#EF4444]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchSplitsAndLibrary}
              className="shrink-0 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-white px-3 py-1.5 rounded-lg bg-[#EF4444]/20 hover:bg-[#EF4444]/30 active:scale-[0.96] transition"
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
          <div className="mt-4 relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen p-6 text-center space-y-4 shadow-[0_14px_36px_rgba(0,0,0,0.45)]">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, var(--pxs-accent) 50%, transparent 100%)',
              }}
            />
            <div className="w-12 h-12 rounded-xl bg-pxs-accent/14 border border-pxs-accent/35 pxs-sheen text-pxs-accent flex items-center justify-center mx-auto">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-bold tracking-tight text-white">
                No split templates yet
              </p>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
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
              className="inline-flex min-h-[44px] items-center gap-1.5 px-4 rounded-xl bg-pxs-accent hover:brightness-110 text-xs font-semibold text-white shadow-[0_8px_24px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition"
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
                className={`relative rounded-2xl bg-gradient-to-b from-[#181A22] to-[#121319] border pxs-sheen overflow-hidden shadow-[0_12px_32px_rgba(0,0,0,0.45)] transition-colors ${
                  split.isActive ? 'border-pxs-accent/50' : 'border-[#252833]'
                }`}
              >
                {/* Top Active Telemetry Rail */}
                {split.isActive && (
                  <div
                    className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px]"
                    style={{
                      background:
                        'linear-gradient(90deg, transparent 0%, var(--pxs-accent) 50%, transparent 100%)',
                      boxShadow: '0 0 12px rgba(var(--pxs-accent-rgb), 0.55)',
                    }}
                  />
                )}

                {/* Card Header */}
                <div className="p-4 space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSplitId(isExpanded ? null : split._id)
                      }
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-bold tracking-tight text-white truncate">
                          {split.name}
                        </h2>
                        {split.isActive && (
                          <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-pxs-accent/15 border border-pxs-accent/35 text-pxs-accent font-mono text-[10px] font-semibold uppercase tracking-[0.08em]">
                            <CheckCircle2 className="w-3 h-3" />
                            Active
                          </span>
                        )}
                      </div>

                      {/* Compact Mesocycle Status Line */}
                      {meso?.enabled && currentWeek && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs tabular-nums text-[#9CA3AF]">
                          <span className="font-medium">
                            Meso {meso.cycleNumber || 1} · Wk {currentWkNum}/
                            {totalWeeks}
                          </span>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full border font-mono text-[10px] font-semibold ${getRirBadgeClasses(
                              currentWeek
                            )}`}
                          >
                            {currentWeek.label}
                          </span>
                        </div>
                      )}

                      <p className="text-xs font-medium text-[#9CA3AF] mt-1 tabular-nums">
                        {trainingDaysCount} training{' '}
                        {trainingDaysCount === 1 ? 'day' : 'days'} / week
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSplitId(isExpanded ? null : split._id)
                      }
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1E2028] border border-[#2C303D] text-[#9CA3AF] hover:text-white active:scale-[0.96] transition"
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
                  <div className="grid grid-cols-7 gap-1.5">
                    {(split.days || []).map((d) => (
                      <div
                        key={d.dayOfWeek}
                        className={`py-1.5 rounded-lg text-center border font-mono text-[10px] font-bold uppercase ${
                          d.isRest
                            ? 'bg-[#0C0D12] border-[#1F222C] text-[#525866]'
                            : DAY_BADGE_STYLES[d.dayOfWeek] ||
                              'bg-[#222633] border-[#34394B] text-white'
                        }`}
                        title={`${d.dayOfWeek}: ${
                          d.isRest ? 'Rest' : d.label
                        }`}
                      >
                        {d.dayOfWeek.slice(0, 3)}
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
                        className="min-h-[38px] px-3.5 rounded-xl bg-pxs-accent hover:brightness-110 text-xs font-semibold text-white shadow-[0_6px_16px_rgba(var(--pxs-accent-rgb),0.26),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition disabled:opacity-50"
                      >
                        Set Active
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#34D399]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                        Active Program
                      </span>
                    )}

                    <div className="flex items-center gap-1.5">
                      {meso?.enabled && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setManagingWeekSplit(split)}
                          className="inline-flex h-9 items-center gap-1.5 px-3 rounded-xl bg-[#1E2028] hover:bg-[#252834] border border-[#2C303D] hover:border-[#3A3F50] pxs-sheen text-xs font-semibold text-white active:scale-[0.96] transition"
                          title="Manage mesocycle week"
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5 text-[#F59E0B]" />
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
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E2028] hover:bg-[#252834] border border-[#2C303D] hover:border-[#3A3F50] pxs-sheen text-[#9CA3AF] hover:text-white active:scale-[0.96] transition"
                        title="Edit split"
                        aria-label={`Edit ${split.name}`}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDuplicate(split)}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E2028] hover:bg-[#252834] border border-[#2C303D] hover:border-[#3A3F50] pxs-sheen text-[#9CA3AF] hover:text-white active:scale-[0.96] transition"
                        title="Duplicate split"
                        aria-label={`Duplicate ${split.name}`}
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteSplit(split)}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E2028] hover:bg-[#EF4444]/12 border border-[#2C303D] hover:border-[#EF4444]/40 pxs-sheen text-[#9CA3AF] hover:text-[#EF4444] active:scale-[0.96] transition"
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
                  <div className="border-t border-[#22252F] divide-y divide-[#20232D] bg-[#0F1015]">
                    {(split.days || []).map((day) => (
                      <div key={day.dayOfWeek} className="px-4 py-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-10 text-center py-0.5 rounded-md border font-mono text-[10px] font-bold uppercase shrink-0 ${
                                day.isRest
                                  ? 'bg-[#12141B] border-[#22252F] text-[#6B7280]'
                                  : DAY_BADGE_STYLES[day.dayOfWeek] ||
                                    'bg-[#222633] border-[#34394B] text-white'
                              }`}
                            >
                              {day.dayOfWeek}
                            </span>
                            <span
                              className={`text-sm font-bold tracking-tight truncate ${
                                day.isRest ? 'text-[#6B7280]' : 'text-white'
                              }`}
                            >
                              {day.isRest ? 'Rest Day' : day.label}
                            </span>
                          </div>
                          {!day.isRest && (
                            <span className="shrink-0 rounded-md bg-[#181B23] border border-[#262934] px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-[#9CA3AF]">
                              {day.exercises?.length || 0} EX
                            </span>
                          )}
                        </div>

                        {!day.isRest && day.exercises?.length > 0 && (
                          <div className="pl-2 space-y-2">
                            {day.exercises.map((ex, idx) => (
                              <div
                                key={`${ex.name}-${idx}`}
                                className="flex items-center justify-between gap-2.5"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="w-5 shrink-0 font-mono text-[10px] font-bold tabular-nums text-[#6B7280] text-center">
                                    {String(idx + 1).padStart(2, '0')}
                                  </span>
                                  <MuscleBadge
                                    muscleGroup={ex.muscleGroup}
                                    exerciseName={ex.name}
                                  />
                                </div>
                                {ex.notes && (
                                  <span className="font-mono text-[11px] text-[#9CA3AF] shrink-0">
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060608]/80 backdrop-blur-md p-4"
          onClick={() => !busyId && setConfirmDeleteSplit(null)}
        >
          <div
            className="relative w-full max-w-xs overflow-hidden bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen rounded-2xl p-5 space-y-4 shadow-[0_24px_64px_rgba(0,0,0,0.85)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, #EF4444 50%, transparent 100%)',
                boxShadow: '0 0 12px rgba(239, 68, 68, 0.5)',
              }}
            />
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#EF4444]">
                Confirm Removal
              </p>
              <h3 className="text-base font-bold tracking-tight text-white">
                Delete Split?
              </h3>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                Permanently remove{' '}
                <span className="text-white font-semibold">
                  {confirmDeleteSplit.name}
                </span>
                ? Past workout logs will not be affected.
              </p>
            </div>
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={() => setConfirmDeleteSplit(null)}
                className="flex-1 min-h-[44px] rounded-xl bg-[#0F1015] hover:bg-[#1E2028] border border-[#282B36] hover:border-[#3A3F50] font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF] hover:text-white active:scale-[0.98] transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(busyId)}
                onClick={handleConfirmDelete}
                className="flex-1 min-h-[44px] rounded-xl bg-[#EF4444]/15 hover:bg-[#EF4444]/25 border border-[#EF4444]/40 text-xs font-semibold text-[#EF4444] active:scale-[0.98] transition disabled:opacity-50"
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
