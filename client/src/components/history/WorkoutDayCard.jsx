import { useState, useEffect } from "react";
import {
  ChevronDown,
  ChevronRight,
  StickyNote,
  ArrowLeftRight,
  Clock,
  Dumbbell,
} from "lucide-react";
import MuscleBadge from "../MuscleBadge";
import { getMuscleColor } from "../../config/muscleColors";
import { getRirBadgeClasses } from "../../utils/mesocycle";

function formatCardDate(dateStr, todayStr) {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-").map(Number);
  const dateObj = new Date(y, m - 1, d);

  const formatted = dateObj.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  if (dateStr === todayStr) {
    return `Today · ${formatted}`;
  }

  const [ty, tm, td] = todayStr.split("-").map(Number);
  const yesterdayObj = new Date(ty, tm - 1, td - 1);
  const yesterdayStr = `${yesterdayObj.getFullYear()}-${String(
    yesterdayObj.getMonth() + 1,
  ).padStart(2, "0")}-${String(yesterdayObj.getDate()).padStart(2, "0")}`;

  if (dateStr === yesterdayStr) {
    return `Yesterday · ${formatted}`;
  }

  const currentYear = Number(todayStr.split("-")[0]);
  if (y !== currentYear) {
    return `${formatted}, ${y}`;
  }

  return formatted;
}

function formatCompletedTime(completedAt) {
  if (!completedAt) return null;
  const parsed = new Date(completedAt);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatSnapshotPill(snapshot) {
  if (!snapshot) return null;
  const isDeload =
    snapshot.phaseType === "deload" ||
    String(snapshot.label || "")
      .toLowerCase()
      .includes("deload");

  if (isDeload) {
    return snapshot.cycleNumber
      ? `Meso ${snapshot.cycleNumber} · Deload`
      : "Deload";
  }

  const rirText =
    snapshot.label ||
    (snapshot.targetRir !== undefined && snapshot.targetRir !== null
      ? `${snapshot.targetRir} RIR`
      : null);

  if (!rirText) return null;
  return snapshot.cycleNumber
    ? `Meso ${snapshot.cycleNumber} · ${rirText}`
    : rirText;
}

export default function WorkoutDayCard({
  workout,
  todayStr,
  defaultExpanded = false,
  onSelectExercise,
}) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  useEffect(() => {
    setIsExpanded(defaultExpanded);
  }, [defaultExpanded, workout._id]);

  const exercises = Array.isArray(workout.exercises) ? workout.exercises : [];
  const totalExercises = exercises.length;
  const totalSets = exercises.reduce(
    (sum, ex) => sum + (Array.isArray(ex.sets) ? ex.sets.length : 0),
    0,
  );

  // Unique muscle group color pips for quick Level 1 scan
  const uniqueMuscles = Array.from(
    new Set(exercises.map((ex) => ex.muscleGroup).filter(Boolean)),
  ).slice(0, 5);

  const completedTime = formatCompletedTime(workout.completedAt);
  const snapshot = workout?.mesocycleSnapshot || null;
  const snapshotText = formatSnapshotPill(snapshot);

  return (
    <article
      className={`overflow-hidden rounded-2xl border bg-gradient-to-b from-[#1A1C22] to-[#121318] pxs-sheen shadow-[0_12px_32px_rgba(0,0,0,0.4)] transition-colors ${
        isExpanded ? "border-[#383D4F]" : "border-[#262934]"
      }`}
    >
      {/* Level 1 — Split Day Card Header */}
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-white/[0.025] active:bg-white/[0.04]"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-semibold tracking-tight tabular-nums text-[#9CA3AF]">
              {formatCardDate(workout.date, todayStr)}
            </span>
            {completedTime && (
              <span className="inline-flex items-center gap-1 font-mono text-[10px] tabular-nums text-[#6B7280]">
                <Clock className="h-3 w-3" />
                {completedTime}
              </span>
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h3 className="truncate text-base font-extrabold tracking-tight text-white">
              {workout.splitDayLabel || "Workout Session"}
            </h3>
                   {snapshot && snapshotText && (
              <span
                className={`shrink-0 inline-flex items-center rounded-full border px-1.5 py-[1px] font-mono text-[9px] font-semibold leading-tight tabular-nums ${getRirBadgeClasses(
                  snapshot
                )}`}
              >
                {snapshotText}
              </span>
            )}

          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-xs font-medium text-[#9CA3AF]">
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Dumbbell className="h-3.5 w-3.5 text-[#6B7280]" />
              <span>
                {totalExercises}{" "}
                {totalExercises === 1 ? "exercise" : "exercises"}
              </span>
              <span className="text-[#4B5563]">·</span>
              <span>
                {totalSets} {totalSets === 1 ? "set" : "sets"}
              </span>
            </span>

            {uniqueMuscles.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#0F1015] border border-[#232632] px-2 py-1">
                {uniqueMuscles.map((muscle) => (
                  <span
                    key={muscle}
                    title={muscle}
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: getMuscleColor(muscle) }}
                  />
                ))}
              </span>
            )}
          </div>
        </div>

        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all duration-200 ${
            isExpanded
              ? "rotate-180 bg-[#232735] border-[#3B4054] text-white"
              : "bg-[#1E2028] border-[#2C303D] text-[#9CA3AF]"
          }`}
        >
          <ChevronDown className="h-4 w-4" />
        </div>
      </button>

      {/* Level 2 — Exercise List */}
      {isExpanded && (
        <div className="border-t border-[#22252F] bg-[#0F1015]">
          {exercises.length === 0 ? (
            <div className="px-4 py-5 text-center text-xs text-[#6B7280]">
              No exercises recorded in this session.
            </div>
          ) : (
            <ul className="divide-y divide-[#1E212B]">
              {exercises.map((exercise, index) => {
                const setCount = Array.isArray(exercise.sets)
                  ? exercise.sets.length
                  : 0;
                const hasNote = Boolean(exercise.note && exercise.note.trim());
                const wasSwapped = Boolean(exercise.wasSwapped);

                return (
                  <li key={`${exercise.exerciseId || exercise.name}-${index}`}>
                    <button
                      type="button"
                      onClick={() => onSelectExercise(workout, index)}
                      className="flex min-h-[54px] w-full items-center justify-between gap-2.5 px-4 py-3 text-left transition-colors hover:bg-[#171922] active:bg-[#1D202B]"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        <span className="w-5 shrink-0 text-center font-mono text-[10px] font-bold tabular-nums text-[#525866]">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <div className="min-w-0 flex-1">
                          <MuscleBadge
                            muscleGroup={exercise.muscleGroup}
                            exerciseName={exercise.name}
                          />
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {wasSwapped && (
                          <span
                            title={`Swapped from ${
                              exercise.swappedFromName || "original exercise"
                            }`}
                            className="inline-flex items-center gap-1 rounded-md border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#FCD34D]"
                          >
                            <ArrowLeftRight className="h-3 w-3" />
                            Swap
                          </span>
                        )}

                        {hasNote && (
                          <span
                            title="Has exercise note"
                            className="inline-flex items-center gap-1 rounded-md border border-[#38BDF8]/30 bg-[#38BDF8]/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#7DD3FC]"
                          >
                            <StickyNote className="h-3 w-3" />
                            Note
                          </span>
                        )}

                        <span className="rounded-md bg-[#181B23] border border-[#262934] px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-[#D1D5DB]">
                          {setCount} {setCount === 1 ? "SET" : "SETS"}
                        </span>

                        <ChevronRight className="h-4 w-4 text-[#6B7280]" />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </article>
  );
}
