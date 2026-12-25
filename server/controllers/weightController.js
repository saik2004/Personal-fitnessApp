const WeightLog = require('../models/WeightLog');
const WeightGoal = require('../models/WeightGoal');

const formatDateYYYYMMDD = (dateObj) => {
  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const checkAndUpdateGoalAchievement = async (currentWeightKg) => {
  const goal = await WeightGoal.findOne().sort({ createdAt: -1 });
  if (!goal) return { goal: null, goalJustAchieved: false };

  const isCutting = goal.targetWeightKg < goal.startWeightKg;
  const isBulking = goal.targetWeightKg > goal.startWeightKg;

  const isMet =
    (isCutting && currentWeightKg <= goal.targetWeightKg) ||
    (isBulking && currentWeightKg >= goal.targetWeightKg) ||
    (!isCutting && !isBulking && currentWeightKg === goal.targetWeightKg);

  let goalJustAchieved = false;

  if (isMet && !goal.achievedAt) {
    goal.achievedAt = new Date();
    await goal.save();
    goalJustAchieved = true;
  }

  return { goal, goalJustAchieved };
};

const getWeightLogs = async (req, res, next) => {
  try {
    const logs = await WeightLog.find().sort({ date: -1, timestamp: -1 });
    res.json({ success: true, data: logs });
  } catch (error) {
    next(error);
  }
};

const createOrUpdateWeightLog = async (req, res, next) => {
  try {
    const { date, weightKg, timestamp } = req.body;
    const targetDate = date || formatDateYYYYMMDD(new Date());
    const parsedWeight = Number(Number(weightKg).toFixed(2));

    if (Number.isNaN(parsedWeight) || parsedWeight <= 0) {
      const error = new Error('weightKg must be a valid positive number');
      error.statusCode = 400;
      return next(error);
    }

    let log = await WeightLog.findOne({ date: targetDate });
    let isUpdated = false;

    if (log) {
      log.weightKg = parsedWeight;
      log.timestamp = timestamp || new Date();
      await log.save();
      isUpdated = true;
    } else {
      log = await WeightLog.create({
        userId: null,
        date: targetDate,
        weightKg: parsedWeight,
        timestamp: timestamp || new Date(),
      });
    }

    const { goal, goalJustAchieved } = await checkAndUpdateGoalAchievement(parsedWeight);

    res.status(isUpdated ? 200 : 201).json({
      success: true,
      data: log,
      isUpdated,
      goal,
      goalJustAchieved,
    });
  } catch (error) {
    next(error);
  }
};

const updateWeightLog = async (req, res, next) => {
  try {
    const log = await WeightLog.findById(req.params.id);
    if (!log) {
      const error = new Error('Weight log not found');
      error.statusCode = 404;
      return next(error);
    }

    const { date, weightKg, timestamp } = req.body;

    if (date !== undefined) log.date = date;
    if (timestamp !== undefined) log.timestamp = timestamp;
    if (weightKg !== undefined) {
      const parsedWeight = Number(Number(weightKg).toFixed(2));
      if (Number.isNaN(parsedWeight) || parsedWeight <= 0) {
        const error = new Error('weightKg must be a valid positive number');
        error.statusCode = 400;
        return next(error);
      }
      log.weightKg = parsedWeight;
    }

    await log.save();
    const { goal, goalJustAchieved } = await checkAndUpdateGoalAchievement(log.weightKg);

    res.json({
      success: true,
      data: log,
      goal,
      goalJustAchieved,
    });
  } catch (error) {
    next(error);
  }
};

const deleteWeightLog = async (req, res, next) => {
  try {
    const log = await WeightLog.findByIdAndDelete(req.params.id);
    if (!log) {
      const error = new Error('Weight log not found');
      error.statusCode = 404;
      return next(error);
    }
    res.json({ success: true, message: 'Weight log deleted', data: { _id: log._id } });
  } catch (error) {
    next(error);
  }
};

const getWeightGoal = async (req, res, next) => {
  try {
    const goal = await WeightGoal.findOne().sort({ createdAt: -1 });
    res.json({ success: true, data: goal || null });
  } catch (error) {
    next(error);
  }
};

const setWeightGoal = async (req, res, next) => {
  try {
    const { targetWeightKg, startWeightKg, isLocked } = req.body;
    const parsedTarget = Number(Number(targetWeightKg).toFixed(2));

    if (Number.isNaN(parsedTarget) || parsedTarget <= 0) {
      const error = new Error('targetWeightKg must be a valid positive number');
      error.statusCode = 400;
      return next(error);
    }

    let resolvedStartWeight =
      startWeightKg !== undefined && startWeightKg !== null && startWeightKg !== ''
        ? Number(Number(startWeightKg).toFixed(2))
        : null;

    const latestLog = await WeightLog.findOne().sort({ date: -1, timestamp: -1 });

    if (resolvedStartWeight === null) {
      if (!latestLog) {
        const error = new Error(
          'Log at least one weight entry first or provide startWeightKg'
        );
        error.statusCode = 400;
        return next(error);
      }
      resolvedStartWeight = latestLog.weightKg;
    }

    let goal = await WeightGoal.findOne().sort({ createdAt: -1 });

    if (goal) {
      goal.targetWeightKg = parsedTarget;
      goal.startWeightKg = resolvedStartWeight;
      goal.isLocked = isLocked !== undefined ? Boolean(isLocked) : true;
      goal.achievedAt = null;
      await goal.save();
    } else {
      goal = await WeightGoal.create({
        userId: null,
        targetWeightKg: parsedTarget,
        startWeightKg: resolvedStartWeight,
        isLocked: isLocked !== undefined ? Boolean(isLocked) : true,
        achievedAt: null,
      });
    }

    let goalJustAchieved = false;
    if (latestLog) {
      const check = await checkAndUpdateGoalAchievement(latestLog.weightKg);
      goal = check.goal;
      goalJustAchieved = check.goalJustAchieved;
    }

    res.status(200).json({
      success: true,
      data: goal,
      goalJustAchieved,
    });
  } catch (error) {
    next(error);
  }
};

const unlockWeightGoal = async (req, res, next) => {
  try {
    const goal = await WeightGoal.findOne().sort({ createdAt: -1 });
    if (!goal) {
      const error = new Error('No weight goal found');
      error.statusCode = 404;
      return next(error);
    }

    goal.isLocked = req.body.isLocked !== undefined ? Boolean(req.body.isLocked) : false;
    await goal.save();

    res.json({ success: true, data: goal });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getWeightLogs,
  createOrUpdateWeightLog,
  updateWeightLog,
  deleteWeightLog,
  getWeightGoal,
  setWeightGoal,
  unlockWeightGoal,
};
