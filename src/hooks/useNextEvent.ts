import { useMemo } from 'react'
import { differenceInCalendarDays } from 'date-fns'
import { useUserStore } from '../store/useUserStore'
import { getEstimatedDueDate } from '../lib/week'
import { journeyEvents, eventDate, type JourneyEvent } from '../content/journeyEvents'

const NEXT_EVENT_WINDOW_DAYS = 21

export interface NextEvent extends JourneyEvent {
  daysUntil: number
}

export function useNextEvent(): NextEvent | null {
  const dueDate = useUserStore((state) => state.due_date)
  const lmpDate = useUserStore((state) => state.lmp_date)
  const manualWeekOverride = useUserStore((state) => state.manual_week_override)
  const manualDayOverride = useUserStore((state) => state.manual_day_override)

  const estimatedDueDate = useMemo(
    () => getEstimatedDueDate(dueDate, lmpDate, manualWeekOverride, manualDayOverride),
    [dueDate, lmpDate, manualWeekOverride, manualDayOverride],
  )

  return useMemo(() => {
    const today = new Date()
    const upcoming = journeyEvents
      .map((event) => ({ event, date: eventDate(estimatedDueDate, event.week) }))
      .filter(({ date }) => differenceInCalendarDays(date, today) >= 0)
      .sort((a, b) => a.date.getTime() - b.date.getTime())[0]

    if (!upcoming) return null

    const daysUntil = differenceInCalendarDays(upcoming.date, today)
    if (daysUntil > NEXT_EVENT_WINDOW_DAYS) return null

    return { ...upcoming.event, daysUntil }
  }, [estimatedDueDate])
}
