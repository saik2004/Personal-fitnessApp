import { useEffect, useState } from "react";
import {
  X,
  Flame,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Pencil,
  Loader2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from "lucide-react";
import { getMondayYYYYMMDD } from "../../utils/mesocycle";

const WEEKDAYS_MON_FIRST = ["MO", "TU", "WE", "TH", "FR", "SA", "SU"];
const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function toLocalYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseYMD(ymd) {
  if (!ymd || typeof ymd !== "string") return new Date();
  const [y, m, d] = ymd.split("-").map(Number);
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d);
}

function formatDisplayDate(ymd) {
  const d = parseYMD(ymd);
  const shortMonth = MONTH_NAMES[d.getMonth()]?.slice(0, 3) || "";
  return `${String(d.getDate()).padStart(2, "0")} ${shortMonth} ${d.getFullYear()}`;
}

function buildMonthGrid(year, month) {
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];

  for (let i = 0; i < startOffset; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, month, day));
  }
  return cells;
}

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
    getMondayYYYYMMDD(new Date()),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Custom Telemetry Calendar UI state
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [viewCursor, setViewCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });

  useEffect(() => {
    if (!isOpen) return;
    const initialMonday =
      journeyStats?.trackingStartMonday || getMondayYYYYMMDD(new Date());
    setBaseEarnedWeeks(journeyStats?.baseEarnedWeeks ?? 60);
    setBaseCalendarWeek(journeyStats?.baseCalendarWeek ?? 60);
    setMinSessionsPerWeek(journeyStats?.minSessionsPerWeek ?? 3);
    setTrackingStartMonday(initialMonday);
    setEditing(!journeyStats?.isConfigured);
    setCalendarOpen(false);
    const parsed = parseYMD(initialMonday);
    setViewCursor({ year: parsed.getFullYear(), month: parsed.getMonth() });
    setError("");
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
    Math.round((currentSessions / Math.max(1, requiredSessions)) * 100),
  );

  const selectedMondayYMD = getMondayYYYYMMDD(trackingStartMonday);
  const todayYMD = toLocalYMD(new Date());
  const monthCells = buildMonthGrid(viewCursor.year, viewCursor.month);

  const shiftMonth = (delta) => {
    setViewCursor((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  const handlePickDate = (dateObj) => {
    const pickedMonday = getMondayYYYYMMDD(toLocalYMD(dateObj));
    setTrackingStartMonday(pickedMonday);
    setCalendarOpen(false);
  };

  const handleJumpThisMonday = () => {
    const thisMon = getMondayYYYYMMDD(new Date());
    const parsed = parseYMD(thisMon);
    setTrackingStartMonday(thisMon);
    setViewCursor({ year: parsed.getFullYear(), month: parsed.getMonth() });
    setCalendarOpen(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSaveConfig({
        baseEarnedWeeks: Number(baseEarnedWeeks),
        baseCalendarWeek: Number(baseCalendarWeek),
        minSessionsPerWeek: Number(minSessionsPerWeek),
        trackingStartMonday: getMondayYYYYMMDD(trackingStartMonday),
      });
      setEditing(false);
    } catch (err) {
      setError(err?.message || "Failed to save Journey baseline.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#060608]/80 backdrop-blur-md p-0 sm:p-4"
      onClick={() => !saving && onClose()}
    >
      <div
        className="relative w-full max-w-md bg-[#0F1014] border border-[#22252F] pxs-sheen rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.85)] pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Amber Telemetry Rail */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#F59E0B] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -left-10 h-36 w-36 rounded-full bg-[#F59E0B]/12 blur-3xl"
        />

        {/* Header */}
        <div className="relative flex items-center justify-between gap-3 px-5 py-4 border-b border-[#22252F]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#F59E0B]/14 border border-[#F59E0B]/35 shadow-[0_0_16px_rgba(245,158,11,0.18)] text-[#F59E0B] flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold tracking-tight text-white truncate">
                Journey Tracker
              </h2>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#6B7280] mt-0.5 truncate">
                Mon–Sun Consistency
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="w-11 h-11 rounded-xl bg-[#171920] border border-[#22252F] pxs-sheen flex items-center justify-center text-[#9CA3AF] hover:text-white active:scale-[0.98] transition shrink-0 disabled:opacity-50"
            aria-label="Close journey modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="relative p-5 space-y-4 max-h-[82dvh] overflow-y-auto no-scrollbar">
          {/* Earned Weeks vs Calendar Week */}
          <div className="grid grid-cols-2 gap-3">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#131715] to-[#171920] border border-[#34D399]/25 pxs-sheen p-4">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#9CA3AF]">
                <Flame className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                <span className="truncate">Earned Weeks</span>
              </div>
              <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums text-[#34D399]">
                {earnedWeeks}
              </p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B7280] tabular-nums">
                ≥ {requiredSessions} sessions/wk
              </p>
            </div>

            <div className="relative overflow-hidden rounded-2xl bg-[#171920] border border-[#22252F] pxs-sheen p-4">
              <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-[#9CA3AF]">
                <Calendar className="w-3.5 h-3.5 text-pxs-accent shrink-0" />
                <span className="truncate">Calendar Week</span>
              </div>
              <p className="mt-2 text-3xl font-extrabold tracking-tight tabular-nums text-white">
                <span className="font-mono text-sm font-semibold text-[#6B7280] mr-1">
                  WK
                </span>
                {calendarWeek}
              </p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.1em] text-[#6B7280]">
                Ticks every Mon
              </p>
            </div>
          </div>

          {/* Current Week Progress Bar */}
          <div className="rounded-2xl bg-[#171920] border border-[#22252F] pxs-sheen p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9CA3AF]">
                This Week · Mon–Sun
              </span>
              <span
                className={`inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] tabular-nums ${
                  currentQualified ? "text-[#34D399]" : "text-pxs-accent"
                }`}
              >
                {currentQualified ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      Earned ({currentSessions}/{requiredSessions})
                    </span>
                  </>
                ) : (
                  <span>
                    {currentSessions}/{requiredSessions} Sessions
                  </span>
                )}
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#060608] border border-[#22252F] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  currentQualified
                    ? "bg-[#34D399] shadow-[0_0_12px_rgba(52,211,153,0.45)]"
                    : "bg-pxs-accent shadow-[0_0_12px_rgba(var(--pxs-accent-rgb),0.45)]"
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Last Week Status */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[#171920] border border-[#22252F] pxs-sheen">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9CA3AF]">
              Last Week
            </span>
            {lastWeekStatus === "made" && (
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] font-semibold text-[#34D399] tabular-nums">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Made ({lastWeekSessions}/{requiredSessions})
                </span>
              </span>
            )}
            {lastWeekStatus === "not_made" && (
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] font-semibold text-[#F59E0B] tabular-nums">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Missed ({lastWeekSessions}/{requiredSessions})
                </span>
              </span>
            )}
            {lastWeekStatus === null && (
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B7280]">
                Tracking starts this wk
              </span>
            )}
          </div>

          {/* Setup / Edit Baseline Form */}
          {!editing ? (
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B7280] tabular-nums truncate">
                Since Mon {journeyStats?.trackingStartMonday || "—"}
              </span>
              <button
                type="button"
                onClick={() => setEditing(true)}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-[#171920] border border-[#22252F] pxs-sheen font-mono text-[10px] uppercase tracking-[0.12em] font-semibold text-[#D1D5DB] hover:text-white hover:border-[#2F3342] active:scale-[0.98] transition shrink-0"
              >
                <Pencil className="w-3.5 h-3.5 text-pxs-accent" />
                <span>Edit Baseline</span>
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="rounded-2xl bg-[#171920] border border-[#22252F] pxs-sheen p-4 space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] font-semibold text-white">
                  {journeyStats?.isConfigured
                    ? "Edit Baseline"
                    : "Initialize Journey Baseline"}
                </span>
                {journeyStats?.isConfigured && (
                  <button
                    type="button"
                    onClick={() => {
                      setCalendarOpen(false);
                      setEditing(false);
                    }}
                    className="min-h-[36px] px-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[#9CA3AF] hover:text-white transition"
                  >
                    Cancel
                  </button>
                )}
              </div>

              {error && (
                <div className="px-3 py-2.5 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#EF4444]">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#9CA3AF] mb-1.5">
                    Base Earned Wks
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={baseEarnedWeeks}
                    onChange={(e) => setBaseEarnedWeeks(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#0F1014] border border-[#22252F] text-sm font-medium tabular-nums text-white focus:outline-none focus:border-pxs-accent transition"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#9CA3AF] mb-1.5">
                    Base Calendar Wk
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={baseCalendarWeek}
                    onChange={(e) => setBaseCalendarWeek(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#0F1014] border border-[#22252F] text-sm font-medium tabular-nums text-white focus:outline-none focus:border-pxs-accent transition"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#9CA3AF] mb-1.5">
                    Min Sessions / Wk
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={14}
                    value={minSessionsPerWeek}
                    onChange={(e) => setMinSessionsPerWeek(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#0F1014] border border-[#22252F] text-sm font-medium tabular-nums text-white focus:outline-none focus:border-pxs-accent transition"
                  />
                </div>

                {/* Custom Telemetry Calendar Trigger */}
                <div>
                  <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#9CA3AF] mb-1.5">
                    Start Monday
                  </label>
                  <button
                    type="button"
                    onClick={() => setCalendarOpen((prev) => !prev)}
                    className={`w-full min-h-[44px] px-2.5 py-2 rounded-xl bg-[#0F1014] border text-left flex items-center justify-between gap-1.5 active:scale-[0.98] transition ${
                      calendarOpen
                        ? "border-pxs-accent shadow-[0_0_0_1px_rgba(var(--pxs-accent-rgb),0.35)]"
                        : "border-[#22252F] hover:border-[#2F3342]"
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                      <Calendar className="w-3.5 h-3.5 text-pxs-accent shrink-0" />
                      <span className="font-mono text-[11px] font-medium tabular-nums text-white truncate">
                        {formatDisplayDate(selectedMondayYMD)}
                      </span>
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#6B7280] shrink-0 transition-transform duration-200 ${
                        calendarOpen ? "rotate-180 text-pxs-accent" : ""
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Custom PXS Telemetry Dark Calendar Popover */}
              {calendarOpen && (
                <div className="rounded-2xl bg-[#0B0D11] border border-[#22252F] pxs-sheen p-3.5 space-y-3 shadow-[0_14px_36px_rgba(0,0,0,0.65)]">
                  {/* Month Navigation */}
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => shiftMonth(-1)}
                      aria-label="Previous month"
                      className="w-9 h-9 rounded-xl bg-[#171920] border border-[#22252F] flex items-center justify-center text-[#9CA3AF] hover:text-white active:scale-[0.96] transition"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>

                    <div className="text-center">
                      <p className="text-xs font-bold tracking-tight text-white">
                        {MONTH_NAMES[viewCursor.month]}{" "}
                        <span className="font-mono font-semibold text-[#9CA3AF] tabular-nums">
                          {viewCursor.year}
                        </span>
                      </p>
                      <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-pxs-accent mt-0.5">
                        Select a Monday (MO)
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => shiftMonth(1)}
                      aria-label="Next month"
                      className="w-9 h-9 rounded-xl bg-[#171920] border border-[#22252F] flex items-center justify-center text-[#9CA3AF] hover:text-white active:scale-[0.96] transition"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Weekday Headers (Mon-First) */}
                  <div className="grid grid-cols-7 gap-1 text-center">
                    {WEEKDAYS_MON_FIRST.map((day, idx) => (
                      <span
                        key={day}
                        className={`font-mono text-[9px] font-semibold uppercase tracking-[0.1em] py-1 ${
                          idx === 0 ? "text-pxs-accent" : "text-[#6B7280]"
                        }`}
                      >
                        {day}
                      </span>
                    ))}
                  </div>

                                  {/* Day Grid (Mondays Only) */}
                  <div className="grid grid-cols-7 gap-1">
                    {monthCells.map((cellDate, idx) => {
                      if (!cellDate) {
                        return <div key={`empty-${idx}`} className="h-9" />;
                      }

                      const cellYMD = toLocalYMD(cellDate);
                      const cellMondayYMD = getMondayYYYYMMDD(cellYMD);
                      const isMonday = cellDate.getDay() === 1;
                      const isSelectedMonday = cellYMD === selectedMondayYMD;
                      const isInSelectedWeek =
                        cellMondayYMD === selectedMondayYMD;
                      const isToday = cellYMD === todayYMD;

                      return (
                        <button
                          key={cellYMD}
                          type="button"
                          disabled={!isMonday}
                          onClick={() => isMonday && handlePickDate(cellDate)}
                          className={`relative h-9 rounded-lg font-mono text-xs tabular-nums flex items-center justify-center transition ${
                            isSelectedMonday
                              ? 'bg-pxs-accent text-white font-bold shadow-[0_0_14px_rgba(var(--pxs-accent-rgb),0.45)]'
                              : isMonday
                              ? 'bg-[#171920] border border-[#2A2E3B] text-white font-semibold hover:border-pxs-accent active:scale-[0.94]'
                              : isInSelectedWeek
                              ? 'bg-pxs-accent/10 text-[#6B7280] cursor-not-allowed'
                              : 'text-[#4B5563]/60 cursor-not-allowed'
                          }`}
                        >
                          {cellDate.getDate()}
                          {isToday && !isSelectedMonday && (
                            <span
                              aria-hidden="true"
                              className="absolute bottom-1 h-1 w-1 rounded-full bg-pxs-accent"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>


                  {/* Quick Footer */}
                  <div className="flex items-center justify-between pt-2 border-t border-[#22252F]">
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B7280] tabular-nums">
                      MON · {selectedMondayYMD}
                    </span>
                    <button
                      type="button"
                      onClick={handleJumpThisMonday}
                      className="px-2.5 py-1.5 rounded-lg bg-pxs-accent/14 border border-pxs-accent/30 font-mono text-[10px] uppercase tracking-[0.12em] font-semibold text-pxs-accent hover:brightness-110 active:scale-[0.97] transition"
                    >
                      This Monday
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full min-h-[48px] flex items-center justify-center gap-2 py-3 rounded-xl bg-pxs-accent hover:brightness-110 active:scale-[0.98] text-sm font-semibold text-white shadow-[0_8px_24px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] transition disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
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
