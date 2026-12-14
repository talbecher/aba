import { addDays, format, parseISO } from 'date-fns'
import { describe, expect, it } from 'vitest'
import { getGestationalAge } from './week'
import { getBotanDay } from './botanDay'

const iso = (d: Date) => format(d, 'yyyy-MM-dd')
// local noon "today" built from an ISO date, so DST shifts can't move the day
const at = (s: string) => parseISO(`${s}T12:00:00`)

describe('getGestationalAge week boundaries (LMP)', () => {
  const lmp = '2026-01-01'
  const cases: Array<[number, number, number]> = [
    [0, 0, 0],
    [146, 20, 6],
    [147, 21, 0],
    [153, 21, 6],
    [154, 22, 0],
    [280, 40, 0],
  ]
  it.each(cases)('totalDays %i -> %i+%i', (totalDays, weeks, days) => {
    const today = addDays(parseISO(lmp), totalDays)
    expect(getGestationalAge(null, lmp, null, null, today)).toEqual({ totalDays, weeks, days })
  })
})

describe('DST (TZ=Asia/Jerusalem)', () => {
  // Israel DST: 2026-03-27 (forward), 2026-10-25 (back)
  it('LMP counts calendar days across spring-forward', () => {
    const lmp = '2026-03-01'
    for (let n = 20; n <= 40; n++) {
      const today = addDays(parseISO(lmp), n)
      expect(getGestationalAge(null, lmp, null, null, today)?.totalDays).toBe(n)
    }
  })
  it('LMP counts calendar days across fall-back, even at midnight', () => {
    const lmp = '2026-10-01'
    for (let n = 20; n <= 30; n++) {
      const today = addDays(parseISO(lmp), n) // local midnight
      expect(getGestationalAge(null, lmp, null, null, today)?.totalDays).toBe(n)
    }
  })
  it('due date: 22+0 exactly 126 days before EDD over DST change', () => {
    const edd = '2026-11-15'
    const today = at('2026-07-12') // 126 days before 2026-11-15, spans the October change
    expect(iso(addDays(today, 126))).toBe(edd)
    expect(getGestationalAge(edd, null, null, null, today)).toEqual({
      totalDays: 154,
      weeks: 22,
      days: 0,
    })
  })
  it('due date across spring-forward', () => {
    const edd = '2026-04-10'
    const today = at('2026-03-20')
    expect(getGestationalAge(edd, null, null, null, today)?.totalDays).toBe(280 - 21)
  })
})

describe('priority, manual, clamping', () => {
  const today = at('2026-06-15')
  it('lmp wins over due date, due over manual', () => {
    expect(getGestationalAge('2027-01-01', '2026-06-01', 30, 3, today)?.totalDays).toBe(14)
    expect(getGestationalAge('2026-12-21', null, 30, 3, today)?.totalDays).toBe(280 - 189)
  })
  it('manual = completed weeks + day, day clamped 0-6', () => {
    expect(getGestationalAge(null, null, 22, 0, today)).toEqual({ totalDays: 154, weeks: 22, days: 0 })
    expect(getGestationalAge(null, null, 22, 6, today)).toEqual({ totalDays: 160, weeks: 22, days: 6 })
    expect(getGestationalAge(null, null, 22, 7, today)?.days).toBe(6) // legacy 1-7 value
    expect(getGestationalAge(null, null, 22, null, today)?.days).toBe(0)
  })
  it('clamps to 0..280 and returns null without input', () => {
    expect(getGestationalAge(null, '2030-01-01', null, null, today)?.totalDays).toBe(0)
    expect(getGestationalAge(null, '2020-01-01', null, null, today)).toEqual({ totalDays: 280, weeks: 40, days: 0 })
    expect(getGestationalAge(null, null, null, null, today)).toBeNull()
  })
  it('botanDay = clamp(totalDays + 1, 1, 280)', () => {
    expect(getBotanDay(null, null, 22, 0)).toBe(155)
    expect(getBotanDay(null, null, 0, 0)).toBe(1)
    expect(getBotanDay(null, null, 40, 6)).toBe(280)
  })
})

describe('event dates & countdowns across DST (TZ=Asia/Jerusalem)', () => {
  it('eventDate is exactly (week-40) calendar weeks before EDD, even over DST', async () => {
    const { eventDate: journeyEventDate } = await import('../content/journeyEvents')
    const { eventDate: timelineEventDate } = await import('../content/timelineEvents')
    const edd = parseISO('2026-11-15T00:00:00') // local midnight
    for (const w of [8, 12, 20, 24, 28, 36, 40]) {
      const expected = addDays(edd, -(40 - w) * 7)
      expect(journeyEventDate(edd, w).getTime()).toBe(expected.getTime())
      expect(timelineEventDate(edd, w).getTime()).toBe(expected.getTime())
      expect(format(journeyEventDate(edd, w), 'HH:mm')).toBe('00:00') // no 1h drift
    }
  })

  it('countdown from late Feb to late Oct crosses both DST changes: true calendar days', async () => {
    const { eventDate } = await import('../content/journeyEvents')
    const { differenceInCalendarDays } = await import('date-fns')
    const today = parseISO('2026-03-10T23:30:00') // before spring-forward, late evening
    const edd = parseISO('2026-12-15T00:00:00')
    // week 30 = 2026-10-06 (before fall-back); week 34 = 2026-11-03 (after it)
    expect(iso(eventDate(edd, 30))).toBe('2026-10-06')
    expect(iso(eventDate(edd, 34))).toBe('2026-11-03')
    expect(differenceInCalendarDays(eventDate(edd, 30), today)).toBe(210)
    expect(differenceInCalendarDays(eventDate(edd, 34), today)).toBe(238)
  })

  it('getAppointmentStatus uses calendar days across the October change', async () => {
    const { getAppointmentStatus } = await import('./eventStatus')
    const now = new Date()
    const eventIn = (n: number) => addDays(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8), n)
    expect(getAppointmentStatus(eventIn(21), undefined)).toBe('to_schedule')
    expect(getAppointmentStatus(eventIn(22), undefined)).toBe('not_yet')
  })
})
