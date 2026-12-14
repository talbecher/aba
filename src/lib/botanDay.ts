import { getGestationalAge, TOTAL_DAYS } from './week'

/** Day 1-280 for the daily message (totalDays + 1). */
export function getBotanDay(
  dueDate: string | null,
  lmpDate: string | null,
  manualWeek: number | null,
  manualDay: number | null,
): number | null {
  const age = getGestationalAge(dueDate, lmpDate, manualWeek, manualDay)
  if (!age) return null
  return Math.min(TOTAL_DAYS, Math.max(1, age.totalDays + 1))
}
