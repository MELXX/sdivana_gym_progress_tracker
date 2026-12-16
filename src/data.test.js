import test from 'node:test'
import assert from 'node:assert/strict'
import { createExport, parsePlanImport, validatePlans, normalizeSettings, defaultSettings } from './data.js'

const plan = {
  id: 'plan-1', name: 'Full body', createdAt: '2026-10-27T10:00:00.000Z',
  exercises: [
    { id: 'warmup-1', type: 'warmup', name: 'Mobility', duration: '5' },
    { id: 'strength-1', type: 'strength', name: 'Squat', sets: '3', reps: '8', rest: '0', weight: '0' },
    { id: 'cardio-1', type: 'cardio', name: 'Run', duration: '20' },
  ],
}

test('export/import preserves all workout types and zero weight/rest with fresh IDs', () => {
  const original = validatePlans([plan])[0]
  const imported = parsePlanImport(JSON.stringify(createExport('form-workout-plans', [original])))[0]
  assert.notEqual(imported.id, original.id)
  assert.equal(imported.name, original.name)
  assert.equal(imported.createdAt, original.createdAt)
  imported.exercises.forEach((exercise, index) => {
    const { id, ...details } = exercise
    const { id: oldId, ...expected } = original.exercises[index]
    assert.notEqual(id, oldId)
    assert.deepEqual(details, expected)
  })
})

test('accepts single plans and legacy plan arrays', () => {
  assert.equal(parsePlanImport(JSON.stringify(plan)).length, 1)
  assert.equal(parsePlanImport(JSON.stringify([plan, plan])).length, 2)
})

test('rejects malformed files, settings exports, unsupported versions and empty plans', () => {
  for (const data of [null, {}, [], { ...plan, exercises: [] }, createExport('form-settings', defaultSettings), { ...createExport('form-workout-plans', [plan]), version: 2 }]) {
    assert.throws(() => parsePlanImport(JSON.stringify(data)))
  }
  assert.throws(() => parsePlanImport('{invalid json'), /not valid JSON/)
})

test('rejects incomplete, negative, non-numeric and fractional count exercise data', () => {
  for (const change of [{ sets: '' }, { sets: 1.5 }, { reps: -1 }, { weight: null }, { weight: true }, { rest: 'abc' }, { type: 'unknown' }, { name: ' ' }]) {
    assert.throws(() => parsePlanImport(JSON.stringify({ ...plan, exercises: [{ ...plan.exercises[1], ...change }] })))
  }
  assert.throws(() => parsePlanImport(JSON.stringify({ ...plan, exercises: [{ type: 'cardio', name: 'Run', duration: 0 }] })))
})

test('settings restore valid values and default invalid values', () => {
  assert.deepEqual(normalizeSettings(null), defaultSettings)
  assert.deepEqual(normalizeSettings({ displayName: ' Alex Smith ', weightUnit: 'lb', monthlyGoal: '20' }), { displayName: 'Alex Smith', weightUnit: 'lb', monthlyGoal: 20 })
  assert.deepEqual(normalizeSettings({ displayName: '', weightUnit: 'oz', monthlyGoal: 0 }), defaultSettings)
  const exported = JSON.parse(JSON.stringify(createExport('form-settings', { ...defaultSettings, monthlyGoal: 24 })))
  assert.equal(exported.type, 'form-settings')
  assert.equal(exported.version, 1)
  assert.equal(normalizeSettings(exported.settings).monthlyGoal, 24)
})
