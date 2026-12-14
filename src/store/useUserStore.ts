import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Tone, UserState } from '../types/user'

interface UserStore extends UserState {
  setTone: (tone: Tone) => void
  setDueDate: (date: string | null) => void
  setLmpDate: (date: string | null) => void
  setManualWeekOverride: (week: number | null) => void
  setManualDayOverride: (day: number | null) => void
  setIsFirstBaby: (val: boolean) => void
  toggleAction: (id: string) => void
  completeOnboarding: () => void
  setNotifications: (val: boolean) => void
  addRevealedWeek: (week: number) => void
  toggleCompletedTask: (id: string) => void
  addPlannedEvent: (id: string) => void
  setCurrentTaskIndex: (index: number) => void
  setAppointment: (
    eventId: string,
    data: { date: string; time: string; location: string },
  ) => void
  markDone: (eventId: string) => void
  removeAppointment: (eventId: string) => void
}

const initialState: UserState = {
  tone: 'bro',
  is_first_baby: true,
  due_date: null,
  lmp_date: null,
  manual_week_override: null,
  manual_day_override: null,
  completed_action_ids: [],
  onboarding_completed: false,
  notification_preference: true,
  revealedWeeks: [],
  completedTasks: [],
  plannedEvents: [],
  currentTaskIndex: 0,
  appointments: {},
}

export const useUserStore = create<UserStore>()(
  persist(
    (set) => ({
      ...initialState,
      setTone: (tone) => set({ tone }),
      setDueDate: (due_date) =>
        set(
          due_date !== null
            ? { due_date, lmp_date: null, manual_week_override: null, manual_day_override: null }
            : { due_date },
        ),
      setLmpDate: (lmp_date) =>
        set(
          lmp_date !== null
            ? { lmp_date, due_date: null, manual_week_override: null, manual_day_override: null }
            : { lmp_date },
        ),
      setManualWeekOverride: (manual_week_override) =>
        set(
          manual_week_override !== null
            ? { manual_week_override, due_date: null, lmp_date: null }
            : { manual_week_override },
        ),
      setManualDayOverride: (manual_day_override) =>
        set(
          manual_day_override !== null
            ? { manual_day_override, due_date: null, lmp_date: null }
            : { manual_day_override },
        ),
      setIsFirstBaby: (is_first_baby) => set({ is_first_baby }),
      toggleAction: (id) =>
        set((state) => ({
          completed_action_ids: state.completed_action_ids.includes(id)
            ? state.completed_action_ids.filter((actionId) => actionId !== id)
            : [...state.completed_action_ids, id],
        })),
      completeOnboarding: () => set({ onboarding_completed: true }),
      setNotifications: (notification_preference) =>
        set({ notification_preference }),
      addRevealedWeek: (week) =>
        set((state) =>
          state.revealedWeeks.includes(week)
            ? state
            : { revealedWeeks: [...state.revealedWeeks, week] },
        ),
      toggleCompletedTask: (id) =>
        set((state) => ({
          completedTasks: state.completedTasks.includes(id)
            ? state.completedTasks.filter((taskId) => taskId !== id)
            : [...state.completedTasks, id],
        })),
      addPlannedEvent: (id) =>
        set((state) =>
          state.plannedEvents.includes(id)
            ? state
            : { plannedEvents: [...state.plannedEvents, id] },
        ),
      setCurrentTaskIndex: (index) => set({ currentTaskIndex: index }),
      setAppointment: (eventId, data) =>
        set((state) => ({
          appointments: {
            ...state.appointments,
            [eventId]: { ...data, status: 'scheduled' },
          },
        })),
      markDone: (eventId) =>
        set((state) => {
          const existing = state.appointments[eventId]
          if (!existing) return state
          return {
            appointments: {
              ...state.appointments,
              [eventId]: { ...existing, status: 'done' },
            },
          }
        }),
      removeAppointment: (eventId) =>
        set((state) => {
          const appointments = { ...state.appointments }
          delete appointments[eventId]
          return { appointments }
        }),
    }),
    {
      name: 'aba-user-store',
      version: 1,
      // v0 stored manual_day_override as 1-7; medical convention is 0-6
      migrate: (persisted) => {
        const state = persisted as Partial<UserState> | null
        if (state && typeof state.manual_day_override === 'number') {
          state.manual_day_override = Math.min(6, Math.max(0, state.manual_day_override))
        }
        return state as UserStore
      },
    },
  ),
)
