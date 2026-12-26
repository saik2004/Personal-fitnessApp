import { useEffect, useState } from 'react';
import {
  X,
  Flame,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Pencil,
  Loader2,
} from 'lucide-react';
import { getMondayYYYYMMDD } from '../../utils/mesocycle';

export default function JourneyModal({
  isOpen,
  onClose,
  journeyStats,
  onSaveConfig,
}) {
  const [editing, setEditing] = useState(false);
  const [baseEarnedWeeks, setBaseEarnedWeeks] = useState(60);
  const [baseCalendarWeek, setBaseCalendarWeek] = useState(60);
  const [minSessionsPerWeek, setMinSessionsPerWeek] = useState(3);
  const [trackingStartMonday, setTrackingStartMonday] = useState(
    getMondayYYYYMMDD(new Date())
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setBaseEarnedWeeks(journeyStats?.baseEarnedWeeks ?? 60);
    setBaseCalendarWeek(journeyStats?.baseCalendarWeek ?? 60);
    setMinSessionsPerWeek(journeyStats?.minSessionsPerWeek ?? 3);
    setTrackingStartMonday(
      journeyStats?.trackingStartMonday || getMondayYYYYMMDD(new Date())
    );
    setEditing(!journeyStats?.isConfigured);
    setError('');
  }, [isOpen, journeyStats]);

  if (!isOpen) return null;

  const earnedWeeks = journeyStats?.earnedWeeks ?? 60;
  const calendarWeek = journeyStats?.calendarWeek ?? 60;
  const currentSessions = journeyStats?.currentWeekSessions ?? 0;
  const requiredSessions = journeyStats?.minSessionsPerWeek ?? 3;
  const currentQualified = Boolean(journeyStats?.currentWeekQualified);
  const lastWeekStatus = journeyStats?.lastWeekStatus ?? null;
  const lastWeekSessions = journeyStats?.lastWeekSessions ?? 0;

  const progressPct = Math.min(
    100,
    Math.round((currentSessions / Math.max(1, requiredSessions)) * 100)
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      await onSaveConfig({
        baseEarnedWeeks: Number(baseEarnedWeeks),
        baseCalendarWeek: Number(baseCalendarWeek),
        minSessionsPerWeek: Number(minSessionsPerWeek),
        trackingStartMonday: getMondayYYYYMMDD(trackingStartMonday),
      });
      setEditing(false);
    } catch (err) {
      setError(err?.message || 'Failed to save Journey baseline.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4"
      onClick={() => !saving && onClose()}
    >
      <div
        className="w-full max-w-md bg-[#1E1E1E] border border-[#2A2A2A] rounded-t-2xl sm:rounded-2xl overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#2A2A2A]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#F97316]/15 text-[#F97316] flex items-center justify-center">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">
                Journey Tracker
              </h2>
              <p className="text-[11px] text-[#9CA3AF]">
                Mon–Sun consistency &amp; weekly timeline
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-[#2A2A2A]"
            aria-label="Close journey modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Earned Weeks vs Calendar Week */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-[#121212] border border-[#2A2A2A] p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-[#9CA3AF]">
                <Flame className="w-3.5 h-3.5 text-[#F97316]" />
                <span>Earned Weeks</span>
              </div>
              <p className="mt-1 text-2xl font-bold tabular-nums text-white">
                {earnedWeeks}
              </p>
              <p className="mt-0.5 text-[11px] text-[#9CA3AF]">
                ≥ {requiredSessions} sessions/wk
              </p>
            </div>

            <div className="rounded-xl bg-[#121212] border border-[#2A2A2A] p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] text-[#9CA3AF]">
                <Calendar className="w-3.5 h-3.5 text-[#007BFF]" />
                <span>Calendar Week</span>
              </div>
              <p className="mt-1 text-2xl font-bold tabular-nums text-white">
                Wk {calendarWeek}
              </p>
              <p className="mt-0.5 text-[11px] text-[#9CA3AF]">
                Ticks every Monday
              </p>
            </div>
          </div>

          {/* Current Week Progress Bar */}
          <div className="rounded-xl bg-[#121212] border border-[#2A2A2A] p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-white">This Week (Mon–Sun)</span>
              <span
                className={`inline-flex items-center gap-1 font-semibold tabular-nums ${
                  currentQualified ? 'text-emerald-400' : 'text-[#007BFF]'
                }`}
              >
                {currentQualified ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      Earned ({currentSessions}/{requiredSessions})
                    </span>
                  </>
                ) : (
                  <span>
                    {currentSessions}/{requiredSessions} sessions
                  </span>
                )}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#2A2A2A] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  currentQualified ? 'bg-emerald-500' : 'bg-[#007BFF]'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Last Week Status */}
          <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#121212] border border-[#2A2A2A] text-xs">
            <span className="text-[#9CA3AF]">Last Week</span>
            {lastWeekStatus === 'made' && (
              <span className="inline-flex items-center gap-1 font-medium text-emerald-400 tabular-nums">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  Made ({lastWeekSessions}/{requiredSessions})
                </span>
              </span>
            )}
            {lastWeekStatus === 'not_made' && (
              <span className="inline-flex items-center gap-1 font-medium text-amber-400 tabular-nums">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>
                  Missed ({lastWeekSessions}/{requiredSessions})
                </span>
              </span>
            )}
            {lastWeekStatus === null && (
              <span className="text-[#9CA3AF]">Tracking starts this week</span>
            )}
          </div>

          {/* Setup / Edit Baseline Form */}
          {!editing ? (
            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-[#9CA3AF] tabular-nums">
                Tracking since Mon {journeyStats?.trackingStartMonday || '—'}
              </span>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#121212] border border-[#2A2A2A] text-xs font-medium text-[#9CA3AF] hover:text-white hover:border-[#3A3A3A]"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Baseline</span>
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-xl bg-[#121212] border border-[#2A2A2A] p-3.5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">
                  {journeyStats?.isConfigured
                    ? 'Edit Baseline'
                    : 'Initialize Journey Baseline'}
                </span>
                {journeyStats?.isConfigured && (
                  <button
                    type="button"
                    onClick={() => setEditing(false)}
                    className="text-xs text-[#9CA3AF] hover:text-white"
                  >
                    Cancel
                  </button>
                )}
              </div>

              {error && (
                <div className="px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-[#9CA3AF] mb-1">
                    Base Earned Weeks
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={baseEarnedWeeks}
                    onChange={(e) => setBaseEarnedWeeks(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#1E1E1E] border border-[#2A2A2A] text-xs tabular-nums text-white focus:outline-none focus:border-[#007BFF]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#9CA3AF] mb-1">
                    Base Calendar Week
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={baseCalendarWeek}
                    onChange={(e) => setBaseCalendarWeek(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#1E1E1E] border border-[#2A2A2A] text-xs tabular-nums text-white focus:outline-none focus:border-[#007BFF]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-[#9CA3AF] mb-1">
                    Min Sessions / Wk
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={14}
                    value={minSessionsPerWeek}
                    onChange={(e) => setMinSessionsPerWeek(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#1E1E1E] border border-[#2A2A2A] text-xs tabular-nums text-white focus:outline-none focus:border-[#007BFF]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#9CA3AF] mb-1">
                    Start Monday
                  </label>
                  <input
                    type="date"
                    value={trackingStartMonday}
                    onChange={(e) => setTrackingStartMonday(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl bg-[#1E1E1E] border border-[#2A2A2A] text-xs text-white focus:outline-none focus:border-[#007BFF]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#007BFF] hover:bg-[#0069D9] text-xs font-semibold text-white transition-colors disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <span>Save Journey Baseline</span>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
