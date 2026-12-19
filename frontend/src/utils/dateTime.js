export const holidays = [
  { date: '2026-05-01', name: 'Labour Day / May Day', isNational: false, emoji: '🛠️' },
  { date: '2026-05-24', name: 'Buddha Purnima', isNational: false, emoji: '☸️' },
  { date: '2026-08-15', name: 'Independence Day', isNational: true, emoji: '🇮🇳' },
  { date: '2026-10-02', name: 'Gandhi Jayanti', isNational: true, emoji: '🇮🇳' },
  { date: '2026-11-01', name: 'Kannada Rajyotsava', isNational: false, emoji: '💛❤️' },
  { date: '2026-11-08', name: 'Deepavali (Festival of Lights)', isNational: false, emoji: '🪔' },
  { date: '2027-01-14', name: 'Makara Sankranti (Harvest Festival)', isNational: false, emoji: '🪁' },
  { date: '2027-01-26', name: 'Republic Day', isNational: true, emoji: '🇮🇳' },
  { date: '2027-03-29', name: 'Ugadi (Kannada New Year)', isNational: false, emoji: '🌿' },
  { date: '2027-05-09', name: 'Basava Jayanti', isNational: false, emoji: '🐂' }
];

export const PERIOD_SLOTS = [
  { id: 1, start: '08:00', end: '08:40', label: 'Period 1', time: '08:00 AM - 08:40 AM' },
  { id: 2, start: '08:45', end: '09:40', label: 'Period 2', time: '08:45 AM - 09:40 AM' },
  { id: 3, start: '09:40', end: '10:35', label: 'Period 3', time: '09:40 AM - 10:35 AM' },
  { id: 'recess', start: '10:35', end: '11:10', label: 'Recess Break', time: '10:35 AM - 11:10 AM' },
  { id: 4, start: '11:10', end: '12:00', label: 'Period 4', time: '11:10 AM - 12:00 PM' },
  { id: 5, start: '12:05', end: '13:10', label: 'Period 5', time: '12:05 PM - 01:10 PM' },
  { id: 6, start: '13:10', end: '14:00', label: 'Period 6', time: '01:10 PM - 02:00 PM' }
];

/**
 * Resolves the canonical IANA timezone for Asia/Bangalore (IST).
 * Browsers map Bangalore to 'Asia/Kolkata'; falls back cleanly if 'Asia/Bangalore' is unsupported.
 */
function resolveBangaloreTimezone() {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Bangalore' });
    return 'Asia/Bangalore';
  } catch {
    return 'Asia/Kolkata';
  }
}

export const BANGALORE_TIMEZONE = resolveBangaloreTimezone();

export function getBangaloreNowParts(date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: BANGALORE_TIMEZONE,
    weekday: 'long',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  });

  const parts = formatter.formatToParts(date);
  const map = {};
  parts.forEach((part) => {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  });

  const year = parseInt(map.year, 10);
  const month = parseInt(map.month, 10);
  const day = parseInt(map.day, 10);
  const hour24 = parseInt(map.hour, 10) % 24;
  const minute = parseInt(map.minute, 10);
  const second = parseInt(map.second, 10);
  const weekday = map.weekday;
  const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  const formattedTime = new Intl.DateTimeFormat('en-IN', {
    timeZone: BANGALORE_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).format(date);

  const formattedDate = new Intl.DateTimeFormat('en-IN', {
    timeZone: BANGALORE_TIMEZONE,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date);

  return {
    year,
    month,
    day,
    weekday,
    hour24,
    minute,
    second,
    minsOfDay: hour24 * 60 + minute,
    dateStr,
    formattedTime,
    formattedDate
  };
}

export function getKolkataDateParts(date = new Date()) {
  const { year, month, day } = getBangaloreNowParts(date);
  return { year, month, day };
}

export function getKolkataDateString(date = new Date()) {
  return getBangaloreNowParts(date).dateStr;
}

function toMins(tStr) {
  const [h, m] = tStr.split(':').map(Number);
  return h * 60 + m;
}

export function getLivePeriodDetails(nowDate = new Date()) {
  const { weekday, minsOfDay, dateStr } = getBangaloreNowParts(nowDate);
  const holiday = holidays.find((h) => h.date === dateStr) || null;
  const isWeekend = weekday === 'Sunday' || weekday === 'Saturday';

  let active = null;
  let next = null;

  for (let i = 0; i < PERIOD_SLOTS.length; i += 1) {
    const p = PERIOD_SLOTS[i];
    if (minsOfDay >= toMins(p.start) && minsOfDay < toMins(p.end)) {
      active = p;
      next = PERIOD_SLOTS[i + 1] || null;
      break;
    }
  }

  if (!active) {
    if (minsOfDay < toMins(PERIOD_SLOTS[0].start)) {
      next = PERIOD_SLOTS[0];
    } else {
      for (let i = 0; i < PERIOD_SLOTS.length - 1; i += 1) {
        if (minsOfDay >= toMins(PERIOD_SLOTS[i].end) && minsOfDay < toMins(PERIOD_SLOTS[i + 1].start)) {
          next = PERIOD_SLOTS[i + 1];
          break;
        }
      }
    }
  }

  return {
    dayName: weekday,
    isWeekend,
    holiday,
    activePeriod: active,
    nextPeriod: next,
    minsOfDay,
    periods: PERIOD_SLOTS
  };
}

/**
 * Computes live timetable status for the selected class/section schedule using Asia/Bangalore time.
 */
export function getLiveTimetableStatus(schedule, nowDate = new Date()) {
  const parts = getBangaloreNowParts(nowDate);
  const { weekday, dateStr, minsOfDay } = parts;
  const holiday = holidays.find((h) => h.date === dateStr) || null;

  if (weekday === 'Sunday' || holiday) {
    return {
      ...parts,
      dayName: weekday,
      status: 'NO_CLASSES_TODAY',
      statusText: 'NO CLASSES TODAY',
      reason: holiday ? `${holiday.emoji || '🎉'} Holiday: ${holiday.name}` : 'Sunday (Weekly Off)',
      holiday,
      currentPeriodId: null,
      nextPeriodId: null,
      activeClass: null,
      nextClass: null
    };
  }

  if (weekday === 'Saturday') {
    return {
      ...parts,
      dayName: weekday,
      status: 'FREE_PERIOD',
      statusText: 'FREE PERIOD',
      reason: 'No classes scheduled on Saturday',
      holiday: null,
      currentPeriodId: null,
      nextPeriodId: null,
      activeClass: null,
      nextClass: null
    };
  }

  const daySchedule = schedule?.[weekday] || {};
  let currentSlotMeta = null;

  for (const p of PERIOD_SLOTS) {
    if (minsOfDay >= toMins(p.start) && minsOfDay < toMins(p.end)) {
      currentSlotMeta = p;
      break;
    }
  }

  // Find next upcoming scheduled class today (skipping recess and null/free slots)
  let nextClass = null;
  for (const p of PERIOD_SLOTS) {
    if (p.id === 'recess') continue;
    if (toMins(p.start) > minsOfDay) {
      const slot = daySchedule[p.id];
      if (slot) {
        nextClass = { period: p, ...slot };
        break;
      }
    }
  }

  if (currentSlotMeta && currentSlotMeta.id === 'recess') {
    return {
      ...parts,
      dayName: weekday,
      status: 'FREE_PERIOD',
      statusText: 'FREE PERIOD',
      reason: `Recess Break (${currentSlotMeta.time})`,
      holiday: null,
      currentPeriodId: 'recess',
      nextPeriodId: nextClass ? nextClass.period.id : null,
      activeClass: null,
      nextClass
    };
  }

  if (currentSlotMeta) {
    const activeSlot = daySchedule[currentSlotMeta.id];
    if (activeSlot) {
      return {
        ...parts,
        dayName: weekday,
        status: 'ACTIVE',
        statusText: 'ACTIVE CLASS',
        reason: `${currentSlotMeta.label} in progress`,
        holiday: null,
        currentPeriodId: currentSlotMeta.id,
        nextPeriodId: nextClass ? nextClass.period.id : null,
        activeClass: { period: currentSlotMeta, ...activeSlot },
        nextClass
      };
    }

    return {
      ...parts,
      dayName: weekday,
      status: 'FREE_PERIOD',
      statusText: 'FREE PERIOD',
      reason: `${currentSlotMeta.label} (${currentSlotMeta.time}) has no scheduled class`,
      holiday: null,
      currentPeriodId: currentSlotMeta.id,
      nextPeriodId: nextClass ? nextClass.period.id : null,
      activeClass: null,
      nextClass
    };
  }

  const reason =
    minsOfDay < toMins(PERIOD_SLOTS[0].start)
      ? 'Classes have not started yet (Starts at 08:00 AM)'
      : minsOfDay >= toMins(PERIOD_SLOTS[PERIOD_SLOTS.length - 1].end)
        ? 'School hours concluded for today'
        : 'Transition break between periods';

  return {
    ...parts,
    dayName: weekday,
    status: 'FREE_PERIOD',
    statusText: 'FREE PERIOD',
    reason,
    holiday: null,
    currentPeriodId: null,
    nextPeriodId: nextClass ? nextClass.period.id : null,
    activeClass: null,
    nextClass
  };
}
