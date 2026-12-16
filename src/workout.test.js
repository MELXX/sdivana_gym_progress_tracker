import test from 'node:test'
import assert from 'node:assert/strict'
import { startWorkoutSession, updateWorkoutExercise, restoreWorkoutState } from './workout.js'

const plan = {
  id: 'plan-1', name: 'Training day', createdAt: '2026-10-27T10:00:00.000Z',
  exercises: [
    { id: 'warmup', name: 'Mobility', type: 'warmup', duration: '5' },
    { id: 'strength', name: 'Squat', type: 'strength', sets: '3', reps: '8', rest: '90', weight: '40' },
    { id: 'cardio', name: 'Run', type: 'cardio', duration: '20' },
  ],
}

test('starting a workout snapshots the plan with independent pending checklist items', () => {
  const workout = startWorkoutSession(plan)
  assert.equal(workout.planId, plan.id)
  assert.equal(workout.endedAt, null)
  assert.ok(Number.isFinite(Date.parse(workout.startedAt)))
  assert.equal(workout.exercises.length, 3)
  assert.ok(workout.exercises.every((exercise) => exercise.status === 'pending'))
  workout.exercises[0].name = 'Changed in session'
  assert.equal(plan.exercises[0].name, 'Mobility')
  assert.notEqual(workout.exercises[0].id, plan.exercises[0].id)
})

test('mixed completion and skips finish automatically only after the last item', () => {
  const started = startWorkoutSession(plan)
  const first = updateWorkoutExercise(started, started.exercises[0].id, 'complete')
  assert.equal(first.endedAt, null)
  assert.equal(started.exercises[0].status, 'pending')
  const second = updateWorkoutExercise(first, first.exercises[1].id, 'skipped')
  assert.equal(second.endedAt, null)
  const finished = updateWorkoutExercise(second, second.exercises[2].id, 'complete')
  assert.ok(Number.isFinite(Date.parse(finished.endedAt)))
  assert.deepEqual(finished.exercises.map((exercise) => exercise.status), ['complete', 'skipped', 'complete'])
  assert.equal(updateWorkoutExercise(finished, finished.exercises[0].id, 'skipped'), finished)
})

test('an all-skipped workout ends and a new workout resets the checklist', () => {
  let workout = startWorkoutSession(plan)
  for (const exercise of workout.exercises) workout = updateWorkoutExercise(workout, exercise.id, 'skipped')
  assert.ok(workout.endedAt)
  const next = startWorkoutSession(plan)
  assert.notEqual(next.id, workout.id)
  assert.ok(next.exercises.every((exercise) => exercise.status === 'pending'))
})

test('statuses can be corrected during a workout without ending it early', () => {
  let workout = startWorkoutSession(plan)
  workout = updateWorkoutExercise(workout, workout.exercises[0].id, 'skipped')
  workout = updateWorkoutExercise(workout, workout.exercises[0].id, 'complete')
  assert.equal(workout.exercises[0].status, 'complete')
  assert.equal(workout.endedAt, null)
  assert.throws(() => updateWorkoutExercise(workout, 'missing', 'complete'), /not found/)
  assert.throws(() => updateWorkoutExercise(workout, workout.exercises[0].id, 'invalid'))
})

test('active and finished workouts survive a JSON storage round trip', () => {
  let workout = startWorkoutSession(plan)
  workout = updateWorkoutExercise(workout, workout.exercises[0].id, 'complete')
  const state = { active: workout, history: [] }
  assert.deepEqual(restoreWorkoutState(JSON.parse(JSON.stringify(state))), state)
  workout = updateWorkoutExercise(workout, workout.exercises[1].id, 'skipped')
  workout = updateWorkoutExercise(workout, workout.exercises[2].id, 'complete')
  const finishedState = { active: null, history: [workout] }
  assert.deepEqual(restoreWorkoutState(JSON.parse(JSON.stringify(finishedState))), finishedState)
  assert.throws(() => restoreWorkoutState({ active: workout, history: [] }))
  assert.throws(() => restoreWorkoutState({ active: null, history: [state.active] }))
  assert.throws(() => restoreWorkoutState({ active: { ...state.active, exercises: [null] }, history: [] }))
})
