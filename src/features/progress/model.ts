import type { HealthProfile, MeasurementEntry, MeasurementKey, WeightEntry } from '../health/HealthModule'
import { sumDay } from '../nutrition/model'
import type { DayRecord, Nutrients, NutritionData } from '../nutrition/model'
import { goalForDate, localDateKey } from '../hydration/model'
import type { HydrationData } from '../hydration/model'

export type Period = 7 | 30 | 90 | 365 | 'all'
export type HealthSnapshot = { profile: HealthProfile | null; weights: WeightEntry[]; measurements: MeasurementEntry[] }
export type SeriesPoint = { date: string; value: number }
export type NutritionDay = { date: string; values: Nutrients }
export type HydrationDay = { date: string; totalMl: number; goalMl: number | null }
export type PeriodRange = { start: string | null; end: string }

export const measureOptions: { key: MeasurementKey; label: string }[] = [
  { key: 'waist', label: 'Cintura' }, { key: 'abdomen', label: 'Abdomen' }, { key: 'hips', label: 'Cadera' }, { key: 'chest', label: 'Pecho' },
  { key: 'leftArm', label: 'Brazo izquierdo' }, { key: 'rightArm', label: 'Brazo derecho' }, { key: 'leftThigh', label: 'Muslo izquierdo' }, { key: 'rightThigh', label: 'Muslo derecho' },
]
export const nutrientOptions: { key: keyof Nutrients; label: string; unit: string }[] = [
  { key: 'calories', label: 'Calorías', unit: 'kcal' }, { key: 'protein', label: 'Proteínas', unit: 'g' }, { key: 'carbs', label: 'Hidratos', unit: 'g' }, { key: 'fat', label: 'Grasas', unit: 'g' }, { key: 'fiber', label: 'Fibra', unit: 'g' },
]

export function validLocalDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const parsed = new Date(`${value}T00:00:00`)
  return Number.isFinite(parsed.getTime()) && localDateKey(parsed) === value
}

export function rangeForPeriod(period: Period, end: string): PeriodRange {
  if (period === 'all') return { start: null, end }
  const start = new Date(`${end}T00:00:00`)
  start.setDate(start.getDate() - (period - 1))
  return { start: localDateKey(start), end }
}

export function inRange(date: string, range: PeriodRange): boolean {
  return validLocalDate(date) && date <= range.end && (range.start == null || date >= range.start)
}

export function weightSeries(profile: HealthProfile | null, records: WeightEntry[], range: PeriodRange): SeriesPoint[] {
  const all = records.filter((entry) => validLocalDate(entry.date) && Number.isFinite(entry.weightKg) && entry.weightKg > 0).map((entry) => ({ date: entry.date, value: entry.weightKg, id: entry.id }))
  if (profile && !all.some((entry) => entry.date === profile.initialWeightDate)) all.push({ date: profile.initialWeightDate, value: profile.initialWeightKg, id: 'profile-initial' })
  return all.filter((entry) => inRange(entry.date, range)).sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)).map(({ date, value }) => ({ date, value }))
}

export function measurementSeries(records: MeasurementEntry[], key: MeasurementKey, range: PeriodRange): SeriesPoint[] {
  return records.filter((entry) => inRange(entry.date, range) && Number.isFinite(entry.values[key]) && (entry.values[key] ?? 0) > 0)
    .map((entry) => ({ date: entry.date, value: entry.values[key]! }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

export function latestMeasureValues(records: MeasurementEntry[], range: PeriodRange): Partial<Record<MeasurementKey, { value: number; date: string; previous: number | null }>> {
  const result: Partial<Record<MeasurementKey, { value: number; date: string; previous: number | null }>> = {}
  for (const option of measureOptions) {
    const series = measurementSeries(records, option.key, range)
    const last = series.at(-1)
    if (last) result[option.key] = { value: last.value, date: last.date, previous: series.length > 1 ? series.at(-2)!.value : null }
  }
  return result
}

export function nutritionDays(data: NutritionData, range: PeriodRange): NutritionDay[] {
  return data.days.filter((day) => inRange(day.date, range) && day.meals.some((meal) => meal.items.length > 0))
    .map((day: DayRecord) => ({ date: day.date, values: sumDay(day) }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

export function averageNutrients(days: NutritionDay[]): Nutrients | null {
  if (!days.length) return null
  const sums = days.reduce((total, day) => ({ calories: total.calories + day.values.calories, protein: total.protein + day.values.protein, carbs: total.carbs + day.values.carbs, fat: total.fat + day.values.fat, fiber: total.fiber + day.values.fiber }), { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 })
  return { calories: sums.calories / days.length, protein: sums.protein / days.length, carbs: sums.carbs / days.length, fat: sums.fat / days.length, fiber: sums.fiber / days.length }
}

export function nutrientSeries(days: NutritionDay[], key: keyof Nutrients): SeriesPoint[] { return days.map((day) => ({ date: day.date, value: day.values[key] })) }

export function hydrationDays(data: HydrationData, range: PeriodRange): HydrationDay[] {
  const totals = new Map<string, number>()
  for (const record of data.records) {
    if (!inRange(record.date, range) || !Number.isFinite(record.amountMl) || record.amountMl <= 0) continue
    totals.set(record.date, (totals.get(record.date) ?? 0) + record.amountMl)
  }
  return [...totals.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, totalMl]) => ({ date, totalMl, goalMl: goalForDate(data.goalHistory, date) }))
}

export function averageHydration(days: HydrationDay[]): number | null { return days.length ? days.reduce((total, day) => total + day.totalMl, 0) / days.length : null }
export function achievedHydrationGoalCount(days: HydrationDay[]): { achieved: number; eligible: number; percent: number | null } {
  const eligible = days.filter((day) => day.goalMl != null && day.goalMl > 0)
  const achieved = eligible.filter((day) => day.totalMl >= day.goalMl!).length
  return { achieved, eligible: eligible.length, percent: eligible.length ? Math.round((achieved / eligible.length) * 100) : null }
}

export function averageOf<T>(values: T[], read: (value: T) => number): number | null { return values.length ? values.reduce((total, value) => total + read(value), 0) / values.length : null }

export function previousRangeFor(range: PeriodRange, period: Period, allDates: string[]): PeriodRange | null {
  if (period === 'all' || range.start == null) return null
  const end = new Date(`${range.start}T00:00:00`)
  end.setDate(end.getDate() - 1)
  const previousEnd = localDateKey(end)
  const start = new Date(`${previousEnd}T00:00:00`)
  start.setDate(start.getDate() - (period - 1))
  const previousStart = localDateKey(start)
  return allDates.some((date) => date >= previousStart && date <= previousEnd) ? { start: previousStart, end: previousEnd } : null
}

export function dateLabel(date: string): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
}
