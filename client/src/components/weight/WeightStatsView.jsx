import { useState, useMemo, useEffect } from "react";
import {
  Target,
  Lock,
  Unlock,
  Edit2,
  Award,
  TrendingDown,
  TrendingUp,
  Minus,
  X,
  ChevronLeft,
  ChevronRight,
  Droplets,
} from "lucide-react";

const parseLocalDate = (dateStr) => {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d);
};

const formatShortDate = (dateStr) => {
  const dt = parseLocalDate(dateStr);
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const getMondayOfDate = (dateObj) => {
  const d = new Date(
    dateObj.getFullYear(),
    dateObj.getMonth(),
    dateObj.getDate(),
  );
  const diff = (d.getDay() + 6) % 7; // Mon = 0 .. Sun = 6
  d.setDate(d.getDate() - diff);
  return d;
};

const addDays = (dateObj, days) => {
  const d = new Date(
    dateObj.getFullYear(),
    dateObj.getMonth(),
    dateObj.getDate(),
  );
  d.setDate(d.getDate() + days);
  return d;
};

const formatDateObjShort = (dateObj) =>
  dateObj.toLocaleDateString("en-US", { month: "short", day: "numeric" });

const formatWeightDelta = (deltaKg) => {
  if (deltaKg === null || Number.isNaN(deltaKg)) return null;
  const absKg = Math.abs(deltaKg);
  if (absKg < 0.005) return "0 g";
  const sign = deltaKg > 0 ? "+" : "-";
  if (absKg < 1) {
    return `${sign}${Math.round(absKg * 1000)} g`;
  }
  const cleanKg = Number(absKg.toFixed(2)).toString();
  return `${sign}${cleanKg} kg`;
};

const sanitizeDecimalInput = (raw) => {
  const cleaned = raw.replace(/[^0-9.]/g, "");
  const parts = cleaned.split(".");
  if (parts.length > 2) {
    return `${parts[0]}.${parts.slice(1).join("").slice(0, 2)}`;
  }
  if (parts.length === 2) {
    return `${parts[0]}.${parts[1].slice(0, 2)}`;
  }
  return cleaned;
};

export default function WeightStatsView({ logs, goal, onSaveGoal, saving }) {
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [showLockNudge, setShowLockNudge] = useState(false);
  const [targetInput, setTargetInput] = useState("");
  const [startInput, setStartInput] = useState("");
  const [lockOnSave, setLockOnSave] = useState(true);
  const [selectedPointId, setSelectedPointId] = useState(null);

  const chronoLogs = useMemo(() => {
    return [...logs].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  }, [logs]);

  const latestLog =
    chronoLogs.length > 0 ? chronoLogs[chronoLogs.length - 1] : null;
  const firstLog = chronoLogs.length > 0 ? chronoLogs[0] : null;
  const currentWeight = latestLog ? Number(latestLog.weightKg) : null;

  useEffect(() => {
    if (goal) {
      setTargetInput(
        goal.targetWeightKg != null
          ? Number(goal.targetWeightKg).toFixed(2)
          : "",
      );
      setStartInput(
        goal.startWeightKg != null ? Number(goal.startWeightKg).toFixed(2) : "",
      );
      setLockOnSave(Boolean(goal.isLocked));
    } else if (latestLog) {
      setStartInput(Number(latestLog.weightKg).toFixed(2));
    }
  }, [goal, latestLog?._id]);

  // Goal progress metrics
  const goalMetrics = useMemo(() => {
    if (!goal || goal.targetWeightKg == null) return null;
    const target = Number(goal.targetWeightKg);
    const start =
      goal.startWeightKg != null
        ? Number(goal.startWeightKg)
        : firstLog
          ? Number(firstLog.weightKg)
          : currentWeight;

    if (start == null || currentWeight == null) {
      return {
        start,
        target,
        current: currentWeight,
        percentLeft: 100,
        percentDone: 0,
        remainingKg: null,
        isReached: false,
      };
    }

    const isLossGoal = target < start;
    const totalDiff = Math.abs(target - start);
    const isReached = isLossGoal
      ? currentWeight <= target
      : currentWeight >= target;

    const remainingKg = isReached
      ? 0
      : isLossGoal
        ? Math.max(0, currentWeight - target)
        : Math.max(0, target - currentWeight);

    const percentLeft =
      totalDiff > 0
        ? Math.min(100, Math.max(0, (remainingKg / totalDiff) * 100))
        : isReached
          ? 0
          : 100;
    const percentDone = 100 - percentLeft;

    return {
      start,
      target,
      current: currentWeight,
      percentLeft,
      percentDone,
      remainingKg,
      isReached,
      isLossGoal,
    };
  }, [goal, currentWeight, firstLog]);

  const [weekOffset, setWeekOffset] = useState(0);

  // Monday-to-Monday Weekly Check-In (Start, End, Change in g/kg, & Avg)
  const weeklyCheckin = useMemo(() => {
    const baseMonday = getMondayOfDate(new Date());
    const weekStart = addDays(baseMonday, weekOffset * 7);
    const weekEnd = addDays(weekStart, 7); // Following Monday

    const startMs = weekStart.getTime();
    const endMs = weekEnd.getTime();

    const monToMonLogs = chronoLogs.filter((log) => {
      const t = parseLocalDate(log.date).getTime();
      return t >= startMs && t <= endMs;
    });

    // Average uses Mon–Sun so Mondays aren't double-counted across weeks
    const monToSunLogs = monToMonLogs.filter(
      (log) => parseLocalDate(log.date).getTime() < endMs,
    );
    const avgPool = monToSunLogs.length > 0 ? monToSunLogs : monToMonLogs;

    const avgKg =
      avgPool.length > 0
        ? avgPool.reduce((sum, l) => sum + Number(l.weightKg), 0) /
          avgPool.length
        : null;

    const startEntry = monToMonLogs[0] || null;
    const endEntry =
      monToMonLogs.length >= 2 ? monToMonLogs[monToMonLogs.length - 1] : null;

    const deltaKg =
      startEntry && endEntry
        ? Number(endEntry.weightKg) - Number(startEntry.weightKg)
        : null;

    const isLossGoal = goalMetrics ? goalMetrics.isLossGoal : true;
    const isNeutral = deltaKg !== null && Math.abs(deltaKg) < 0.005;
    const isFavorable =
      deltaKg !== null && !isNeutral
        ? isLossGoal
          ? deltaKg < 0
          : deltaKg > 0
        : null;

    return {
      rangeLabel: `${formatDateObjShort(weekStart)} – ${formatDateObjShort(weekEnd)}`,
      startEntry,
      endEntry,
      avgKg,
      logCount: monToMonLogs.length,
      deltaKg,
      deltaLabel: formatWeightDelta(deltaKg),
      isNeutral,
      isFavorable,
    };
  }, [chronoLogs, weekOffset, goalMetrics]);

  // Time-scaled SVG Trend Chart geometry
  const chartData = useMemo(() => {
    const width = 340;
    const height = 185;
    const pad = { top: 18, right: 16, bottom: 26, left: 38 };
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;

    if (chronoLogs.length === 0) {
      return {
        width,
        height,
        pad,
        points: [],
        yTicks: [],
        xTicks: [],
        goalY: null,
      };
    }

    const timestamps = chronoLogs.map((l) => parseLocalDate(l.date).getTime());
    const minT = Math.min(...timestamps);
    const maxT = Math.max(...timestamps);
    const spanT = Math.max(maxT - minT, 86400000);

    const weights = chronoLogs.map((l) => Number(l.weightKg));
    if (goal?.targetWeightKg != null) {
      weights.push(Number(goal.targetWeightKg));
    }

    const rawMin = Math.min(...weights);
    const rawMax = Math.max(...weights);
    const range = Math.max(rawMax - rawMin, 1.5);
    const minW = rawMin - range * 0.15;
    const maxW = rawMax + range * 0.15;

    const mapX = (t) =>
      chronoLogs.length === 1
        ? pad.left + innerW / 2
        : pad.left + ((t - minT) / spanT) * innerW;

    const mapY = (w) =>
      pad.top + innerH - ((w - minW) / (maxW - minW)) * innerH;

    const points = chronoLogs.map((l, idx) => ({
      id: l._id,
      date: l.date,
      weightKg: Number(l.weightKg),
      x: mapX(timestamps[idx]),
      y: mapY(Number(l.weightKg)),
    }));

    const yTicks = [0, 0.5, 1].map((ratio) => {
      const val = minW + (maxW - minW) * ratio;
      return {
        val: val.toFixed(1),
        y: mapY(val),
      };
    });

    const xTicks =
      chronoLogs.length === 1
        ? [{ label: formatShortDate(chronoLogs[0].date), x: points[0].x }]
        : [
            { label: formatShortDate(chronoLogs[0].date), x: pad.left },
            {
              label: formatShortDate(chronoLogs[chronoLogs.length - 1].date),
              x: pad.left + innerW,
            },
          ];

    const goalY =
      goal?.targetWeightKg != null ? mapY(Number(goal.targetWeightKg)) : null;

    return {
      width,
      height,
      pad,
      innerW,
      innerH,
      points,
      yTicks,
      xTicks,
      goalY,
    };
  }, [chronoLogs, goal]);

  const activePoint = useMemo(() => {
    if (!chartData.points.length) return null;
    if (selectedPointId) {
      return (
        chartData.points.find((p) => p.id === selectedPointId) ||
        chartData.points[chartData.points.length - 1]
      );
    }
    return chartData.points[chartData.points.length - 1];
  }, [chartData.points, selectedPointId]);

  const handleEditClick = () => {
    if (goal?.isLocked) {
      setShowLockNudge(true);
    } else {
      setStartInput(
        goal?.startWeightKg != null
          ? Number(goal.startWeightKg).toFixed(2)
          : latestLog
            ? Number(latestLog.weightKg).toFixed(2)
            : "",
      );
      setTargetInput(
        goal?.targetWeightKg != null
          ? Number(goal.targetWeightKg).toFixed(2)
          : "",
      );
      setLockOnSave(Boolean(goal?.isLocked));
      setIsEditingGoal(true);
    }
  };

  const handleToggleLock = async () => {
    if (!goal) return;
    if (goal.isLocked) {
      setShowLockNudge(true);
    } else {
      await onSaveGoal({
        targetWeightKg: Number(goal.targetWeightKg),
        startWeightKg: Number(goal.startWeightKg),
        isLocked: true,
        achievedAt: goal.achievedAt || null,
      });
    }
  };

  const handleUnlockAndEdit = async () => {
    setShowLockNudge(false);
    if (goal) {
      await onSaveGoal({
        targetWeightKg: Number(goal.targetWeightKg),
        startWeightKg: Number(goal.startWeightKg),
        isLocked: false,
        achievedAt: goal.achievedAt || null,
      });
    }
    setLockOnSave(false);
    setIsEditingGoal(true);
  };

  const handleGoalSubmit = async (e) => {
    e.preventDefault();
    const parsedTarget = parseFloat(targetInput);
    const fallbackStart = latestLog
      ? Number(latestLog.weightKg)
      : firstLog
        ? Number(firstLog.weightKg)
        : parsedTarget;
    const parsedStart = startInput ? parseFloat(startInput) : fallbackStart;

    if (
      Number.isNaN(parsedTarget) ||
      parsedTarget < 20 ||
      parsedTarget > 350 ||
      Number.isNaN(parsedStart)
    ) {
      return;
    }

    const isLoss = parsedTarget < parsedStart;
    const reachedNow =
      currentWeight != null &&
      (isLoss ? currentWeight <= parsedTarget : currentWeight >= parsedTarget);

    const ok = await onSaveGoal({
      targetWeightKg: Math.round(parsedTarget * 100) / 100,
      startWeightKg: Math.round(parsedStart * 100) / 100,
      isLocked: lockOnSave,
      achievedAt: reachedNow
        ? goal?.achievedAt || new Date().toISOString()
        : null,
    });

    if (ok) {
      setIsEditingGoal(false);
    }
  };

  const polylinePoints = chartData.points.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPoints =
    chartData.points.length > 1
      ? `${chartData.points[0].x},${chartData.pad.top + chartData.innerH} ${polylinePoints} ${
          chartData.points[chartData.points.length - 1].x
        },${chartData.pad.top + chartData.innerH}`
      : "";

  return (
    <div className="space-y-4">
      {/* Lockable Goal Card */}
      <div
        className={`relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border pxs-sheen p-4 shadow-[0_14px_36px_rgba(0,0,0,0.45)] transition ${
          goalMetrics?.isReached
            ? "border-[#34D399]/45 shadow-[0_0_28px_rgba(52,211,153,0.1)]"
            : "border-[#282B36]"
        }`}
      >
        {/* Top Telemetry Rail */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
          style={{
            background: goalMetrics?.isReached
              ? "linear-gradient(90deg, transparent 0%, #34D399 50%, transparent 100%)"
              : "linear-gradient(90deg, transparent 0%, #38BDF8 50%, transparent 100%)",
            opacity: 0.8,
          }}
        />

        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="flex items-center gap-2.5">
            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                goalMetrics?.isReached
                  ? "border-[#34D399]/35 bg-[#34D399]/12 text-[#34D399]"
                  : "border-[#38BDF8]/30 bg-[#38BDF8]/12 text-[#7DD3FC]"
              }`}
            >
              <Target className="w-4 h-4" />
            </div>
            <h2 className="text-[15px] font-extrabold tracking-tight text-white">
              Weight Goal
            </h2>
          </div>

          {goal && !isEditingGoal && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleLock}
                className={`flex h-8 items-center gap-1.5 px-2.5 rounded-lg font-mono text-[10px] font-bold uppercase tracking-[0.08em] border active:scale-95 transition ${
                  goal.isLocked
                    ? "bg-[#F59E0B]/10 text-[#FCD34D] border-[#F59E0B]/30 hover:bg-[#F59E0B]/16"
                    : "bg-[#1E2028] text-[#9CA3AF] border-[#2C303D] hover:text-white"
                }`}
              >
                {goal.isLocked ? (
                  <>
                    <Lock className="w-3 h-3" />
                    Locked
                  </>
                ) : (
                  <>
                    <Unlock className="w-3 h-3" />
                    Unlocked
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleEditClick}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1E2028] border border-[#2C303D] text-[#9CA3AF] hover:border-[#3A3F50] hover:text-white active:scale-95 transition"
                aria-label="Edit goal"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {!goal && !isEditingGoal ? (
          <div className="text-center py-4 space-y-3">
            <p className="text-xs text-[#9CA3AF] leading-relaxed">
              Set a target weight to track progress and unlock the dotted goal
              line.
            </p>
            <button
              type="button"
              onClick={() => {
                setStartInput(
                  latestLog ? Number(latestLog.weightKg).toFixed(2) : "",
                );
                setTargetInput("");
                setLockOnSave(true);
                setIsEditingGoal(true);
              }}
              className="min-h-[42px] px-4 rounded-xl text-xs font-semibold bg-pxs-accent hover:brightness-110 text-white shadow-[0_6px_18px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition"
            >
              Set Weight Goal
            </button>
          </div>
        ) : isEditingGoal ? (
          <form onSubmit={handleGoalSubmit} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-[#9CA3AF] mb-1.5">
                  Start Weight (kg)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder={
                    latestLog ? Number(latestLog.weightKg).toFixed(2) : "65.00"
                  }
                  value={startInput}
                  onChange={(e) =>
                    setStartInput(sanitizeDecimalInput(e.target.value))
                  }
                  className="min-h-[44px] w-full rounded-xl bg-[#0F1015] border border-[#262934] focus:border-pxs-accent focus:outline-none px-3 py-2 font-mono text-sm font-bold text-white tabular-nums placeholder:text-[#4B5563] transition"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#9CA3AF] mb-1.5">
                  Target Weight (kg)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="60.00"
                  value={targetInput}
                  onChange={(e) =>
                    setTargetInput(sanitizeDecimalInput(e.target.value))
                  }
                  required
                  className="min-h-[44px] w-full rounded-xl bg-[#0F1015] border border-[#262934] focus:border-pxs-accent focus:outline-none px-3 py-2 font-mono text-sm font-bold text-white tabular-nums placeholder:text-[#4B5563] transition"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 rounded-xl bg-[#0F1015] border border-[#232632] px-3 py-2.5 text-xs font-medium text-[#D1D5DB] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={lockOnSave}
                onChange={(e) => setLockOnSave(e.target.checked)}
                className="h-4 w-4 rounded border-[#2C303D] bg-[#181B23] accent-[var(--pxs-accent)]"
              />
              Lock goal after saving to stay committed
            </label>

            <div className="flex justify-end gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => setIsEditingGoal(false)}
                className="min-h-[40px] px-4 rounded-xl text-xs font-semibold text-[#D1D5DB] bg-[#1E2028] border border-[#2C303D] hover:text-white active:scale-[0.98] transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !targetInput}
                className="min-h-[40px] px-4 rounded-xl text-xs font-semibold text-white bg-pxs-accent hover:brightness-110 shadow-[0_6px_16px_rgba(var(--pxs-accent-rgb),0.26),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition disabled:opacity-40 disabled:shadow-none"
              >
                {saving ? "Saving..." : "Save Goal"}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-3.5">
            {goalMetrics?.isReached && (
              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#34D399]/10 border border-[#34D399]/30">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-[#34D399] shrink-0" />
                  <span className="text-xs font-bold text-[#6EE7B7]">
                    Target Weight Reached
                  </span>
                </div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-[#34D399]">
                  Milestone
                </span>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[#0F1015] border border-[#232632] py-2.5 px-2">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B7280]">
                  Start
                </p>
                <p className="font-mono text-sm font-bold text-white tabular-nums mt-1">
                  {goalMetrics?.start != null
                    ? `${goalMetrics.start.toFixed(2)}`
                    : "—"}
                </p>
              </div>
              <div className="rounded-xl bg-[#0F1015] border border-[#232632] py-2.5 px-2">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B7280]">
                  Current
                </p>
                <p className="font-mono text-sm font-bold text-[#7DD3FC] tabular-nums mt-1">
                  {goalMetrics?.current != null
                    ? `${goalMetrics.current.toFixed(2)}`
                    : "—"}
                </p>
              </div>
              <div className="rounded-xl bg-[#0F1015] border border-[#232632] py-2.5 px-2">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B7280]">
                  Target
                </p>
                <p className="font-mono text-sm font-bold text-[#34D399] tabular-nums mt-1">
                  {goalMetrics?.target != null
                    ? `${goalMetrics.target.toFixed(2)}`
                    : "—"}
                </p>
              </div>
            </div>

            {/* Glowing LED Dot-Matrix Progress */}
            {(() => {
              const totalCols = 32;
              const rows = 4;
              const pctDone = Math.min(
                100,
                Math.max(0, goalMetrics?.percentDone ?? 0),
              );
              const filledCols =
                pctDone > 0
                  ? Math.max(1, Math.round((pctDone / 100) * totalCols))
                  : 0;

              // Swap these 3 values to test any preset from the table above
              const led = goalMetrics?.isReached
                ? { main: "#34D399", edge: "#A7F3D0", rgb: "52, 211, 153" }
                : { main: "#A3E635", edge: "#ECFCCB", rgb: "163, 230, 53" };

              return (
                <div className="rounded-xl bg-[#090A0E] border border-[#22252F] p-3.5 space-y-3">
                  {/* Hero Telemetry Readout */}
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-baseline gap-2 min-w-0">
                      <span
                        className="font-mono text-2xl font-extrabold tracking-tight tabular-nums text-white leading-none"
                        style={{
                          textShadow: `0 0 12px rgba(${led.rgb}, 0.45), 0 0 28px rgba(${led.rgb}, 0.65)`,
                        }}
                      >
                        {goalMetrics?.isReached
                          ? "0.00"
                          : goalMetrics?.remainingKg != null
                            ? goalMetrics.remainingKg.toFixed(2)
                            : "—"}
                      </span>
                      <span
                        className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                        style={{
                          color: led.main,
                          textShadow: `0 0 10px rgba(${led.rgb}, 0.8), 0 0 20px rgba(${led.rgb}, 0.55)`,
                        }}
                      >
                        {goalMetrics?.isReached
                          ? "Goal Reached"
                          : goalMetrics?.remainingKg != null
                            ? "KG Left"
                            : "Log Weight"}
                      </span>
                    </div>

                    <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums text-[#9CA3AF]">
                      {Math.round(pctDone)}%
                      <span className="ml-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6B7280]">
                        done
                      </span>
                    </span>
                  </div>

                  {/* 4-Row LED Dot Matrix */}
                  <div
                    className="relative py-1"
                    role="progressbar"
                    aria-valuenow={Math.round(pctDone)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    {filledCols > 0 && (
                      <div
                        className="pointer-events-none absolute -inset-y-1 left-0 rounded-full blur-lg transition-all duration-500"
                        style={{
                          width: `${(filledCols / totalCols) * 100}%`,
                          backgroundColor: `rgba(${led.rgb}, 0.38)`,
                        }}
                      />
                    )}

                    <div className="relative flex items-center justify-between gap-[3px]">
                      {Array.from({ length: totalCols }).map((_, colIdx) => {
                        const isLit = colIdx < filledCols;
                        const isLeadingEdge =
                          isLit &&
                          colIdx === filledCols - 1 &&
                          filledCols < totalCols;

                        return (
                          <div
                            key={colIdx}
                            className="flex flex-col items-center gap-[3.5px]"
                          >
                            {Array.from({ length: rows }).map((__, rowIdx) => (
                              <span
                                key={rowIdx}
                                className="h-[3.5px] w-[3.5px] rounded-full transition-all duration-300"
                                style={
                                  isLeadingEdge
                                    ? {
                                        backgroundColor: led.edge,
                                        boxShadow: `0 0 6px rgba(${led.rgb}, 1), 0 0 14px rgba(${led.rgb}, 0.9)`,
                                      }
                                    : isLit
                                      ? {
                                          backgroundColor: led.main,
                                          boxShadow: `0 0 5px rgba(${led.rgb}, 0.95), 0 0 11px rgba(${led.rgb}, 0.7)`,
                                        }
                                      : { backgroundColor: "#262933" }
                                }
                              />
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* Weekly Check-In (Mon -> Mon) */}

      <div className="rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen p-4 space-y-3 shadow-[0_12px_32px_rgba(0,0,0,0.4)]">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF]">
              Weekly Check-In · Mon → Mon
            </p>
            <p className="mt-0.5 text-sm font-extrabold tracking-tight tabular-nums text-white">
              {weeklyCheckin.rangeLabel}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setWeekOffset((prev) => prev - 1)}
              aria-label="Previous week"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2C303D] bg-[#1E2028] hover:border-[#3A3F50] hover:bg-[#252834] text-[#9CA3AF] hover:text-white active:scale-95 transition"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={weekOffset === 0}
              onClick={() => setWeekOffset((prev) => Math.min(0, prev + 1))}
              aria-label="Next week"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2C303D] bg-[#1E2028] hover:border-[#3A3F50] hover:bg-[#252834] text-[#9CA3AF] hover:text-white active:scale-95 transition disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Net Weekly Change */}
        <div className="flex items-center justify-between rounded-xl bg-[#0F1015] border border-[#232632] px-3.5 py-2.5">
          <span className="text-xs font-medium text-[#9CA3AF]">Net Change</span>
          {weeklyCheckin.deltaLabel ? (
            <span
              className={`inline-flex items-center gap-1.5 font-mono text-base font-extrabold tabular-nums ${
                weeklyCheckin.isNeutral
                  ? "text-[#9CA3AF]"
                  : weeklyCheckin.isFavorable
                    ? "text-[#34D399]"
                    : "text-[#FB7185]"
              }`}
            >
              {weeklyCheckin.isNeutral ? (
                <Minus className="h-4 w-4" />
              ) : weeklyCheckin.deltaKg < 0 ? (
                <TrendingDown className="h-4 w-4" />
              ) : (
                <TrendingUp className="h-4 w-4" />
              )}
              {weeklyCheckin.deltaLabel}
            </span>
          ) : (
            <span className="font-mono text-xs font-medium text-[#6B7280]">
              Need 2+ logs
            </span>
          )}
        </div>

        {/* Start / End / Week Avg Grid */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-[#0F1015] border border-[#232632] py-2.5 px-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B7280]">
              Start
            </p>
            <p className="font-mono text-sm font-bold text-white tabular-nums mt-1">
              {weeklyCheckin.startEntry
                ? Number(weeklyCheckin.startEntry.weightKg).toFixed(2)
                : "—"}
            </p>
            <p className="font-mono text-[9px] text-[#6B7280] mt-0.5">
              {weeklyCheckin.startEntry
                ? formatShortDate(weeklyCheckin.startEntry.date)
                : "No log"}
            </p>
          </div>

          <div className="rounded-xl bg-[#0F1015] border border-[#232632] py-2.5 px-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B7280]">
              End
            </p>
            <p className="font-mono text-sm font-bold text-white tabular-nums mt-1">
              {weeklyCheckin.endEntry
                ? Number(weeklyCheckin.endEntry.weightKg).toFixed(2)
                : "—"}
            </p>
            <p className="font-mono text-[9px] text-[#6B7280] mt-0.5">
              {weeklyCheckin.endEntry
                ? formatShortDate(weeklyCheckin.endEntry.date)
                : "Waiting"}
            </p>
          </div>

          <div className="rounded-xl bg-[#38BDF8]/[0.06] border border-[#38BDF8]/30 py-2.5 px-2">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7DD3FC]">
              Week Avg
            </p>
            <p className="font-mono text-sm font-extrabold text-white tabular-nums mt-1">
              {weeklyCheckin.avgKg !== null
                ? weeklyCheckin.avgKg.toFixed(2)
                : "—"}
            </p>
            <p className="font-mono text-[9px] text-[#7DD3FC]/75 mt-0.5 tabular-nums">
              {weeklyCheckin.logCount > 0
                ? `${weeklyCheckin.logCount} ${
                    weeklyCheckin.logCount === 1 ? "log" : "logs"
                  }`
                : "No logs"}
            </p>
          </div>
        </div>

        {/* Integrated Water-Weight Cue */}
        <p className="flex items-center gap-1.5 border-t border-[#22252F] pt-2.5 text-[11px] text-[#9CA3AF]">
          <Droplets className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
          <span>
            Water weight shifts daily — trust{" "}
            <span className="font-semibold text-[#7DD3FC]">Week Avg</span>.
          </span>
        </p>
      </div>

      {/* Time-Scaled Trend Chart (SVG) */}
      <div className="rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen p-4 space-y-3 shadow-[0_12px_32px_rgba(0,0,0,0.4)]">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-extrabold tracking-tight text-white">
              Weight Trend
            </h3>
            <p className="text-[11px] font-medium text-[#9CA3AF]">
              Time-scaled by date · Tap point to inspect
            </p>
          </div>
          {activePoint && (
            <div className="shrink-0 rounded-xl bg-[#0F1015] border border-[#252833] px-2.5 py-1.5 text-right">
              <p className="font-mono text-sm font-bold text-white tabular-nums leading-tight">
                {activePoint.weightKg.toFixed(2)}
                <span className="text-[10px] font-medium text-[#6B7280] ml-0.5">
                  kg
                </span>
              </p>
              <p className="font-mono text-[10px] font-semibold text-[#7DD3FC]">
                {formatShortDate(activePoint.date)}
              </p>
            </div>
          )}
        </div>

        {chartData.points.length === 0 ? (
          <div className="h-44 rounded-xl bg-[#0F1015] border border-[#232632] flex items-center justify-center text-xs text-[#6B7280]">
            Log weigh-ins to visualize your trend chart.
          </div>
        ) : (
          <div className="w-full overflow-hidden rounded-xl bg-[#0F1015] border border-[#232632] px-2 py-2.5">
            <svg
              viewBox={`0 0 ${chartData.width} ${chartData.height}`}
              className="w-full h-auto overflow-visible"
            >
              <defs>
                <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.26" />
                  <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid & Y labels */}
              {chartData.yTicks.map((tick, idx) => (
                <g key={idx}>
                  <line
                    x1={chartData.pad.left}
                    y1={tick.y}
                    x2={chartData.width - chartData.pad.right}
                    y2={tick.y}
                    stroke="#22252F"
                    strokeWidth="1"
                  />
                  <text
                    x={chartData.pad.left - 6}
                    y={tick.y + 3}
                    textAnchor="end"
                    fill="#6B7280"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {tick.val}
                  </text>
                </g>
              ))}

              {/* Dotted Goal Line */}
              {chartData.goalY !== null && (
                <g>
                  <line
                    x1={chartData.pad.left}
                    y1={chartData.goalY}
                    x2={chartData.width - chartData.pad.right}
                    y2={chartData.goalY}
                    stroke="#34D399"
                    strokeWidth="1.25"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={chartData.width - chartData.pad.right}
                    y={chartData.goalY - 5}
                    textAnchor="end"
                    fill="#34D399"
                    fontSize="9"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    GOAL {Number(goal.targetWeightKg).toFixed(1)}
                  </text>
                </g>
              )}

              {/* Area Fill */}
              {areaPoints && (
                <polygon points={areaPoints} fill="url(#weightAreaGrad)" />
              )}

              {/* Trend Line */}
              {chartData.points.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#38BDF8"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylinePoints}
                />
              )}

              {/* Interactive Data Points */}
              {chartData.points.map((pt) => {
                const isSelected = activePoint?.id === pt.id;
                return (
                  <g
                    key={pt.id}
                    onClick={() => setSelectedPointId(pt.id)}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={8}
                        fill="#38BDF8"
                        fillOpacity="0.18"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 4.5 : 3}
                      fill={isSelected ? "#FFFFFF" : "#38BDF8"}
                      stroke="#38BDF8"
                      strokeWidth={isSelected ? 2.5 : 1.5}
                    />
                    <circle cx={pt.x} cy={pt.y} r="12" fill="transparent" />
                  </g>
                );
              })}

              {/* X Axis Labels */}
              {chartData.xTicks.map((tick, idx) => (
                <text
                  key={idx}
                  x={tick.x}
                  y={chartData.height - 6}
                  textAnchor={
                    chartData.xTicks.length === 1
                      ? "middle"
                      : idx === 0
                        ? "start"
                        : "end"
                  }
                  fill="#6B7280"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {tick.label}
                </text>
              ))}
            </svg>
          </div>
        )}
      </div>

      {/* Subtle Edit-Nudge Confirmation Popup */}
      {showLockNudge && (
        <div
          className="fixed inset-0 z-50 bg-[#060608]/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setShowLockNudge(false)}
        >
          <div
            className="relative w-full max-w-xs overflow-hidden rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen p-5 space-y-4 shadow-[0_24px_64px_rgba(0,0,0,0.85)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Amber Lock Rail */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
              style={{
                background:
                  "linear-gradient(90deg, transparent 0%, #F59E0B 50%, transparent 100%)",
                boxShadow: "0 0 12px rgba(245, 158, 11, 0.45)",
              }}
            />

            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/12 text-[#FCD34D]">
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#FCD34D]">
                    Commitment Lock
                  </p>
                  <h3 className="text-sm font-extrabold tracking-tight text-white">
                    Goal is Locked
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowLockNudge(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1E2028] border border-[#2C303D] text-[#9CA3AF] hover:text-white active:scale-95 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#9CA3AF] leading-relaxed">
              You locked this target to stay consistent. Are you sure you want
              to unlock and modify your weight goal?
            </p>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowLockNudge(false)}
                className="min-h-[42px] rounded-xl text-xs font-semibold text-[#D1D5DB] bg-[#1E2028] hover:bg-[#252834] border border-[#2C303D] hover:text-white active:scale-[0.98] transition"
              >
                Keep Locked
              </button>
              <button
                type="button"
                onClick={handleUnlockAndEdit}
                className="min-h-[42px] rounded-xl text-xs font-semibold text-white bg-pxs-accent hover:brightness-110 shadow-[0_6px_16px_rgba(var(--pxs-accent-rgb),0.26),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition"
              >
                Unlock &amp; Edit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
