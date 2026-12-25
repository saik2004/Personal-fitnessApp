import { useState, useMemo, useEffect } from 'react';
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
} from 'lucide-react';

const parseLocalDate = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const formatShortDate = (dateStr) => {
  const dt = parseLocalDate(dateStr);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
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

export default function WeightStatsView({ logs, goal, onSaveGoal, saving }) {
  const [isEditingGoal, setIsEditingGoal] = useState(false);
  const [showLockNudge, setShowLockNudge] = useState(false);
  const [targetInput, setTargetInput] = useState('');
  const [startInput, setStartInput] = useState('');
  const [lockOnSave, setLockOnSave] = useState(true);
  const [selectedPointId, setSelectedPointId] = useState(null);

  const chronoLogs = useMemo(() => {
    return [...logs].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  }, [logs]);

  const latestLog = chronoLogs.length > 0 ? chronoLogs[chronoLogs.length - 1] : null;
  const firstLog = chronoLogs.length > 0 ? chronoLogs[0] : null;
  const currentWeight = latestLog ? Number(latestLog.weightKg) : null;

  useEffect(() => {
    if (goal) {
      setTargetInput(goal.targetWeightKg != null ? Number(goal.targetWeightKg).toFixed(2) : '');
      setStartInput(goal.startWeightKg != null ? Number(goal.startWeightKg).toFixed(2) : '');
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
    const isReached = isLossGoal ? currentWeight <= target : currentWeight >= target;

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

  // Calendar-based 7-day rolling average (works for 2-3x/wk or daily)
  const sevenDayStats = useMemo(() => {
    const today = new Date();
    const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const MS_DAY = 86400000;

    const currentWindow = [];
    const prevWindow = [];

    chronoLogs.forEach((log) => {
      const dt = parseLocalDate(log.date);
      const diffDays = Math.floor((todayMidnight - dt) / MS_DAY);
      if (diffDays >= 0 && diffDays <= 6) {
        currentWindow.push(Number(log.weightKg));
      } else if (diffDays >= 7 && diffDays <= 13) {
        prevWindow.push(Number(log.weightKg));
      }
    });

    const avgCurrent =
      currentWindow.length > 0
        ? currentWindow.reduce((sum, v) => sum + v, 0) / currentWindow.length
        : null;
    const avgPrev =
      prevWindow.length > 0
        ? prevWindow.reduce((sum, v) => sum + v, 0) / prevWindow.length
        : null;

    const delta =
      avgCurrent !== null && avgPrev !== null ? avgCurrent - avgPrev : null;

    return {
      avgCurrent,
      countCurrent: currentWindow.length,
      avgPrev,
      delta,
    };
  }, [chronoLogs]);

  // Time-scaled SVG Trend Chart geometry
  const chartData = useMemo(() => {
    const width = 340;
    const height = 185;
    const pad = { top: 18, right: 16, bottom: 26, left: 38 };
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;

    if (chronoLogs.length === 0) {
      return { width, height, pad, points: [], yTicks: [], xTicks: [], goalY: null };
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

    return { width, height, pad, innerW, innerH, points, yTicks, xTicks, goalY };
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
          : ''
      );
      setTargetInput(
        goal?.targetWeightKg != null ? Number(goal.targetWeightKg).toFixed(2) : ''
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
      achievedAt: reachedNow ? goal?.achievedAt || new Date().toISOString() : null,
    });

    if (ok) {
      setIsEditingGoal(false);
    }
  };

  const polylinePoints = chartData.points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaPoints =
    chartData.points.length > 1
      ? `${chartData.points[0].x},${chartData.pad.top + chartData.innerH} ${polylinePoints} ${
          chartData.points[chartData.points.length - 1].x
        },${chartData.pad.top + chartData.innerH}`
      : '';

  return (
    <div className="space-y-4">
      {/* Lockable Goal Card */}
      <div
        className={`rounded-2xl bg-[#1E1E1E] border p-4 transition ${
          goalMetrics?.isReached
            ? 'border-emerald-500/45 shadow-[0_0_24px_rgba(16,185,129,0.08)]'
            : 'border-[#2A2A2A]'
        }`}
      >
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Target
              className={`w-4 h-4 ${
                goalMetrics?.isReached ? 'text-emerald-400' : 'text-[#007BFF]'
              }`}
            />
            <h2 className="text-sm font-semibold text-white">Weight Goal</h2>
          </div>

          {goal && !isEditingGoal && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleToggleLock}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                  goal.isLocked
                    ? 'bg-[#121212] text-[#9CA3AF] border-[#2A2A2A]'
                    : 'bg-[#007BFF]/15 text-[#007BFF] border-[#007BFF]/30'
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
                className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-[#2A2A2A] transition"
                aria-label="Edit goal"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {!goal && !isEditingGoal ? (
          <div className="text-center py-4 space-y-3">
            <p className="text-xs text-[#9CA3AF]">
              Set a target weight to track progress and unlock the dotted goal line.
            </p>
            <button
              type="button"
              onClick={() => {
                setStartInput(latestLog ? Number(latestLog.weightKg).toFixed(2) : '');
                setTargetInput('');
                setLockOnSave(true);
                setIsEditingGoal(true);
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#007BFF] text-white"
            >
              Set Weight Goal
            </button>
          </div>
        ) : isEditingGoal ? (
          <form onSubmit={handleGoalSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#9CA3AF] mb-1">
                  Start Weight (kg)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder={latestLog ? Number(latestLog.weightKg).toFixed(2) : '65.00'}
                  value={startInput}
                  onChange={(e) => setStartInput(sanitizeDecimalInput(e.target.value))}
                  className="w-full rounded-xl bg-[#121212] border border-[#2A2A2A] focus:border-[#007BFF] focus:outline-none px-3 py-2.5 text-sm font-semibold text-white tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#9CA3AF] mb-1">
                  Target Weight (kg)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="60.00"
                  value={targetInput}
                  onChange={(e) => setTargetInput(sanitizeDecimalInput(e.target.value))}
                  required
                  className="w-full rounded-xl bg-[#121212] border border-[#2A2A2A] focus:border-[#007BFF] focus:outline-none px-3 py-2.5 text-sm font-semibold text-white tabular-nums"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs text-[#9CA3AF] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={lockOnSave}
                onChange={(e) => setLockOnSave(e.target.checked)}
                className="rounded border-[#2A2A2A] bg-[#121212] accent-[#007BFF]"
              />
              Lock goal after saving to stay committed
            </label>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsEditingGoal(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-medium text-[#9CA3AF] bg-[#121212] border border-[#2A2A2A]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || !targetInput}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-[#007BFF] disabled:opacity-45"
              >
                {saving ? 'Saving...' : 'Save Goal'}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-3.5">
            {goalMetrics?.isReached && (
              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/25">
                <div className="flex items-center gap-2">
                  <Award className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-xs font-semibold text-emerald-300">
                    Target Weight Reached
                  </span>
                </div>
                <span className="text-[11px] font-medium text-emerald-400/90">
                  Milestone
                </span>
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-[#121212] border border-[#2A2A2A] py-2.5 px-2">
                <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                  Start
                </p>
                <p className="text-sm font-bold text-white tabular-nums mt-0.5">
                  {goalMetrics?.start != null
                    ? `${goalMetrics.start.toFixed(2)}`
                    : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-[#121212] border border-[#2A2A2A] py-2.5 px-2">
                <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                  Current
                </p>
                <p className="text-sm font-bold text-[#007BFF] tabular-nums mt-0.5">
                  {goalMetrics?.current != null
                    ? `${goalMetrics.current.toFixed(2)}`
                    : '—'}
                </p>
              </div>
              <div className="rounded-xl bg-[#121212] border border-[#2A2A2A] py-2.5 px-2">
                <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
                  Target
                </p>
                <p className="text-sm font-bold text-emerald-400 tabular-nums mt-0.5">
                  {goalMetrics?.target != null
                    ? `${goalMetrics.target.toFixed(2)}`
                    : '—'}
                </p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#9CA3AF]">
                  {goalMetrics?.isReached
                    ? '0.00 kg left'
                    : goalMetrics?.remainingKg != null
                    ? `${goalMetrics.remainingKg.toFixed(2)} kg to go`
                    : 'Log weight to track'}
                </span>
                <span className="font-semibold text-white tabular-nums">
                  {Math.round(goalMetrics?.percentLeft ?? 100)}% left
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#121212] border border-[#2A2A2A] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    goalMetrics?.isReached ? 'bg-emerald-400' : 'bg-[#007BFF]'
                  }`}
                  style={{ width: `${Math.min(100, Math.max(0, goalMetrics?.percentDone ?? 0))}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Calendar-Based 7-Day Average */}
      <div className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-4 flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-wider text-[#9CA3AF]">
            7-Day Calendar Average
          </p>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-2xl font-bold text-white tabular-nums">
              {sevenDayStats.avgCurrent !== null
                ? sevenDayStats.avgCurrent.toFixed(2)
                : '—'}
            </span>
            {sevenDayStats.avgCurrent !== null && (
              <span className="text-xs text-[#9CA3AF]">kg</span>
            )}
          </div>
          <p className="text-[11px] text-[#9CA3AF] mt-0.5">
            {sevenDayStats.countCurrent > 0
              ? `Based on ${sevenDayStats.countCurrent} weigh-in${
                  sevenDayStats.countCurrent === 1 ? '' : 's'
                } in last 7 days`
              : 'No weigh-ins logged in the last 7 days'}
          </p>
        </div>

        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wider text-[#9CA3AF]">
            vs Prev 7d
          </p>
          {sevenDayStats.delta !== null ? (
            <div
              className={`inline-flex items-center gap-1 mt-1 px-2.5 py-1 rounded-lg text-xs font-semibold tabular-nums ${
                Math.abs(sevenDayStats.delta) < 0.005
                  ? 'bg-[#121212] text-[#9CA3AF]'
                  : sevenDayStats.delta < 0
                  ? 'bg-emerald-500/15 text-emerald-400'
                  : 'bg-rose-500/15 text-rose-400'
              }`}
            >
              {Math.abs(sevenDayStats.delta) < 0.005 ? (
                <Minus className="w-3.5 h-3.5" />
              ) : sevenDayStats.delta < 0 ? (
                <TrendingDown className="w-3.5 h-3.5" />
              ) : (
                <TrendingUp className="w-3.5 h-3.5" />
              )}
              <span>
                {sevenDayStats.delta > 0 ? '+' : ''}
                {sevenDayStats.delta.toFixed(2)} kg
              </span>
            </div>
          ) : (
            <span className="text-xs text-[#6B7280] mt-1 inline-block">—</span>
          )}
        </div>
      </div>

      {/* Time-Scaled Trend Chart (SVG) */}
      <div className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-white">Weight Trend</h3>
            <p className="text-[11px] text-[#9CA3AF]">Time-scaled by date</p>
          </div>
          {activePoint && (
            <div className="text-right">
              <p className="text-sm font-bold text-white tabular-nums">
                {activePoint.weightKg.toFixed(2)} kg
              </p>
              <p className="text-[11px] text-[#9CA3AF]">
                {formatShortDate(activePoint.date)}
              </p>
            </div>
          )}
        </div>

        {chartData.points.length === 0 ? (
          <div className="h-44 flex items-center justify-center text-xs text-[#9CA3AF]">
            Log weigh-ins to visualize your trend chart.
          </div>
        ) : (
          <div className="w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${chartData.width} ${chartData.height}`}
              className="w-full h-auto overflow-visible"
            >
              <defs>
                <linearGradient id="weightAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#007BFF" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#007BFF" stopOpacity="0.0" />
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
                    stroke="#2A2A2A"
                    strokeWidth="1"
                  />
                  <text
                    x={chartData.pad.left - 6}
                    y={tick.y + 3}
                    textAnchor="end"
                    fill="#9CA3AF"
                    fontSize="9"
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
                    stroke="#10B981"
                    strokeWidth="1.25"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={chartData.width - chartData.pad.right}
                    y={chartData.goalY - 4}
                    textAnchor="end"
                    fill="#10B981"
                    fontSize="9"
                    fontWeight="600"
                  >
                    Goal {Number(goal.targetWeightKg).toFixed(1)}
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
                  stroke="#007BFF"
                  strokeWidth="2.2"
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
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 5 : 3}
                      fill={isSelected ? '#FFFFFF' : '#007BFF'}
                      stroke="#007BFF"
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
                      ? 'middle'
                      : idx === 0
                      ? 'start'
                      : 'end'
                  }
                  fill="#9CA3AF"
                  fontSize="9"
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
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-xs rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-[#007BFF]/15 text-[#007BFF]">
                  <Lock className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-white">
                  Goal is Locked
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowLockNudge(false)}
                className="text-[#9CA3AF] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#9CA3AF] leading-relaxed">
              You locked this target to stay consistent. Are you sure you want to
              unlock and modify your weight goal?
            </p>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowLockNudge(false)}
                className="py-2.5 rounded-xl text-xs font-semibold text-white bg-[#121212] border border-[#2A2A2A]"
              >
                Keep Locked
              </button>
              <button
                type="button"
                onClick={handleUnlockAndEdit}
                className="py-2.5 rounded-xl text-xs font-semibold text-white bg-[#007BFF]"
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
