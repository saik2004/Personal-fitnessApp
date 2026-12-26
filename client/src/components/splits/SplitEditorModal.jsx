import { useState, useEffect } from "react";
import {
  X,
  GripVertical,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ChevronUp,
  Trash2,
  Loader2,
  Layers,
  Plus,
  RotateCcw,
} from "lucide-react";
import api from "../../api/axios";
import MuscleBadge from "../MuscleBadge";
import SmartExerciseInput from "./SmartExerciseInput";
import {
  createDefaultMesocycle,
  generateMesocycleWeeks,
  getRirBadgeClasses,
  getMondayYYYYMMDD,
} from "../../utils/mesocycle";

const DAYS_OF_WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const DAY_BADGE_STYLES = {
  Mon: "bg-[#38BDF8]/12 border-[#38BDF8]/30 text-[#7DD3FC]",
  Tue: "bg-[#818CF8]/12 border-[#818CF8]/30 text-[#A5B4FC]",
  Wed: "bg-[#2DD4BF]/12 border-[#2DD4BF]/30 text-[#5EEAD4]",
  Thu: "bg-[#F59E0B]/12 border-[#F59E0B]/30 text-[#FCD34D]",
  Fri: "bg-[#FB7185]/12 border-[#FB7185]/30 text-[#FDA4AF]",
  Sat: "bg-[#C084FC]/12 border-[#C084FC]/30 text-[#D8B4FE]",
  Sun: "bg-[#94A3B8]/12 border-[#94A3B8]/30 text-[#CBD5E1]",
};

function buildDefaultDays() {
  return DAYS_OF_WEEK.map((day) => ({
    dayOfWeek: day,
    label: day === "Sun" ? "Rest Day" : "",
    isRest: day === "Sun",
    exercises: [],
  }));
}

function normalizeDays(existingDays) {
  const byDay = new Map();
  (existingDays || []).forEach((d) => {
    byDay.set(d.dayOfWeek, d);
  });

  return DAYS_OF_WEEK.map((day) => {
    const found = byDay.get(day);
    if (found) {
      return {
        dayOfWeek: day,
        label: found.label || (found.isRest ? "Rest Day" : ""),
        isRest: Boolean(found.isRest),
        exercises: Array.isArray(found.exercises)
          ? found.exercises.map((ex) => ({
              exerciseId: ex.exerciseId || null,
              name: ex.name || "",
              muscleGroup: ex.muscleGroup || "Chest",
              notes: ex.notes || "",
            }))
          : [],
      };
    }
    return {
      dayOfWeek: day,
      label: day === "Sun" ? "Rest Day" : "",
      isRest: day === "Sun",
      exercises: [],
    };
  });
}

function hydrateMesocycle(existingMeso) {
  if (!existingMeso) return createDefaultMesocycle();
  const startRir = existingMeso?.startRir ?? 3;
  const includeDeload = existingMeso?.includeDeload ?? true;
  const weeks =
    Array.isArray(existingMeso?.weeks) && existingMeso.weeks.length > 0
      ? existingMeso.weeks.map((w, idx) => ({
          weekNumber: Number(w?.weekNumber) || idx + 1,
          type: w?.type === "deload" ? "deload" : "accumulation",
          targetRir:
            w?.type === "deload"
              ? null
              : w?.targetRir !== undefined && w?.targetRir !== null
                ? Number(w.targetRir)
                : 0,
          label:
            w?.label ||
            (w?.type === "deload" ? "Deload" : `${w?.targetRir ?? 0} RIR`),
        }))
      : generateMesocycleWeeks(startRir, includeDeload);

  return {
    enabled: Boolean(existingMeso?.enabled),
    cycleNumber: Number(existingMeso?.cycleNumber) || 1,
    name: existingMeso?.name || `Mesocycle ${existingMeso?.cycleNumber || 1}`,
    startRir,
    includeDeload,
    currentWeekIndex: Math.min(
      Number(existingMeso?.currentWeekIndex) || 0,
      Math.max(0, weeks.length - 1),
    ),
    weekStartedAt: existingMeso?.weekStartedAt || getMondayYYYYMMDD(new Date()),
    weeks,
  };
}

export default function SplitEditorModal({
  isOpen,
  onClose,
  split,
  libraryExercises,
  onSaved,
}) {
  const isEditing = Boolean(split?._id);

  const [name, setName] = useState("");
  const [days, setDays] = useState(buildDefaultDays);
  const [mesocycle, setMesocycle] = useState(createDefaultMesocycle);
  const [mesoExpanded, setMesoExpanded] = useState(false);
  const [expandedDay, setExpandedDay] = useState("Mon");
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    if (split) {
      setName(split.name || "");
      setDays(normalizeDays(split.days));
      const nextMeso = hydrateMesocycle(split?.mesocycle);
      setMesocycle(nextMeso);
      setMesoExpanded(Boolean(nextMeso.enabled));
    } else {
      setName("");
      setDays(buildDefaultDays());
      setMesocycle(createDefaultMesocycle());
      setMesoExpanded(false);
    }
    setExpandedDay("Mon");
    setDraggedIndex(null);
    setDragOverIndex(null);
    setError("");
  }, [isOpen, split]);

  if (!isOpen) return null;

  // Mesocycle handlers
  const handleToggleMeso = (nextEnabled) => {
    setMesocycle((prev) => ({
      ...prev,
      enabled: nextEnabled,
      weekStartedAt: prev.weekStartedAt || getMondayYYYYMMDD(new Date()),
      weeks:
        prev.weeks?.length > 0
          ? prev.weeks
          : generateMesocycleWeeks(prev.startRir, prev.includeDeload),
    }));
    if (nextEnabled) setMesoExpanded(true);
  };

  const handleRegenerateWeeks = (nextStartRir, nextIncludeDeload) => {
    const generated = generateMesocycleWeeks(nextStartRir, nextIncludeDeload);
    setMesocycle((prev) => ({
      ...prev,
      startRir: nextStartRir,
      includeDeload: nextIncludeDeload,
      weeks: generated,
      currentWeekIndex: Math.min(
        prev.currentWeekIndex || 0,
        Math.max(0, generated.length - 1),
      ),
    }));
  };

  const handleWeekChange = (index, field, value) => {
    setMesocycle((prev) => {
      const nextWeeks = (prev.weeks || []).map((week, idx) => {
        if (idx !== index) return week;
        const updated = { ...week, [field]: value };
        if (field === "type") {
          if (value === "deload") {
            updated.targetRir = null;
            updated.label = "Deload";
          } else {
            const fallbackRir = updated.targetRir ?? 2;
            updated.targetRir = fallbackRir;
            updated.label = `${fallbackRir} RIR`;
          }
        } else if (field === "targetRir") {
          const parsed =
            value === "" ? null : Math.max(0, Math.min(10, Number(value)));
          updated.targetRir = parsed;
          if (updated.type === "accumulation" && parsed !== null) {
            updated.label = `${parsed} RIR`;
          }
        }
        return updated;
      });
      return { ...prev, weeks: nextWeeks };
    });
  };

  const handleAddWeek = () => {
    setMesocycle((prev) => {
      const nextNum = (prev.weeks?.length || 0) + 1;
      return {
        ...prev,
        weeks: [
          ...(prev.weeks || []),
          {
            weekNumber: nextNum,
            type: "accumulation",
            targetRir: 1,
            label: "1 RIR",
          },
        ],
      };
    });
  };

  const handleRemoveWeek = (index) => {
    setMesocycle((prev) => {
      if ((prev.weeks?.length || 0) <= 1) return prev;
      const filtered = prev.weeks
        .filter((_, idx) => idx !== index)
        .map((w, idx) => ({ ...w, weekNumber: idx + 1 }));
      return {
        ...prev,
        weeks: filtered,
        currentWeekIndex: Math.min(
          prev.currentWeekIndex || 0,
          Math.max(0, filtered.length - 1),
        ),
      };
    });
  };

  // Reorders day payloads while keeping fixed Mon–Sun dayOfWeek slots
  const reorderDaySchedules = (fromIdx, toIdx) => {
    if (
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= days.length ||
      toIdx >= days.length
    ) {
      return;
    }

    setDays((prev) => {
      const payloads = prev.map(({ label, isRest, exercises }) => ({
        label,
        isRest,
        exercises,
      }));
      const [moved] = payloads.splice(fromIdx, 1);
      payloads.splice(toIdx, 0, moved);

      return DAYS_OF_WEEK.map((dayOfWeek, idx) => ({
        dayOfWeek,
        ...payloads[idx],
      }));
    });
  };

  const handleToggleRest = (dayIndex) => {
    setDays((prev) =>
      prev.map((d, idx) => {
        if (idx !== dayIndex) return d;
        const nextRest = !d.isRest;
        return {
          ...d,
          isRest: nextRest,
          label: nextRest
            ? d.label || "Rest Day"
            : d.label === "Rest Day"
              ? ""
              : d.label,
        };
      }),
    );
  };

  const handleLabelChange = (dayIndex, value) => {
    setDays((prev) =>
      prev.map((d, idx) => (idx === dayIndex ? { ...d, label: value } : d)),
    );
  };

  const handleAddExercise = (dayIndex, exerciseItem) => {
    setDays((prev) =>
      prev.map((d, idx) =>
        idx === dayIndex
          ? {
              ...d,
              isRest: false,
              exercises: [...d.exercises, exerciseItem],
            }
          : d,
      ),
    );
  };

  const handleRemoveExercise = (dayIndex, exIndex) => {
    setDays((prev) =>
      prev.map((d, idx) =>
        idx === dayIndex
          ? {
              ...d,
              exercises: d.exercises.filter((_, i) => i !== exIndex),
            }
          : d,
      ),
    );
  };

  const handleMoveExercise = (dayIndex, exIndex, direction) => {
    const targetIdx = exIndex + direction;
    setDays((prev) =>
      prev.map((d, idx) => {
        if (idx !== dayIndex) return d;
        if (targetIdx < 0 || targetIdx >= d.exercises.length) return d;
        const nextExercises = [...d.exercises];
        const [moved] = nextExercises.splice(exIndex, 1);
        nextExercises.splice(targetIdx, 0, moved);
        return { ...d, exercises: nextExercises };
      }),
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Split name is required.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    const payload = {
      name: trimmedName,
      isActive: split?.isActive ?? false,
      days: days.map((d) => ({
        dayOfWeek: d.dayOfWeek,
        label: d.label.trim() || (d.isRest ? "Rest Day" : d.dayOfWeek),
        isRest: d.isRest,
        exercises: d.isRest ? [] : d.exercises,
      })),
      mesocycle: {
        ...mesocycle,
        cycleNumber: Math.max(1, Number(mesocycle.cycleNumber) || 1),
        name:
          mesocycle.name?.trim() ||
          `Mesocycle ${Math.max(1, Number(mesocycle.cycleNumber) || 1)}`,
        weeks: (mesocycle.weeks || []).map((w, idx) => ({
          weekNumber: idx + 1,
          type: w.type === "deload" ? "deload" : "accumulation",
          targetRir: w.type === "deload" ? null : Number(w.targetRir ?? 0),
          label:
            w.label?.trim() ||
            (w.type === "deload" ? "Deload" : `${w.targetRir ?? 0} RIR`),
        })),
      },
    };

    try {
      const res = isEditing
        ? await api.put(`/splits/${split._id}`, payload)
        : await api.post("/splits", payload);

      const savedSplit = res.data?.data ?? res.data;
      onSaved(savedSplit, isEditing);
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to save split. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#060608]/80 backdrop-blur-md p-0 sm:p-4"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className="relative w-full max-w-lg bg-[#0F1014] border border-[#252833] pxs-sheen rounded-t-3xl sm:rounded-2xl max-h-[92vh] flex flex-col overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.85)] pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-[#14161D] border-b border-[#22252F] shrink-0">
          <h2 className="text-base font-bold tracking-tight text-white">
            {isEditing ? "Edit Split Template" : "Create Split Template"}
          </h2>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1C1F28] hover:bg-[#242834] border border-[#2A2E3B] text-[#9CA3AF] hover:text-white active:scale-[0.96] transition disabled:opacity-50"
            aria-label="Close split editor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form
          id="split-editor-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto no-scrollbar p-4 space-y-5"
        >
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-[#EF4444] text-xs">
              {error}
            </div>
          )}

          {/* Split Name */}
          <div>
            <label
              htmlFor="split-name"
              className="block text-[13px] font-bold tracking-tight text-white mb-2"
            >
              Split Name
            </label>
            <input
              id="split-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., 4-Day Upper / Lower"
              className="min-h-[44px] w-full px-3.5 py-2.5 rounded-xl bg-[#161820] border border-[#282C38] text-sm font-medium text-white placeholder-[#6B7280] focus:outline-none focus:border-pxs-accent transition"
            />
          </div>

          {/* Collapsible Mesocycle & Weekly RIR Section */}
          <div
            className={`rounded-2xl bg-[#161820] border transition-colors overflow-hidden ${
              mesocycle.enabled
                ? "border-[#F59E0B]/40 shadow-[0_0_0_1px_rgba(245,158,11,0.08)]"
                : "border-[#34394A]"
            }`}
          >
            <div className="flex items-center justify-between gap-2 px-3.5 py-3">
              <button
                type="button"
                onClick={() => setMesoExpanded((prev) => !prev)}
                className="flex-1 min-w-0 flex items-center gap-3 text-left"
              >
                <span
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                    mesocycle.enabled
                      ? "bg-[#F59E0B]/12 border-[#F59E0B]/30 text-[#F59E0B]"
                      : "bg-[#1E212B] border-[#2C303D] text-[#9CA3AF]"
                  }`}
                >
                  <Layers className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[15px] font-bold tracking-tight text-white truncate">
                    Mesocycle &amp; Weekly RIR
                  </p>

                  <p className="text-xs text-[#9CA3AF] truncate tabular-nums">
                    {mesocycle.enabled
                      ? `Meso ${mesocycle.cycleNumber} · ${mesocycle.weeks?.length || 0} weeks`
                      : "Optional RIR progression & deload rules"}
                  </p>
                </div>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  role="switch"
                  aria-checked={mesocycle.enabled}
                  onClick={() => handleToggleMeso(!mesocycle.enabled)}
                  className={`relative inline-flex h-6 w-10 items-center rounded-full border transition-colors ${
                    mesocycle.enabled
                      ? "bg-pxs-accent border-pxs-accent/60"
                      : "bg-[#0C0D12] border-[#2C303D]"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      mesocycle.enabled ? "translate-x-5" : "translate-x-1"
                    }`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setMesoExpanded((prev) => !prev)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9CA3AF] hover:bg-[#1E212B] hover:text-white transition"
                  aria-label="Toggle mesocycle settings"
                >
                  {mesoExpanded ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {mesoExpanded && (
              <div className="px-3.5 pb-3.5 pt-3 border-t border-[#22252F] bg-[#101218] space-y-3.5">
                {/* Meso #, Starting RIR, Include Deload */}
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-medium text-[#9CA3AF] mb-1">
                      Meso #
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={mesocycle.cycleNumber}
                      onChange={(e) => {
                        const num = Math.max(1, Number(e.target.value) || 1);
                        setMesocycle((prev) => ({
                          ...prev,
                          cycleNumber: num,
                          name: /^Mesocycle\s+\d+$/i.test(prev.name || "")
                            ? `Mesocycle ${num}`
                            : prev.name,
                        }));
                      }}
                      className="min-h-[40px] w-full px-2.5 py-2 rounded-xl bg-[#181B23] border border-[#282C38] font-mono text-xs font-semibold tabular-nums text-white focus:outline-none focus:border-pxs-accent transition"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#9CA3AF] mb-1">
                      Start RIR
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={mesocycle.startRir}
                      onChange={(e) => {
                        const nextStart = Math.max(
                          0,
                          Math.min(10, Number(e.target.value) || 0),
                        );
                        handleRegenerateWeeks(
                          nextStart,
                          mesocycle.includeDeload,
                        );
                      }}
                      className="min-h-[40px] w-full px-2.5 py-2 rounded-xl bg-[#181B23] border border-[#282C38] font-mono text-xs font-semibold tabular-nums text-white focus:outline-none focus:border-pxs-accent transition"
                    />
                  </div>

                  <div className="flex flex-col justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        handleRegenerateWeeks(
                          mesocycle.startRir,
                          !mesocycle.includeDeload,
                        )
                      }
                      className={`min-h-[40px] w-full px-2 rounded-xl text-xs font-semibold border active:scale-[0.97] transition ${
                        mesocycle.includeDeload
                          ? "bg-[#34D399]/12 border-[#34D399]/35 text-[#34D399]"
                          : "bg-[#181B23] border-[#282C38] text-[#9CA3AF] hover:text-white"
                      }`}
                    >
                      Deload: {mesocycle.includeDeload ? "ON" : "OFF"}
                    </button>
                  </div>
                </div>

                {/* Week Chain Preview */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#D1D5DB]">
                      Week Chain
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          handleRegenerateWeeks(
                            mesocycle.startRir,
                            mesocycle.includeDeload,
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#181B23] border border-[#282C38] text-[11px] font-medium text-[#9CA3AF] hover:text-white active:scale-[0.96] transition"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Reset</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleAddWeek}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1E212B] border border-[#303545] text-[11px] font-semibold text-white hover:bg-[#262A36] active:scale-[0.96] transition"
                      >
                        <Plus className="w-3 h-3" />
                        <span>Week</span>
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    {(mesocycle.weeks || []).map((week, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#161820] border border-[#242834]"
                      >
                        <span className="font-mono text-[11px] font-semibold tabular-nums text-[#9CA3AF] w-9 shrink-0">
                          Wk {idx + 1}
                        </span>

                        <select
                          value={week.type}
                          onChange={(e) =>
                            handleWeekChange(idx, "type", e.target.value)
                          }
                          className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[#1E212B] border border-[#2C303D] text-xs text-white focus:outline-none focus:border-pxs-accent transition"
                        >
                          <option value="accumulation">Accumulation</option>
                          <option value="deload">Deload</option>
                        </select>

                        {week.type === "accumulation" ? (
                          <input
                            type="number"
                            min={0}
                            max={10}
                            value={week.targetRir ?? 0}
                            onChange={(e) =>
                              handleWeekChange(idx, "targetRir", e.target.value)
                            }
                            className="w-12 px-2 py-1 rounded-lg bg-[#1E212B] border border-[#2C303D] font-mono text-xs font-semibold text-center tabular-nums text-white focus:outline-none focus:border-pxs-accent transition"
                            aria-label={`Week ${idx + 1} RIR`}
                          />
                        ) : (
                          <span className="w-12 text-center font-mono text-xs text-[#6B7280]">
                            —
                          </span>
                        )}

                        <span
                          className={`px-2 py-0.5 rounded-full border font-mono text-[10px] font-semibold tabular-nums shrink-0 ${getRirBadgeClasses(
                            week,
                          )}`}
                        >
                          {week.label}
                        </span>

                        <button
                          type="button"
                          disabled={(mesocycle.weeks?.length || 0) <= 1}
                          onClick={() => handleRemoveWeek(idx)}
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#EF4444]/12 hover:text-[#EF4444] disabled:opacity-25 shrink-0 transition"
                          aria-label={`Remove week ${idx + 1}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <hr className="border-0 border-t border-[#262A36] my-1" />

          {/* Schedule Header */}
          <div className="flex items-center justify-between pt-1">
            <span className="text-[13px] font-bold tracking-tight text-white">
              Weekly Schedule
            </span>
            <span className="text-[11px] font-medium text-[#9CA3AF]">
              Drag or use arrows to swap days
            </span>
          </div>

          {/* Mon–Sun Day Cards */}
          <div className="space-y-2">
            {days.map((day, idx) => {
              const isExpanded = expandedDay === day.dayOfWeek;
              const isDragTarget =
                dragOverIndex === idx &&
                draggedIndex !== null &&
                draggedIndex !== idx;

              return (
                <div
                  key={day.dayOfWeek}
                  draggable
                  onDragStart={() => setDraggedIndex(idx)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverIndex(idx);
                  }}
                  onDragLeave={() => {
                    if (dragOverIndex === idx) setDragOverIndex(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (draggedIndex !== null) {
                      reorderDaySchedules(draggedIndex, idx);
                    }
                    setDraggedIndex(null);
                    setDragOverIndex(null);
                  }}
                  onDragEnd={() => {
                    setDraggedIndex(null);
                    setDragOverIndex(null);
                  }}
                  className={`rounded-2xl border transition-colors ${
                    isDragTarget
                      ? "border-pxs-accent/70 bg-pxs-accent/10"
                      : isExpanded
                        ? "bg-[#181B23] border-[#383D4F]"
                        : day.isRest
                          ? "bg-[#111318] border-[#1E212B]"
                          : "bg-[#161820] border-[#252935]"
                  }`}
                >
                  {/* Day Header Row */}
                  <div className="flex items-center gap-2 px-3 py-3">
                    <span
                      className="text-[#525866] cursor-grab active:cursor-grabbing shrink-0"
                      title="Drag to reorder day"
                    >
                      <GripVertical className="w-4 h-4" />
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedDay(isExpanded ? null : day.dayOfWeek)
                      }
                      className="flex-1 min-w-0 flex items-center gap-3 text-left"
                    >
                      <span
                        className={`w-11 text-center py-1 rounded-lg border font-mono text-[11px] font-bold uppercase shrink-0 ${
                          day.isRest
                            ? "bg-[#0C0D12] border-[#20232D] text-[#6B7280]"
                            : DAY_BADGE_STYLES[day.dayOfWeek] ||
                              "bg-[#222633] border-[#34394B] text-white"
                        }`}
                      >
                        {day.dayOfWeek}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-[15px] font-bold tracking-tight truncate ${
                            day.isRest ? "text-[#9CA3AF]" : "text-white"
                          }`}
                        >
                          {day.isRest
                            ? "Rest Day"
                            : day.label || "Untitled Workout"}
                        </p>
                        <p className="text-xs font-medium text-[#9CA3AF] tabular-nums">
                          {day.isRest
                            ? "Recovery"
                            : `${day.exercises.length} ${
                                day.exercises.length === 1
                                  ? "exercise"
                                  : "exercises"
                              }`}
                        </p>
                      </div>
                    </button>

                    {/* Mobile-friendly quick day reorder arrows */}
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => reorderDaySchedules(idx, idx - 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6B7280] hover:text-white hover:bg-[#232632] disabled:opacity-20 transition"
                        aria-label={`Move ${day.dayOfWeek} up`}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === days.length - 1}
                        onClick={() => reorderDaySchedules(idx, idx + 1)}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#6B7280] hover:text-white hover:bg-[#232632] disabled:opacity-20 transition"
                        aria-label={`Move ${day.dayOfWeek} down`}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedDay(isExpanded ? null : day.dayOfWeek)
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9CA3AF] hover:text-white hover:bg-[#232632] transition"
                        aria-label={`Toggle ${day.dayOfWeek}`}
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Day Details */}
                  {isExpanded && (
                    <div className="px-3.5 pb-3.5 pt-3 border-t border-[#252935] bg-[#101218] space-y-3 rounded-b-2xl">
                      {/* Rest Day Toggle + Custom Label */}
                      <div className="flex items-center justify-between gap-2.5">
                        <input
                          type="text"
                          value={day.label}
                          disabled={day.isRest}
                          onChange={(e) =>
                            handleLabelChange(idx, e.target.value)
                          }
                          placeholder="Day label (e.g., Upper A)"
                          className="min-h-[40px] flex-1 px-3 py-2 rounded-xl bg-[#181B23] border border-[#282C38] text-xs font-medium text-white placeholder-[#6B7280] focus:outline-none focus:border-pxs-accent disabled:opacity-45 transition"
                        />

                        <button
                          type="button"
                          onClick={() => handleToggleRest(idx)}
                          className={`min-h-[40px] px-3 rounded-xl text-xs font-semibold border active:scale-[0.97] transition shrink-0 ${
                            day.isRest
                              ? "bg-[#252936] border-[#43495E] text-white"
                              : "bg-[#181B23] border-[#282C38] text-[#9CA3AF] hover:text-white"
                          }`}
                        >
                          {day.isRest ? "Rest: ON" : "Rest Day"}
                        </button>
                      </div>

                      {!day.isRest && (
                        <>
                          {/* Exercise List */}
                          {day.exercises.length > 0 ? (
                            <div className="divide-y divide-[#22252F] rounded-xl bg-[#161820] border border-[#252935] px-3">
                              {day.exercises.map((ex, exIdx) => (
                                <div
                                  key={`${ex.name}-${exIdx}`}
                                  className="py-2.5 flex items-center justify-between gap-2.5"
                                >
                                  <span className="w-5 shrink-0 font-mono text-[11px] font-bold tabular-nums text-[#6B7280] text-center">
                                    {String(exIdx + 1).padStart(2, "0")}
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <MuscleBadge
                                      muscleGroup={ex.muscleGroup}
                                      exerciseName={ex.name}
                                    />

                                    {ex.notes && (
                                      <p className="text-[11px] text-[#9CA3AF] mt-1">
                                        {ex.notes}
                                      </p>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-0.5 shrink-0">
                                    <button
                                      type="button"
                                      disabled={exIdx === 0}
                                      onClick={() =>
                                        handleMoveExercise(idx, exIdx, -1)
                                      }
                                      className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#232632] hover:text-white disabled:opacity-20 transition"
                                      aria-label="Move exercise up"
                                    >
                                      <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={
                                        exIdx === day.exercises.length - 1
                                      }
                                      onClick={() =>
                                        handleMoveExercise(idx, exIdx, 1)
                                      }
                                      className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#232632] hover:text-white disabled:opacity-20 transition"
                                      aria-label="Move exercise down"
                                    >
                                      <ArrowDown className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleRemoveExercise(idx, exIdx)
                                      }
                                      className="flex h-7 w-7 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#EF4444]/12 hover:text-[#EF4444] transition"
                                      aria-label="Remove exercise"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-[#6B7280] text-center py-2">
                              No exercises added for {day.dayOfWeek} yet.
                            </p>
                          )}

                          {/* Smart Exercise Input */}
                          <SmartExerciseInput
                            libraryExercises={libraryExercises}
                            onAdd={(item) => handleAddExercise(idx, item)}
                          />
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </form>

        {/* Footer Actions */}
        <div className="flex items-center gap-2.5 px-5 py-4 bg-[#14161D] border-t border-[#22252F] shrink-0">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="flex-1 min-h-[48px] rounded-xl bg-[#1A1D26] hover:bg-[#222633] border border-[#2A2E3B] text-sm font-medium text-[#D1D5DB] hover:text-white active:scale-[0.98] transition disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="split-editor-form"
            disabled={isSubmitting}
            className="flex-1 min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-pxs-accent hover:brightness-110 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <span>{isEditing ? "Save Split" : "Create Split"}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
