import { addDays, differenceInCalendarDays, format, parseISO } from 'date-fns'

export const TOTAL_DAYS = 280
export const TOTAL_WEEKS = 40
const DEFAULT_WEEK = 20

export interface GestationalAge {
  totalDays: number
  /** completed weeks, 0-40 */
  weeks: number
  /** days into the current week, 0-6 */
  days: number
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function safeParse(iso: string | null): Date | null {
  if (!iso) return null
  const parsed = parseISO(iso)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

/**
 * Single source of truth for gestational age (medical convention:
 * completed weeks + days 0-6, e.g. "22+0" ... "22+6").
 * Priority: LMP -> due date -> manual week/day.
 * `today` is injectable for tests.
 */
export function getGestationalAge(
  dueDate: string | null,
  lmpDate: string | null,
  manualWeek: number | null,
  manualDay: number | null,
  today: Date = new Date(),
): GestationalAge | null {
  let totalDays: number | null = null

  const lmp = safeParse(lmpDate)
  const due = safeParse(dueDate)
  if (lmp) {
    totalDays = differenceInCalendarDays(today, lmp)
  } else if (due) {
    totalDays = TOTAL_DAYS - differenceInCalendarDays(due, today)
  } else if (manualWeek !== null) {
    totalDays = manualWeek * 7 + clamp(manualDay ?? 0, 0, 6)
  }

  if (totalDays === null) return null

  const clamped = clamp(totalDays, 0, TOTAL_DAYS)
  return { totalDays: clamped, weeks: Math.floor(clamped / 7), days: clamped % 7 }
}

/** Estimated due date (local calendar day), derived from the same totalDays. */
export function getEstimatedDueDate(
  dueDate: string | null,
  lmpDate: string | null,
  manualWeek: number | null,
  manualDay: number | null,
  today: Date = new Date(),
): Date {
  const age = getGestationalAge(dueDate, lmpDate, manualWeek, manualDay, today)
  const totalDays = age ? age.totalDays : DEFAULT_WEEK * 7
  return addDays(today, TOTAL_DAYS - totalDays)
}

/** Completed weeks (0-40) on `targetDate`, given the due date. */
export function getWeekAtDate(targetDate: Date, dueDate: Date): number {
  const totalDays = clamp(TOTAL_DAYS - differenceInCalendarDays(dueDate, targetDate), 0, TOTAL_DAYS)
  return Math.floor(totalDays / 7)
}

export function calculateEddFromConception(conceptionMonth: string): string {
  const [year, month] = conceptionMonth.split('-').map(Number)
  return format(addDays(new Date(year, month - 1, 1), TOTAL_DAYS), 'yyyy-MM-dd')
}
