import { useState, useMemo } from 'react';
import { Clock, Flame, Route, Footprints } from 'lucide-react';

const MIX_COLORS = [
  '#34D399',
  '#38BDF8',
  '#F59E0B',
  '#A855F7',
  '#FB7185',
  '#2F81F7',
];

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const parseLocalDate = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const toDateKey = (dt) => {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getMondayOfWeek = (dt) => {
  const copy = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate());
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  return copy;
};

const formatShortDate = (dt) =>
  dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

const formatPace = (minPerKm) => {
  if (!minPerKm || !Number.isFinite(minPerKm)) return '—';
  const mins = Math.floor(minPerKm);
  const secs = Math.round((minPerKm - mins) * 60);
  return `${mins}:${String(secs).padStart(2, '0')} /km`;
};

export default function CardioStatsView({ logs }) {
  const [timeframe, setTimeframe] = useState('1M'); // '1M' | '3M' | 'All'
  const [trendMetric, setTrendMetric] = useState('minutes'); // 'minutes' | 'distance'
  const [selectedBucketKey, setSelectedBucketKey] = useState(null);

  const today = useMemo(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  // 1. Compact KPI Strip (30-Day & All-Time summary)
  const kpi = useMemo(() => {
    const MS_DAY = 86400000;
    let totalMin30 = 0;
    let sessions30 = 0;
    let totalDist30 = 0;
    let totalSteps30 = 0;

    logs.forEach((l) => {
      const dt = parseLocalDate(l.date);
      const diff = Math.floor((today - dt) / MS_DAY);
      if (diff >= 0 && diff < 30) {
        totalMin30 += Number(l.durationMin) || 0;
        sessions30 += 1;
        totalDist30 += Number(l.distanceKm) || 0;
        totalSteps30 += Number(l.steps) || 0;
      }
    });

    return {
      totalMin30: Math.round(totalMin30),
      sessions30,
      totalDist30: Math.round(totalDist30 * 10) / 10,
      totalSteps30,
    };
  }, [logs, today]);

  // 2. Current Week Mon-Sun Bar Chart
  const weeklyBars = useMemo(() => {
    const monday = getMondayOfWeek(today);
    const todayKey = toDateKey(today);

    const days = WEEKDAYS.map((label, idx) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + idx);
      const key = toDateKey(d);
      return {
        label,
        key,
        minutes: 0,
        isToday: key === todayKey,
      };
    });

    const mapByKey = Object.fromEntries(days.map((d) => [d.key, d]));

    logs.forEach((l) => {
      if (mapByKey[l.date]) {
        mapByKey[l.date].minutes += Number(l.durationMin) || 0;
      }
    });

    const maxMin = Math.max(...days.map((d) => d.minutes), 30);
    const totalWeekMin = Math.round(
      days.reduce((sum, d) => sum + d.minutes, 0)
    );

    return { days, maxMin, totalWeekMin };
  }, [logs, today]);

  // 3. 30-Day Activity Mix
  const activityMix = useMemo(() => {
    const MS_DAY = 86400000;
    const totals = {};
    let grandTotal = 0;

    logs.forEach((l) => {
      const dt = parseLocalDate(l.date);
      const diff = Math.floor((today - dt) / MS_DAY);
      if (diff >= 0 && diff < 30) {
        const type = l.activityType || 'Other';
        const min = Number(l.durationMin) || 0;
        totals[type] = (totals[type] || 0) + min;
        grandTotal += min;
      }
    });

    const segments = Object.entries(totals)
      .sort((a, b) => b[1] - a[1])
      .map(([name, minutes], idx) => ({
        name,
        minutes: Math.round(minutes),
        pct: grandTotal > 0 ? (minutes / grandTotal) * 100 : 0,
        color: MIX_COLORS[idx % MIX_COLORS.length],
      }));

    return { segments, grandTotal: Math.round(grandTotal) };
  }, [logs, today]);

  // 4. Weekly Aggregated Trend Line (1M | 3M | All)
  const trendChart = useMemo(() => {
    const MS_DAY = 86400000;
    const cutoffDays = timeframe === '1M' ? 30 : timeframe === '3M' ? 90 : null;

    const filtered = logs.filter((l) => {
      if (cutoffDays === null) return true;
      const dt = parseLocalDate(l.date);
      const diff = Math.floor((today - dt) / MS_DAY);
      return diff >= 0 && diff <= cutoffDays;
    });

    const weekMap = new Map();
    filtered.forEach((l) => {
      const mon = getMondayOfWeek(parseLocalDate(l.date));
      const key = toDateKey(mon);
      if (!weekMap.has(key)) {
        weekMap.set(key, {
          key,
          date: mon,
          minutes: 0,
          distanceKm: 0,
          timedDistMin: 0,
          timedDistKm: 0,
        });
      }
      const bucket = weekMap.get(key);
      const mins = Number(l.durationMin) || 0;
      const dist = Number(l.distanceKm) || 0;
      bucket.minutes += mins;
      bucket.distanceKm += dist;
      if (dist > 0 && mins > 0) {
        bucket.timedDistMin += mins;
        bucket.timedDistKm += dist;
      }
    });

    const buckets = Array.from(weekMap.values()).sort(
      (a, b) => a.date - b.date
    );

    const width = 340;
    const height = 165;
    const pad = { top: 16, right: 16, bottom: 24, left: 36 };
    const innerW = width - pad.left - pad.right;
    const innerH = height - pad.top - pad.bottom;

    if (buckets.length === 0) {
      return { width, height, pad, innerW, innerH, points: [], yTicks: [], xTicks: [] };
    }

    const values = buckets.map((b) =>
      trendMetric === 'minutes' ? b.minutes : b.distanceKm
    );
    const maxVal = Math.max(...values, trendMetric === 'minutes' ? 30 : 2);

    const points = buckets.map((b, idx) => {
      const val = trendMetric === 'minutes' ? b.minutes : b.distanceKm;
      const x =
        buckets.length === 1
          ? pad.left + innerW / 2
          : pad.left + (idx / (buckets.length - 1)) * innerW;
      const y = pad.top + innerH - (val / maxVal) * innerH;
      const pace =
        b.timedDistKm > 0 ? b.timedDistMin / b.timedDistKm : null;

      return {
        ...b,
        val,
        pace,
        x,
        y,
      };
    });

    const yTicks = [0, 0.5, 1].map((r) => ({
      val:
        trendMetric === 'minutes'
          ? Math.round(maxVal * r)
          : (maxVal * r).toFixed(1),
      y: pad.top + innerH - r * innerH,
    }));

    const xTicks =
      buckets.length === 1
        ? [{ label: formatShortDate(buckets[0].date), x: points[0].x }]
        : [
            { label: formatShortDate(buckets[0].date), x: pad.left },
            {
              label: formatShortDate(buckets[buckets.length - 1].date),
              x: pad.left + innerW,
            },
          ];

    return { width, height, pad, innerW, innerH, points, yTicks, xTicks };
  }, [logs, timeframe, trendMetric, today]);

  const activeBucket = useMemo(() => {
    if (!trendChart.points.length) return null;
    if (selectedBucketKey) {
      return (
        trendChart.points.find((p) => p.key === selectedBucketKey) ||
        trendChart.points[trendChart.points.length - 1]
      );
    }
    return trendChart.points[trendChart.points.length - 1];
  }, [trendChart.points, selectedBucketKey]);

  const trendPolyline = trendChart.points.map((p) => `${p.x},${p.y}`).join(' ');
  const trendArea =
    trendChart.points.length > 1
      ? `${trendChart.points[0].x},${trendChart.pad.top + trendChart.innerH} ${trendPolyline} ${
          trendChart.points[trendChart.points.length - 1].x
        },${trendChart.pad.top + trendChart.innerH}`
      : '';

  return (
    <div className="space-y-4">
      {/* Compact KPI Strip (30 Days) */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen p-3 shadow-[0_10px_28px_rgba(0,0,0,0.4)]">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#9CA3AF]">
            <Clock className="w-3.5 h-3.5 text-[#34D399]" />
            30d Min
          </div>
          <p className="mt-1.5 font-mono text-xl font-extrabold text-white tabular-nums leading-none">
            {kpi.totalMin30}
          </p>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen p-3 shadow-[0_10px_28px_rgba(0,0,0,0.4)]">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#9CA3AF]">
            <Flame className="w-3.5 h-3.5 text-[#F59E0B]" />
            Sessions
          </div>
          <p className="mt-1.5 font-mono text-xl font-extrabold text-white tabular-nums leading-none">
            {kpi.sessions30}
          </p>
        </div>

        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen p-3 shadow-[0_10px_28px_rgba(0,0,0,0.4)]">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#9CA3AF]">
            {kpi.totalDist30 > 0 ? (
              <>
                <Route className="w-3.5 h-3.5 text-[#38BDF8]" />
                30d km
              </>
            ) : (
              <>
                <Footprints className="w-3.5 h-3.5 text-[#38BDF8]" />
                Steps
              </>
            )}
          </div>
          <p className="mt-1.5 font-mono text-xl font-extrabold text-white tabular-nums leading-none">
            {kpi.totalDist30 > 0
              ? kpi.totalDist30
              : kpi.totalSteps30 >= 1000
              ? `${(kpi.totalSteps30 / 1000).toFixed(1)}k`
              : kpi.totalSteps30}
          </p>
        </div>
      </div>

      {/* Weekly Minutes Bar Chart (Mon-Sun SVG) */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen p-4 space-y-3 shadow-[0_14px_36px_rgba(0,0,0,0.45)]">
        {/* Top Emerald Telemetry Rail */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, #34D399 50%, transparent 100%)',
            opacity: 0.78,
          }}
        />

        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-[15px] font-extrabold tracking-tight text-white">
              This Week (Mon–Sun)
            </h3>
            <p className="text-[11px] font-medium text-[#9CA3AF]">
              Daily cardio minutes
            </p>
          </div>
          <span className="rounded-lg border border-[#34D399]/30 bg-[#34D399]/12 px-2.5 py-1 font-mono text-xs font-extrabold text-[#34D399] tabular-nums">
            {weeklyBars.totalWeekMin} min
          </span>
        </div>

        <div className="rounded-xl bg-[#0F1015] border border-[#232632] px-2 pt-3 pb-2">
          <svg viewBox="0 0 340 138" className="w-full h-auto">
            <defs>
              <linearGradient id="cardioBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34D399" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
              <linearGradient id="cardioTodayBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#A7F3D0" />
                <stop offset="100%" stopColor="#34D399" />
              </linearGradient>
            </defs>

            {/* Subtle Baseline */}
            <line
              x1="12"
              y1="108"
              x2="328"
              y2="108"
              stroke="#22252F"
              strokeWidth="1"
            />

            {weeklyBars.days.map((day, idx) => {
              const colW = 340 / 7;
              const barW = 24;
              const x = idx * colW + (colW - barW) / 2;
              const maxBarH = 84;
              const barH =
                day.minutes > 0
                  ? Math.max((day.minutes / weeklyBars.maxMin) * maxBarH, 6)
                  : 4;
              const y = 108 - barH;

              return (
                <g key={day.key}>
                  {/* Value Label */}
                  {day.minutes > 0 && (
                    <text
                      x={x + barW / 2}
                      y={y - 6}
                      textAnchor="middle"
                      fill={day.isToday ? '#A7F3D0' : '#FFFFFF'}
                      fontSize="9.5"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {Math.round(day.minutes)}
                    </text>
                  )}

                  {/* Bar */}
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={barH}
                    rx="6"
                    fill={
                      day.minutes > 0
                        ? day.isToday
                          ? 'url(#cardioTodayBarGrad)'
                          : 'url(#cardioBarGrad)'
                        : '#22252F'
                    }
                  />

                  {/* Weekday Label */}
                  <text
                    x={x + barW / 2}
                    y={125}
                    textAnchor="middle"
                    fill={day.isToday ? '#FCD34D' : '#6B7280'}
                    fontSize="9.5"
                    fontWeight={day.isToday ? '700' : '600'}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {day.label}
                  </text>

                  {/* Today Indicator Dot */}
                  {day.isToday && (
                    <circle
                      cx={x + barW / 2}
                      cy={133}
                      r="2"
                      fill="#F59E0B"
                    />
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* 30-Day Activity Mix */}
      <div className="rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen p-4 space-y-3 shadow-[0_12px_32px_rgba(0,0,0,0.4)]">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[15px] font-extrabold tracking-tight text-white">
            30-Day Activity Mix
          </h3>
          <span className="rounded-md bg-[#0F1015] border border-[#252833] px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-[#9CA3AF]">
            {activityMix.grandTotal} min
          </span>
        </div>

        {activityMix.segments.length === 0 ? (
          <div className="rounded-xl bg-[#0F1015] border border-[#232632] py-6 text-center text-xs text-[#6B7280]">
            No cardio sessions in the last 30 days.
          </div>
        ) : (
          <>
            <div className="h-3.5 w-full rounded-full overflow-hidden flex bg-[#0F1015] border border-[#232632] p-[2px] gap-[2px]">
              {activityMix.segments.map((seg) => (
                <div
                  key={seg.name}
                  style={{
                    width: `${seg.pct}%`,
                    backgroundColor: seg.color,
                  }}
                  className="h-full first:rounded-l-full last:rounded-r-full transition-all"
                  title={`${seg.name}: ${seg.minutes} min`}
                />
              ))}
            </div>

            <div className="flex flex-wrap gap-2 pt-0.5">
              {activityMix.segments.map((seg) => (
                <div
                  key={seg.name}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F1015] border border-[#232632] px-2.5 py-1 text-xs"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="text-white font-semibold">{seg.name}</span>
                  <span className="font-mono text-[11px] font-semibold text-[#9CA3AF] tabular-nums">
                    {Math.round(seg.pct)}% · {seg.minutes}m
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Trend Line (1M | 3M | All) */}
      <div className="rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen p-4 space-y-3 shadow-[0_12px_32px_rgba(0,0,0,0.4)]">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="inline-flex rounded-xl bg-[#0F1015] border border-[#252833] p-1">
            <button
              type="button"
              onClick={() => setTrendMetric('minutes')}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold tracking-tight transition active:scale-95 ${
                trendMetric === 'minutes'
                  ? 'bg-pxs-accent text-white shadow-[0_4px_12px_rgba(var(--pxs-accent-rgb),0.3)]'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              Weekly Min
            </button>
            <button
              type="button"
              onClick={() => setTrendMetric('distance')}
              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold tracking-tight transition active:scale-95 ${
                trendMetric === 'distance'
                  ? 'bg-pxs-accent text-white shadow-[0_4px_12px_rgba(var(--pxs-accent-rgb),0.3)]'
                  : 'text-[#9CA3AF] hover:text-white'
              }`}
            >
              Distance / Pace
            </button>
          </div>

          <div className="inline-flex rounded-xl bg-[#0F1015] border border-[#252833] p-1">
            {['1M', '3M', 'All'].map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1.5 rounded-lg font-mono text-[10px] font-bold transition active:scale-95 ${
                  timeframe === tf
                    ? 'bg-[#232735] text-white border border-[#34394A]'
                    : 'text-[#9CA3AF] hover:text-white border border-transparent'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>

        {activeBucket && (
          <div className="flex items-center justify-between gap-2 bg-[#0F1015] border border-[#232632] rounded-xl px-3.5 py-2.5">
            <span className="font-mono text-[11px] font-semibold text-[#9CA3AF]">
              Week of {formatShortDate(activeBucket.date)}
            </span>
            <div className="font-mono text-xs font-bold text-white tabular-nums">
              {trendMetric === 'minutes' ? (
                <span className="text-[#34D399]">
                  {Math.round(activeBucket.minutes)} min
                </span>
              ) : (
                <span>
                  <span className="text-[#7DD3FC]">
                    {activeBucket.distanceKm.toFixed(2)} km
                  </span>
                  <span className="text-[#9CA3AF] font-medium ml-2">
                    ({formatPace(activeBucket.pace)})
                  </span>
                </span>
              )}
            </div>
          </div>
        )}

        {trendChart.points.length === 0 ? (
          <div className="h-36 rounded-xl bg-[#0F1015] border border-[#232632] flex items-center justify-center text-xs text-[#6B7280]">
            No cardio data in this timeframe.
          </div>
        ) : (
          <div className="w-full overflow-hidden rounded-xl bg-[#0F1015] border border-[#232632] px-2 py-2.5">
            <svg
              viewBox={`0 0 ${trendChart.width} ${trendChart.height}`}
              className="w-full h-auto overflow-visible"
            >
              <defs>
                <linearGradient id="cardioAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34D399" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#34D399" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {trendChart.yTicks.map((tick, idx) => (
                <g key={idx}>
                  <line
                    x1={trendChart.pad.left}
                    y1={tick.y}
                    x2={trendChart.width - trendChart.pad.right}
                    y2={tick.y}
                    stroke="#22252F"
                    strokeWidth="1"
                  />
                  <text
                    x={trendChart.pad.left - 6}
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

              {trendArea && (
                <polygon points={trendArea} fill="url(#cardioAreaGrad)" />
              )}

              {trendChart.points.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#34D399"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={trendPolyline}
                />
              )}

              {trendChart.points.map((pt) => {
                const isSelected = activeBucket?.key === pt.key;
                return (
                  <g
                    key={pt.key}
                    onClick={() => setSelectedBucketKey(pt.key)}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={8}
                        fill="#34D399"
                        fillOpacity="0.18"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 4.5 : 3}
                      fill={isSelected ? '#FFFFFF' : '#34D399'}
                      stroke="#34D399"
                      strokeWidth={isSelected ? 2.5 : 1.5}
                    />
                    <circle cx={pt.x} cy={pt.y} r="12" fill="transparent" />
                  </g>
                );
              })}

              {trendChart.xTicks.map((tick, idx) => (
                <text
                  key={idx}
                  x={tick.x}
                  y={trendChart.height - 5}
                  textAnchor={
                    trendChart.xTicks.length === 1
                      ? 'middle'
                      : idx === 0
                      ? 'start'
                      : 'end'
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
    </div>
  );
}
