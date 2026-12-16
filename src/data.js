export const PLANS_KEY = 'form-workout-plans'
export const SETTINGS_KEY = 'form-settings'
export const defaultSettings = { displayName: 'Jordan Davis', weightUnit: 'kg', monthlyGoal: 16 }

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const hasName = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= max
const validNumber = (value, min, max = Infinity, integer = false) =>
  (typeof value === 'number' || typeof value === 'string' && value.trim() !== '') &&
  Number.isFinite(Number(value)) && Number(value) >= min && Number(value) <= max && (!integer || Number.isInteger(Number(value)))

export function validatePlans(plans) {
  if (!Array.isArray(plans)) throw new Error('Choose a workout plan JSON file containing a plan or a list of plans.')
  return plans.map((plan) => {
    if (!isObject(plan) || !hasName(plan.name, 60) || !Array.isArray(plan.exercises) || !plan.exercises.length) {
      throw new Error('Each plan needs a name (up to 60 characters) and at least one exercise.')
    }
    const exercises = plan.exercises.map((exercise) => {
      if (!isObject(exercise) || !hasName(exercise.name, 80) || !['strength', 'warmup', 'cardio'].includes(exercise.type)) {
        throw new Error('Each exercise needs a name and a strength, warmup, or cardio type.')
      }
      if (exercise.type === 'strength' ?
        !validNumber(exercise.sets, 1, 99, true) || !validNumber(exercise.reps, 1, 999, true) || !validNumber(exercise.rest, 0, 3600) || !validNumber(exercise.weight, 0) :
        !validNumber(exercise.duration, 1, 600)) {
        throw new Error('Exercises must have valid sets, reps, rest, and weight, or a duration from 1 to 600 minutes.')
      }
      return {
        id: typeof exercise.id === 'string' && exercise.id ? exercise.id : crypto.randomUUID(),
        name: exercise.name.trim(), type: exercise.type,
        sets: exercise.type === 'strength' ? String(exercise.sets) : '',
        reps: exercise.type === 'strength' ? String(exercise.reps) : '',
        rest: exercise.type === 'strength' ? String(exercise.rest) : '',
        weight: exercise.type === 'strength' ? String(exercise.weight) : '',
        duration: exercise.type === 'strength' ? '' : String(exercise.duration),
      }
    })
    return {
      id: typeof plan.id === 'string' && plan.id ? plan.id : crypto.randomUUID(),
      name: plan.name.trim(), exercises,
      createdAt: typeof plan.createdAt === 'string' && Number.isFinite(Date.parse(plan.createdAt)) ? plan.createdAt : new Date().toISOString(),
    }
  })
}

export function parsePlanImport(text) {
  let data
  try { data = JSON.parse(text) } catch { throw new Error('This file is not valid JSON. Choose a JSON workout plan export.') }
  if (isObject(data) && 'version' in data && data.version !== 1) throw new Error('This workout plan export version is not supported.')
  if (isObject(data) && 'type' in data && data.type !== 'form-workout-plans') throw new Error('Choose a workout plan export, not a settings file.')
  const plans = validatePlans(Array.isArray(data) ? data : isObject(data) && 'plans' in data ? data.plans : [data])
  if (!plans.length) throw new Error('This file does not contain any workout plans.')
  // Fresh IDs allow imports without overwriting existing plans.
  return plans.map((plan) => ({ ...plan, id: crypto.randomUUID(), exercises: plan.exercises.map((exercise) => ({ ...exercise, id: crypto.randomUUID() })) }))
}

export function normalizeSettings(value) {
  return {
    displayName: hasName(value?.displayName, 60) ? value.displayName.trim() : defaultSettings.displayName,
    weightUnit: value?.weightUnit === 'lb' ? 'lb' : 'kg',
    monthlyGoal: validNumber(value?.monthlyGoal, 1, 100, true) ? Number(value.monthlyGoal) : defaultSettings.monthlyGoal,
  }
}

export function createExport(type, value) {
  return { type, version: 1, exportedAt: new Date().toISOString(), [type === 'form-workout-plans' ? 'plans' : 'settings']: value }
}

export function downloadJson(filename, data) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
