import { prisma } from "./prisma";

/**
 * Format Date to YYYY-MM-DD string
 */
export function toDateString(d: Date): string {
  return d.toISOString().split("T")[0];
}

/**
 * Check if a date falls on Saturday or Sunday
 */
export function isWeekend(d: Date): boolean {
  const day = d.getDay();
  return day === 0 || day === 6; // 0 = Sunday, 6 = Saturday
}

/**
 * Calculate working days between two timestamps (used for KPI K1, K2, K4, K7, K9).
 * Skips Saturdays, Sundays, and dates marked with is_working_day = false in working_calendar.
 * Returns numeric value with 2 decimals (e.g. 1.84 days).
 */
export async function calcWorkingDays(
  startTs: Date | string | null | undefined,
  endTs: Date | string | null | undefined
): Promise<number> {
  if (!startTs || !endTs) return 0;
  const start = new Date(startTs);
  const end = new Date(endTs);

  if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
    return 0;
  }

  // Get all holiday records between start and end date
  const startDay = new Date(Date.UTC(start.getFullYear(), start.getMonth(), start.getDate()));
  const endDay = new Date(Date.UTC(end.getFullYear(), end.getMonth(), end.getDate()));

  const holidays = await prisma.workingCalendar.findMany({
    where: {
      calendarDate: {
        gte: startDay,
        lte: endDay,
      },
      isWorkingDay: false,
    },
    select: { calendarDate: true },
  });

  const holidaySet = new Set(holidays.map((h) => toDateString(h.calendarDate)));

  // If both timestamps are on the exact same calendar day
  if (startDay.getTime() === endDay.getTime()) {
    const isOff = isWeekend(start) || holidaySet.has(toDateString(start));
    if (isOff) return 0;
    const diffSeconds = (end.getTime() - start.getTime()) / 1000;
    return Number((diffSeconds / 86400).toFixed(2));
  }

  // Count full working days strictly strictly between startDay and endDay
  let fullWorkingDays = 0;
  const current = new Date(startDay.getTime() + 86400000);

  while (current.getTime() < endDay.getTime()) {
    const dateStr = toDateString(current);
    if (!isWeekend(current) && !holidaySet.has(dateStr)) {
      fullWorkingDays++;
    }
    current.setDate(current.getDate() + 1);
  }

  // Fractional part for the start day (from start time to end of start day)
  let startFraction = 0;
  if (!isWeekend(start) && !holidaySet.has(toDateString(start))) {
    const endOfStartDay = new Date(Date.UTC(start.getFullYear(), start.getMonth(), start.getDate(), 23, 59, 59, 999));
    startFraction = (endOfStartDay.getTime() - start.getTime()) / 86400000;
  }

  // Fractional part for the end day (from start of end day to end time)
  let endFraction = 0;
  if (!isWeekend(end) && !holidaySet.has(toDateString(end))) {
    const startOfEndDay = new Date(Date.UTC(end.getFullYear(), end.getMonth(), end.getDate(), 0, 0, 0, 0));
    endFraction = (end.getTime() - startOfEndDay.getTime()) / 86400000;
  }

  const total = fullWorkingDays + startFraction + endFraction;
  return Number(total.toFixed(2));
}

/**
 * Add working days to a timestamp skipping weekends and holidays in working_calendar.
 * Used for SLA Deadline calculation (e.g. +3 working days for topic, +2 for guidance).
 */
export async function addWorkingDays(
  startDate: Date | string,
  daysToAdd: number
): Promise<Date> {
  const result = new Date(startDate);
  let added = 0;

  // Fetch all known holidays in working_calendar for the next 60 days
  const horizon = new Date(result.getTime() + 60 * 86400000);
  const holidays = await prisma.workingCalendar.findMany({
    where: {
      calendarDate: {
        gte: new Date(result.getFullYear(), result.getMonth(), result.getDate()),
        lte: horizon,
      },
      isWorkingDay: false,
    },
    select: { calendarDate: true },
  });

  const holidaySet = new Set(holidays.map((h) => toDateString(h.calendarDate)));

  while (added < daysToAdd) {
    result.setDate(result.getDate() + 1);
    const dateStr = toDateString(result);
    if (!isWeekend(result) && !holidaySet.has(dateStr)) {
      added++;
    }
  }

  return result;
}

/**
 * Calculate full calendar days (used for KPI K10: first_topic_submitted_at -> khs_published_at)
 */
export function calcCalendarDays(startTs: Date | string, endTs: Date | string): number {
  const start = new Date(startTs);
  const end = new Date(endTs);
  const diffTime = Math.abs(end.getTime() - start.getTime());
  return Number((diffTime / (1000 * 60 * 60 * 24)).toFixed(1));
}

