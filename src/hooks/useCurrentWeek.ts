import { getGestationalAge, type GestationalAge } from '../lib/week'
import { useUserStore } from '../store/useUserStore'

export function useGestationalAge(): GestationalAge | null {
  const dueDate = useUserStore((state) => state.due_date)
  const lmpDate = useUserStore((state) => state.lmp_date)
  const manualWeek = useUserStore((state) => state.manual_week_override)
  const manualDay = useUserStore((state) => state.manual_day_override)
  return getGestationalAge(dueDate, lmpDate, manualWeek, manualDay)
}

const FALLBACK_WEEK = 20

/** Completed weeks (0-40) — the same value the home counter displays. */
export function useCurrentWeek(): number {
  return useGestationalAge()?.weeks ?? FALLBACK_WEEK
}
