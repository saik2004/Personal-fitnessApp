const JourneyConfig = require('../models/JourneyConfig');
const WorkoutLog = require('../models/WorkoutLog');
const {
  getMondayYYYYMMDD,
  addDaysYYYYMMDD,
  diffWeeksBetweenMondays,
} = require('../utils/mesocycleHelpers');

async function computeJourneyStats(configDoc) {
  const currentMonday = getMondayYYYYMMDD(new Date());
  const startMonday = configDoc?.trackingStartMonday
    ? getMondayYYYYMMDD(configDoc.trackingStartMonday)
    : currentMonday;

  const baseEarnedWeeks = Number.isFinite(Number(configDoc?.baseEarnedWeeks))
    ? Number(configDoc.baseEarnedWeeks)
    : 60;
  const baseCalendarWeek = Number.isFinite(Number(configDoc?.baseCalendarWeek))
    ? Number(configDoc.baseCalendarWeek)
    : 60;
  const minSessionsPerWeek = Math.max(
    1,
    Number.isFinite(Number(configDoc?.minSessionsPerWeek))
      ? Number(configDoc.minSessionsPerWeek)
      : 3
  );

  const logs = await WorkoutLog.find(
    { date: { $gte: startMonday } },
    { date: 1, completedAt: 1 }
  ).lean();

  const weekSessionCounts = new Map();

  for (const log of logs) {
    const rawDate = log?.date || log?.completedAt;
    if (!rawDate) continue;
    const weekMonday = getMondayYYYYMMDD(rawDate);
    if (weekMonday < startMonday) continue;
    weekSessionCounts.set(weekMonday, (weekSessionCounts.get(weekMonday) || 0) + 1);
  }

  let qualifiedWeeksCount = 0;
  for (const [weekKey, count] of weekSessionCounts.entries()) {
    if (weekKey >= startMonday && weekKey <= currentMonday && count >= minSessionsPerWeek) {
      qualifiedWeeksCount += 1;
    }
  }

  const weeksElapsedSinceStartMonday = Math.max(
    0,
    diffWeeksBetweenMondays(startMonday, currentMonday)
  );

  const earnedWeeks = baseEarnedWeeks + qualifiedWeeksCount;
  const calendarWeek = baseCalendarWeek + weeksElapsedSinceStartMonday;

  const currentWeekSessions = weekSessionCounts.get(currentMonday) || 0;
  const currentWeekQualified = currentWeekSessions >= minSessionsPerWeek;

  const lastMonday = addDaysYYYYMMDD(currentMonday, -7);
  let lastWeekStatus = null;
  let lastWeekSessions = 0;

  if (lastMonday >= startMonday) {
    lastWeekSessions = weekSessionCounts.get(lastMonday) || 0;
    lastWeekStatus = lastWeekSessions >= minSessionsPerWeek ? 'made' : 'not_made';
  }

  return {
    isConfigured: Boolean(configDoc?.isConfigured),
    baseEarnedWeeks,
    baseCalendarWeek,
    minSessionsPerWeek,
    trackingStartMonday: startMonday,
    earnedWeeks,
    calendarWeek,
    currentWeekSessions,
    currentWeekQualified,
    lastWeekStatus,
    lastWeekSessions,
  };
}

const getJourney = async (req, res, next) => {
  try {
    let config = await JourneyConfig.findOne({ userId: null });
    if (!config) {
      config = await JourneyConfig.create({
        userId: null,
        isConfigured: false,
        baseEarnedWeeks: 60,
        baseCalendarWeek: 60,
        minSessionsPerWeek: 3,
        trackingStartMonday: getMondayYYYYMMDD(new Date()),
      });
    }

    const stats = await computeJourneyStats(config);
    res.json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
};

const updateJourney = async (req, res, next) => {
  try {
    const {
      baseEarnedWeeks,
      baseCalendarWeek,
      minSessionsPerWeek,
      trackingStartMonday,
    } = req.body || {};

    const parsedEarned = Number.isFinite(Number(baseEarnedWeeks))
      ? Math.max(0, Math.floor(Number(baseEarnedWeeks)))
      : 60;
    const parsedCalendar = Number.isFinite(Number(baseCalendarWeek))
      ? Math.max(0, Math.floor(Number(baseCalendarWeek)))
      : 60;
    const parsedMinSessions = Number.isFinite(Number(minSessionsPerWeek))
      ? Math.max(1, Math.min(14, Math.floor(Number(minSessionsPerWeek))))
      : 3;
    const snappedMonday = trackingStartMonday
      ? getMondayYYYYMMDD(trackingStartMonday)
      : getMondayYYYYMMDD(new Date());

    const config = await JourneyConfig.findOneAndUpdate(
      { userId: null },
      {
        $set: {
          userId: null,
          isConfigured: true,
          baseEarnedWeeks: parsedEarned,
          baseCalendarWeek: parsedCalendar,
          minSessionsPerWeek: parsedMinSessions,
          trackingStartMonday: snappedMonday,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const stats = await computeJourneyStats(config);
    res.json({ success: true, data: stats });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getJourney,
  updateJourney,
};
