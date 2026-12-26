const Split = require('../models/Split');
const {
  getMondayYYYYMMDD,
  buildWeekChain,
  normalizeMesocycle,
} = require('../utils/mesocycleHelpers');

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const normalizeDays = (inputDays = []) => {
  const byDay = new Map();
  if (Array.isArray(inputDays)) {
    inputDays.forEach((dayItem) => {
      if (dayItem && DAYS_OF_WEEK.includes(dayItem.dayOfWeek)) {
        byDay.set(dayItem.dayOfWeek, dayItem);
      }
    });
  }

  return DAYS_OF_WEEK.map((day) => {
    const existing = byDay.get(day);
    if (existing) {
      return {
        dayOfWeek: day,
        label: existing.label !== undefined ? existing.label : existing.isRest ? 'Rest' : '',
        isRest: Boolean(existing.isRest),
        exercises: Array.isArray(existing.exercises) ? existing.exercises : [],
      };
    }
    return {
      dayOfWeek: day,
      label: day === 'Sun' ? 'Rest' : '',
      isRest: day === 'Sun',
      exercises: [],
    };
  });
};

const getSplits = async (req, res, next) => {
  try {
    const splits = await Split.find().sort({ isActive: -1, createdAt: -1 });
    res.json({ success: true, data: splits });
  } catch (error) {
    next(error);
  }
};

const getActiveSplit = async (req, res, next) => {
  try {
    const split = await Split.findOne({ isActive: true });
    res.json({ success: true, data: split || null });
  } catch (error) {
    next(error);
  }
};

const getSplitById = async (req, res, next) => {
  try {
    const split = await Split.findById(req.params.id);
    if (!split) {
      const error = new Error('Split not found');
      error.statusCode = 404;
      return next(error);
    }
    res.json({ success: true, data: split });
  } catch (error) {
    next(error);
  }
};

const createSplit = async (req, res, next) => {
  try {
    const { name, isActive, days, mesocycle } = req.body;
    const existingCount = await Split.countDocuments();
    const shouldActivate = existingCount === 0 ? true : Boolean(isActive);

    if (shouldActivate) {
      await Split.updateMany({}, { $set: { isActive: false } });
    }

    const split = await Split.create({
      userId: null,
      name,
      isActive: shouldActivate,
      days: normalizeDays(days),
      mesocycle: normalizeMesocycle(mesocycle, null),
    });

    res.status(201).json({ success: true, data: split });
  } catch (error) {
    next(error);
  }
};

const updateSplit = async (req, res, next) => {
  try {
    const split = await Split.findById(req.params.id);
    if (!split) {
      const error = new Error('Split not found');
      error.statusCode = 404;
      return next(error);
    }

    const { name, isActive, days, mesocycle } = req.body;

    if (name !== undefined) split.name = name;
    if (days !== undefined) split.days = normalizeDays(days);

    if (mesocycle !== undefined) {
      const existingMeso = split.mesocycle ? split.mesocycle.toObject() : null;
      split.mesocycle = normalizeMesocycle(mesocycle, existingMeso);
    }

    if (isActive === true && !split.isActive) {
      await Split.updateMany({ _id: { $ne: split._id } }, { $set: { isActive: false } });
      split.isActive = true;
    } else if (isActive === false) {
      split.isActive = false;
    }

    await split.save();
    res.json({ success: true, data: split });
  } catch (error) {
    next(error);
  }
};

const setActiveSplit = async (req, res, next) => {
  try {
    const split = await Split.findById(req.params.id);
    if (!split) {
      const error = new Error('Split not found');
      error.statusCode = 404;
      return next(error);
    }

    await Split.updateMany({}, { $set: { isActive: false } });
    split.isActive = true;
    await split.save();

    res.json({ success: true, data: split });
  } catch (error) {
    next(error);
  }
};

const reorderSplitDays = async (req, res, next) => {
  try {
    const split = await Split.findById(req.params.id);
    if (!split) {
      const error = new Error('Split not found');
      error.statusCode = 404;
      return next(error);
    }

    const { days, fromIndex, toIndex } = req.body;

    if (Array.isArray(days) && days.length === 7) {
      // Keeps fixed Mon-Sun slots while applying the new ordered day payloads
      split.days = DAYS_OF_WEEK.map((dayName, idx) => ({
        dayOfWeek: dayName,
        label: days[idx].label !== undefined ? days[idx].label : days[idx].isRest ? 'Rest' : '',
        isRest: Boolean(days[idx].isRest),
        exercises: Array.isArray(days[idx].exercises) ? days[idx].exercises : [],
      }));
    } else if (
      Number.isInteger(fromIndex) &&
      Number.isInteger(toIndex) &&
      fromIndex >= 0 &&
      fromIndex < 7 &&
      toIndex >= 0 &&
      toIndex < 7
    ) {
      const currentDays = split.days.map((d) => ({
        label: d.label,
        isRest: d.isRest,
        exercises: d.exercises,
      }));
      const [moved] = currentDays.splice(fromIndex, 1);
      currentDays.splice(toIndex, 0, moved);

      split.days = DAYS_OF_WEEK.map((dayName, idx) => ({
        dayOfWeek: dayName,
        label: currentDays[idx].label,
        isRest: currentDays[idx].isRest,
        exercises: currentDays[idx].exercises,
      }));
    } else {
      const error = new Error(
        'Provide either a 7-item days array or valid integer fromIndex and toIndex (0-6)'
      );
      error.statusCode = 400;
      return next(error);
    }

    await split.save();
    res.json({ success: true, data: split });
  } catch (error) {
    next(error);
  }
};

const advanceMesocycle = async (req, res, next) => {
  try {
    const split = await Split.findById(req.params.id);
    if (!split) {
      const error = new Error('Split not found');
      error.statusCode = 404;
      return next(error);
    }

    const { action, newStartRir, includeDeload, targetWeekIndex } = req.body || {};
    const validActions = ['advance', 'repeat', 'skip_deload_new_cycle', 'jump'];

    if (!validActions.includes(action)) {
      const error = new Error(
        `Invalid action. Expected one of: ${validActions.join(', ')}`
      );
      error.statusCode = 400;
      return next(error);
    }

    const currentMonday = getMondayYYYYMMDD(new Date());
    const currentMeso = normalizeMesocycle(
      split.mesocycle ? split.mesocycle.toObject() : null,
      null
    );

    if (!currentMeso.enabled) {
      const error = new Error('Mesocycle is not enabled on this split');
      error.statusCode = 400;
      return next(error);
    }

    const weeksCount = currentMeso.weeks.length;

    if (action === 'advance') {
      if (currentMeso.currentWeekIndex + 1 < weeksCount) {
        currentMeso.currentWeekIndex += 1;
      } else {
        const nextCycle = (currentMeso.cycleNumber || 1) + 1;
        const resolvedStartRir =
          newStartRir !== undefined && newStartRir !== null && newStartRir !== ''
            ? Math.max(0, Math.min(10, Number(newStartRir)))
            : currentMeso.startRir;
        const resolvedIncludeDeload =
          includeDeload !== undefined ? Boolean(includeDeload) : currentMeso.includeDeload;

        const isDefaultName = /^Mesocycle\s+\d+$/i.test(currentMeso.name || '');
        currentMeso.cycleNumber = nextCycle;
        if (isDefaultName || !currentMeso.name) {
          currentMeso.name = `Mesocycle ${nextCycle}`;
        }
        currentMeso.startRir = resolvedStartRir;
        currentMeso.includeDeload = resolvedIncludeDeload;
        currentMeso.weeks = buildWeekChain(resolvedStartRir, resolvedIncludeDeload);
        currentMeso.currentWeekIndex = 0;
      }
      currentMeso.weekStartedAt = currentMonday;
    } else if (action === 'repeat') {
      currentMeso.weekStartedAt = currentMonday;
    } else if (action === 'skip_deload_new_cycle') {
      const nextCycle = (currentMeso.cycleNumber || 1) + 1;
      const resolvedStartRir =
        newStartRir !== undefined && newStartRir !== null && newStartRir !== ''
          ? Math.max(0, Math.min(10, Number(newStartRir)))
          : currentMeso.startRir;
      const resolvedIncludeDeload =
        includeDeload !== undefined ? Boolean(includeDeload) : currentMeso.includeDeload;

      const isDefaultName = /^Mesocycle\s+\d+$/i.test(currentMeso.name || '');
      currentMeso.cycleNumber = nextCycle;
      if (isDefaultName || !currentMeso.name) {
        currentMeso.name = `Mesocycle ${nextCycle}`;
      }
      currentMeso.startRir = resolvedStartRir;
      currentMeso.includeDeload = resolvedIncludeDeload;
      currentMeso.weeks = buildWeekChain(resolvedStartRir, resolvedIncludeDeload);
      currentMeso.currentWeekIndex = 0;
      currentMeso.weekStartedAt = currentMonday;
    } else if (action === 'jump') {
      const parsedIdx = Number(targetWeekIndex);
      if (!Number.isInteger(parsedIdx) || parsedIdx < 0 || parsedIdx >= weeksCount) {
        const error = new Error(
          `targetWeekIndex must be an integer between 0 and ${Math.max(0, weeksCount - 1)}`
        );
        error.statusCode = 400;
        return next(error);
      }
      currentMeso.currentWeekIndex = parsedIdx;
      currentMeso.weekStartedAt = currentMonday;
    }

    split.mesocycle = currentMeso;
    await split.save();
    res.json({ success: true, data: split });
  } catch (error) {
    next(error);
  }
};

const deleteSplit = async (req, res, next) => {
  try {
    const split = await Split.findById(req.params.id);
    if (!split) {
      const error = new Error('Split not found');
      error.statusCode = 404;
      return next(error);
    }

    const wasActive = split.isActive;
    await split.deleteOne();

    if (wasActive) {
      const fallback = await Split.findOne().sort({ createdAt: -1 });
      if (fallback) {
        fallback.isActive = true;
        await fallback.save();
      }
    }

    res.json({ success: true, message: 'Split deleted', data: { _id: split._id } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSplits,
  getActiveSplit,
  getSplitById,
  createSplit,
  updateSplit,
  setActiveSplit,
  reorderSplitDays,
  advanceMesocycle,
  deleteSplit,
};
