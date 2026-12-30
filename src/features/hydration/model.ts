export type HydrationRecord = {
  id: string
  amountMl: number
  date: string
  time: string
  notes: string
  createdAt: string
  updatedAt: string
}

export type HydrationGoalChange = {
  id: string
  goalMl: number
  effectiveDate: string
  changedAt: string
}

export type HydrationData = {
  records: HydrationRecord[]
  goalHistory: HydrationGoalChange[]
}

export const emptyHydrationData = (): HydrationData => ({ records: [], goalHistory: [] })

export const localDateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
export const todayKey = () => localDateKey(new Date())
export const createStableId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`

export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00`)
  return Number.isFinite(date.getTime()) && localDateKey(date) === value
}

export function goalForDate(history: HydrationGoalChange[], date: string): number | null {
  return [...history]
    .filter((goal) => isValidDateKey(goal.effectiveDate) && goal.effectiveDate <= date)
    .sort((a, b) => a.effectiveDate.localeCompare(b.effectiveDate) || a.changedAt.localeCompare(b.changedAt))
    .at(-1)?.goalMl ?? null
}

export function totalForDate(records: HydrationRecord[], date: string): number {
  return records.reduce((sum, record) => record.date === date && Number.isFinite(record.amountMl) && record.amountMl > 0 ? sum + record.amountMl : sum, 0)
}

export function sortedRecords(records: HydrationRecord[], date: string): HydrationRecord[] {
  return records.filter((record) => record.date === date).slice().sort((a, b) => a.time.localeCompare(b.time) || a.createdAt.localeCompare(b.createdAt))
}

export function formatDate(date: string, options: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString('es-ES', options)
}
