export const mealIds = ['breakfast', 'morningSnack', 'lunch', 'afternoonSnack', 'dinner'] as const
export type MealId = typeof mealIds[number]
export const mealLabels: Record<MealId, string> = { breakfast: 'Desayuno', morningSnack: 'Media mañana', lunch: 'Comida', afternoonSnack: 'Merienda', dinner: 'Cena' }
export type FoodCategory = 'Frutas' | 'Verduras y hortalizas' | 'Carnes' | 'Pescados y mariscos' | 'Huevos' | 'Lácteos' | 'Cereales' | 'Legumbres' | 'Frutos secos y semillas' | 'Panadería' | 'Aceites y grasas' | 'Bebidas' | 'Otros alimentos'
export const foodCategories: FoodCategory[] = ['Frutas','Verduras y hortalizas','Carnes','Pescados y mariscos','Huevos','Lácteos','Cereales','Legumbres','Frutos secos y semillas','Panadería','Aceites y grasas','Bebidas','Otros alimentos']
export type FoodUnit = 'g' | 'ml'
export type Nutrients = { calories: number; protein: number; carbs: number; fat: number; fiber: number }
export type Food = { id: string; name: string; category: FoodCategory; nutrientsPerReference: Nutrients; referenceAmount: number; unit: FoodUnit; source: string; sourceUrl: string; custom: boolean; brand?: string; notes?: string }
export type Consumption = { id: string; foodId: string; amount: number; unit: FoodUnit; snapshot: Pick<Food, 'name' | 'category' | 'nutrientsPerReference' | 'referenceAmount' | 'unit' | 'source' | 'sourceUrl'> }
export type Meal = { id: MealId; items: Consumption[] }
export type DayRecord = { id: string; date: string; meals: Meal[] }
export type NutritionData = { foods: Food[]; days: DayRecord[] }
export const emptyMeals = (): Meal[] => mealIds.map((id) => ({ id, items: [] }))
export const emptyNutritionData = (): NutritionData => ({ foods: [], days: [] })
export const blankNutrients = (): Nutrients => ({ calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0 })
export function calculateConsumption(food: Pick<Food, 'nutrientsPerReference' | 'referenceAmount'>, amount: number): Nutrients {
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(food.referenceAmount) || food.referenceAmount <= 0) return blankNutrients()
  const ratio = amount / food.referenceAmount
  return { calories: food.nutrientsPerReference.calories * ratio, protein: food.nutrientsPerReference.protein * ratio, carbs: food.nutrientsPerReference.carbs * ratio, fat: food.nutrientsPerReference.fat * ratio, fiber: food.nutrientsPerReference.fiber * ratio }
}
export function sumConsumptions(items: Consumption[]): Nutrients {
  return items.reduce((total, item) => { const part = calculateConsumption(item.snapshot, item.amount); return { calories: total.calories + part.calories, protein: total.protein + part.protein, carbs: total.carbs + part.carbs, fat: total.fat + part.fat, fiber: total.fiber + part.fiber } }, blankNutrients())
}
export function sumDay(day: DayRecord | undefined): Nutrients { return day?.meals.reduce((total, meal) => { const part = sumConsumptions(meal.items); return { calories: total.calories + part.calories, protein: total.protein + part.protein, carbs: total.carbs + part.carbs, fat: total.fat + part.fat, fiber: total.fiber + part.fiber } }, blankNutrients()) ?? blankNutrients() }
export const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`
export const todayKey = () => dateKey(new Date())
export const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
export const formatDay = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long',year:'numeric'})
