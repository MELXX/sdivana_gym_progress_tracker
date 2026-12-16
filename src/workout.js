import { validatePlans } from './data.js'

export const WORKOUTS_KEY = 'form-workout-sessions'
export const emptyWorkoutState = { active: null, history: [] }

export function startWorkoutSession(plan) {
  const snapshot = validatePlans([plan])[0]
  return {
    id: crypto.randomUUID(), planId: snapshot.id, name: snapshot.name,
    startedAt: new Date().toISOString(), endedAt: null,
    exercises: snapshot.exercises.map((exercise) => ({ ...exercise, id: crypto.randomUUID(), status: 'pending' })),
  }
}

export function updateWorkoutExercise(session, exerciseId, status) {
  if (!['complete', 'skipped'].includes(status)) throw new Error('Mark an exercise complete or skipped.')
  if (session.endedAt) return session
  if (!session.exercises.some((exercise) => exercise.id === exerciseId)) throw new Error('Exercise not found in this workout.')
  const exercises = session.exercises.map((exercise) => exercise.id === exerciseId ? { ...exercise, status } : exercise)
  return { ...session, exercises, endedAt: exercises.every((exercise) => exercise.status !== 'pending') ? new Date().toISOString() : null }
}

export function restoreWorkoutState(value) {
  if (!value || !Array.isArray(value.history)) throw new Error('Invalid workout storage.')
  const validateSession = (session, finished) => {
    if (!session || typeof session.id !== 'string' || !session.id || typeof session.planId !== 'string' ||
      !Number.isFinite(Date.parse(session.startedAt)) || !Array.isArray(session.exercises) ||
      session.exercises.some((exercise) => !exercise || !['pending', 'complete', 'skipped'].includes(exercise.status))) {
      throw new Error('Invalid workout session.')
    }
    const plan = validatePlans([{ ...session, createdAt: session.startedAt }])[0]
    const allUpdated = session.exercises.length > 0 && session.exercises.every((exercise) => exercise.status !== 'pending')
    if (finished ? !allUpdated || !Number.isFinite(Date.parse(session.endedAt)) : allUpdated || session.endedAt !== null) {
      throw new Error('Invalid workout completion state.')
    }
    return { id: session.id, planId: session.planId, name: plan.name, startedAt: session.startedAt, endedAt: finished ? session.endedAt : null, exercises: plan.exercises.map((exercise, index) => ({ ...exercise, status: session.exercises[index].status })) }
  }
  return { active: value.active ? validateSession(value.active, false) : null, history: value.history.map((session) => validateSession(session, true)) }
}
