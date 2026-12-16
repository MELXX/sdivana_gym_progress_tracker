import { useCallback, useEffect, useRef, useState } from 'react'
import { Activity, ArrowRight, ArrowUpRight, Bell, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Download, Dumbbell, Flame, Footprints, MoreHorizontal, Pencil, Plus, Settings2, Target, TrendingUp, Trophy, Upload, Weight, Zap, X, Trash2 } from 'lucide-react'
import { PLANS_KEY, SETTINGS_KEY, defaultSettings, validatePlans, parsePlanImport, normalizeSettings, createExport, downloadJson } from './data'
import { WORKOUTS_KEY, emptyWorkoutState, startWorkoutSession, updateWorkoutExercise, restoreWorkoutState } from './workout'
import WorkoutDialog from './WorkoutDialog'

const emptyExercise = () => ({ id: crypto.randomUUID(), type: 'strength', name: '', sets: '', reps: '', rest: '', weight: '', duration: '' })

function WorkoutPlanDialog({ onClose, onSave, weightUnit, initialPlan }) {
  const displayWeight = (weight) => weightUnit === 'lb' ? String(Number(weight) * 2.2046226218) : String(weight)
  const [name, setName] = useState(initialPlan?.name || '')
  const [exercises, setExercises] = useState(() => initialPlan ? initialPlan.exercises.map((exercise) => ({ ...exercise, weight: exercise.type === 'strength' ? displayWeight(exercise.weight) : exercise.weight })) : [emptyExercise()])
  const [error, setError] = useState('')

  useEffect(() => {
    const closeOnEscape = (event) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  const updateExercise = (id, key, value) => setExercises((items) => items.map((item) => item.id === id ? { ...item, [key]: value } : item))
  const handleSubmit = (event) => {
    event.preventDefault()
    if (!name.trim()) return setError('Add a name for your workout plan.')
    if (!exercises.length || exercises.some((exercise) => !exercise.name.trim())) return setError('Give every exercise a name before saving.')
    if (exercises.some((exercise) => exercise.type === 'strength' && (!exercise.sets || !exercise.reps || !exercise.rest || !exercise.weight))) return setError('Complete sets, reps, rest, and working weight for each strength exercise.')
    if (exercises.some((exercise) => exercise.type !== 'strength' && !exercise.duration)) return setError('Add a duration for every warm-up and cardio exercise.')
    try {
      const plan = validatePlans([{
        id: initialPlan?.id || crypto.randomUUID(), name: name.trim(),
        exercises: exercises.map((exercise) => {
          const original = initialPlan?.exercises.find((item) => item.id === exercise.id)
          const weight = original?.type === 'strength' && exercise.weight === displayWeight(original.weight) ? original.weight :
            exercise.type === 'strength' && weightUnit === 'lb' ? String(Number(exercise.weight) / 2.2046226218) : exercise.weight
          return { ...exercise, weight }
        }),
        createdAt: initialPlan?.createdAt || new Date().toISOString(),
      }])[0]
      onSave(plan)
    } catch (error) { setError(error.message) }
  }

  return (
    <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="plan-dialog" role="dialog" aria-modal="true" aria-labelledby="plan-dialog-title">
        <header className="dialog-header"><div><div className="panel-kicker">MAKE IT YOURS</div><h2 id="plan-dialog-title">{initialPlan ? 'Edit workout plan' : 'Create a workout plan'}</h2><p>{initialPlan ? 'Update your plan name, exercises, and training targets.' : 'Build a plan with warm-ups, cardio, and strength work.'}</p></div><button type="button" className="dialog-close" onClick={onClose} aria-label="Close plan builder"><X size={19} /></button></header>
        <form onSubmit={handleSubmit}>
          <label className="field-label plan-name-field">Plan name<input autoFocus maxLength={60} placeholder="e.g. Upper body strength" value={name} onChange={(event) => setName(event.target.value)} /></label>
          <div className="exercise-section-heading"><div><h3>Exercises</h3><span>Add each movement in the order you’ll do it.</span></div><span className="exercise-count">{exercises.length} {exercises.length === 1 ? 'exercise' : 'exercises'}</span></div>
          <div className="exercise-list">{exercises.map((exercise, index) => <article className="exercise-editor" key={exercise.id}>
            <div className="exercise-editor-top"><span className="exercise-index">{String(index + 1).padStart(2, '0')}</span><label className="field-label type-field">Exercise type<select value={exercise.type} onChange={(event) => updateExercise(exercise.id, 'type', event.target.value)}><option value="warmup">Warm-up</option><option value="cardio">Cardio</option><option value="strength">Strength</option></select></label><button type="button" className="remove-exercise" aria-label={`Remove exercise ${index + 1}`} disabled={exercises.length === 1} onClick={() => setExercises((items) => items.filter((item) => item.id !== exercise.id))}><Trash2 size={15} /></button></div>
            <label className="field-label">{exercise.type === 'strength' ? 'Exercise name' : exercise.type === 'warmup' ? 'Warm-up name' : 'Cardio name'}<input maxLength={80} placeholder={exercise.type === 'strength' ? 'e.g. Barbell bench press' : exercise.type === 'warmup' ? 'e.g. Shoulder mobility' : 'e.g. Incline treadmill walk'} value={exercise.name} onChange={(event) => updateExercise(exercise.id, 'name', event.target.value)} /></label>
            {exercise.type === 'strength' ? <div className="exercise-fields"><label className="field-label">Sets<input type="number" min="1" max="99" placeholder="4" value={exercise.sets} onChange={(event) => updateExercise(exercise.id, 'sets', event.target.value)} /></label><label className="field-label">Reps<input type="number" min="1" max="999" placeholder="8" value={exercise.reps} onChange={(event) => updateExercise(exercise.id, 'reps', event.target.value)} /></label><label className="field-label">Rest (sec)<input type="number" min="0" max="3600" step="any" placeholder="90" value={exercise.rest} onChange={(event) => updateExercise(exercise.id, 'rest', event.target.value)} /></label><label className="field-label">Working weight ({weightUnit})<input type="number" min="0" step="any" placeholder="40" value={exercise.weight} onChange={(event) => updateExercise(exercise.id, 'weight', event.target.value)} /></label></div> : <label className="field-label duration-field">Duration (min)<input type="number" min="1" max="600" step="any" placeholder={exercise.type === 'warmup' ? '8' : '20'} value={exercise.duration} onChange={(event) => updateExercise(exercise.id, 'duration', event.target.value)} /></label>}
          </article>)}</div>
          <button className="add-exercise" type="button" onClick={() => setExercises((items) => [...items, emptyExercise()])}><Plus size={15} /> Add exercise</button>
          {error && <p className="form-error" role="alert">{error}</p>}
          <footer className="dialog-footer"><button type="button" className="button button-secondary" onClick={onClose}>Cancel</button><button type="submit" className="button button-primary"><Check size={15} /> {initialPlan ? 'Save changes' : 'Save workout plan'}</button></footer>
        </form>
      </section>
    </div>
  )
}

function App() {
  const [plans, setPlans] = useState(() => {
    try { return validatePlans(JSON.parse(localStorage.getItem(PLANS_KEY) || '[]')) } catch { return [] }
  })
  const [settings, setSettings] = useState(() => {
    try { return normalizeSettings(JSON.parse(localStorage.getItem(SETTINGS_KEY))) } catch { return defaultSettings }
  })
  const [notice, setNotice] = useState(null)
  const [workouts, setWorkouts] = useState(() => {
    try { return restoreWorkoutState(JSON.parse(localStorage.getItem(WORKOUTS_KEY))) } catch { return emptyWorkoutState }
  })
  const [viewedWorkoutId, setViewedWorkoutId] = useState(null)
  const [workoutError, setWorkoutError] = useState('')
  const closeWorkout = useCallback(() => { setViewedWorkoutId(null); setWorkoutError('') }, [])
  const viewedWorkout = workouts.active?.id === viewedWorkoutId ? workouts.active : workouts.history.find((workout) => workout.id === viewedWorkoutId)
  const [settingsStatus, setSettingsStatus] = useState('Changes save automatically in this browser.')
  const [isImporting, setImporting] = useState(false)
  const importInput = useRef(null)
  const [isPlanDialogOpen, setPlanDialogOpen] = useState(false)
  const [editingPlan, setEditingPlan] = useState(null)
  const closePlanDialog = () => { setPlanDialogOpen(false); setEditingPlan(null) }
  const editPlan = (plan) => { setEditingPlan(plan); setPlanDialogOpen(true) }
  const initials = settings.displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  const formatWeight = (kg) => Number((Number(kg) * (settings.weightUnit === 'lb' ? 2.2046226218 : 1)).toFixed(2))

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
      setSettingsStatus('Settings saved in this browser.')
    } catch { setSettingsStatus('Could not save settings in this browser. You can still export them as JSON.') }
  }, [settings])

  const persistPlans = (updatedPlans) => {
    try { localStorage.setItem(PLANS_KEY, JSON.stringify(updatedPlans)) }
    catch { throw new Error('Could not save plans in this browser. Check browser storage and try again.') }
    setPlans(updatedPlans)
  }

  const savePlan = (plan) => {
    persistPlans(editingPlan ? plans.map((item) => item.id === plan.id ? plan : item) : [plan, ...plans])
    closePlanDialog()
    setNotice({ message: editingPlan ? 'Workout plan updated.' : 'Workout plan saved.' })
  }

  const persistWorkouts = (next) => {
    try { localStorage.setItem(WORKOUTS_KEY, JSON.stringify(next)) }
    catch { throw new Error('Could not save workout progress. Check browser storage and try again.') }
    setWorkouts(next)
  }

  const startWorkout = (plan) => {
    if (workouts.active) { setViewedWorkoutId(workouts.active.id); return }
    try {
      const session = startWorkoutSession(plan)
      persistWorkouts({ ...workouts, active: session })
      setWorkoutError('')
      setViewedWorkoutId(session.id)
    } catch (error) { setNotice({ error: true, message: error.message }) }
  }

  const updateWorkout = (exerciseId, status) => {
    if (!workouts.active) return
    try {
      const updated = updateWorkoutExercise(workouts.active, exerciseId, status)
      persistWorkouts(updated.endedAt ? { active: null, history: [updated, ...workouts.history] } : { ...workouts, active: updated })
      setWorkoutError('')
    } catch (error) { setWorkoutError(error.message) }
  }

  const importPlans = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setImporting(true)
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('Choose a JSON file smaller than 5 MB.')
      const imported = parsePlanImport(await file.text())
      // Read the latest saved plans in case a new plan was saved while the file was loading.
      const existing = validatePlans(JSON.parse(localStorage.getItem(PLANS_KEY) || '[]'))
      persistPlans([...imported, ...existing])
      setNotice({ message: `Imported ${imported.length} workout ${imported.length === 1 ? 'plan' : 'plans'}.` })
    } catch (error) { setNotice({ error: true, message: error.message }) }
    finally { setImporting(false) }
  }

  const exportData = (type, value, filename) => {
    try {
      downloadJson(filename, createExport(type, value))
      setNotice({ message: 'JSON export downloaded.' })
    } catch { setNotice({ error: true, message: 'Could not download the JSON file. Please try again.' }) }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#plans" aria-label="Form home"><span className="brand-mark"><Activity size={18} strokeWidth={2.7} /></span><span>form<span className="brand-period">.</span></span></a>
        <div className="workspace-label">YOUR PLANS</div>
        <button className="plan-card" type="button" onClick={() => setPlanDialogOpen(true)} aria-label="Create a workout plan">
          <div className="plan-card-top"><span className="plan-icon"><Plus size={17} fill="currentColor" /></span></div>
          <div className="plan-name">New workout plan</div>
          <div className="plan-sub">Create a custom routine</div>
        </button>
        <div className="sidebar-divider" />
        <div className="workspace-label">SETTINGS</div>
        <a className="nav-item" href="#settings"><Settings2 size={17} /> Settings</a>
        <div className="sidebar-bottom">
          <div className="user-card"><div className="avatar">{initials}</div><div className="user-info"><strong>{settings.displayName}</strong><span>Pro member</span></div><ChevronDown size={15} className="user-chevron" /></div>
        </div>
      </aside>

      <main className="main-content" id="plans">
        <header className="topbar"><div className="breadcrumb">Workspace <ChevronRight size={14} /> <strong>Workout Plans</strong></div><div className="top-actions"><button className="top-avatar">{initials}</button></div></header>

        <div className="page-wrap">
          {notice && <div className={`data-notice ${notice.error ? 'error' : ''}`} role={notice.error ? 'alert' : 'status'}><span>{notice.message}</span><button className="more-button" aria-label="Dismiss message" onClick={() => setNotice(null)}><X size={15} /></button></div>}

          <section className="panel saved-plans-panel" id="plans">
            <div className="sessions-header"><div><div className="panel-kicker">BUILT BY YOU</div><h2>Your workout plans</h2></div><div className="data-actions">
              <input ref={importInput} type="file" accept=".json,application/json" hidden aria-label="Import workout plans JSON" onChange={importPlans} />
              <button className="button button-secondary compact-add" disabled={isImporting} onClick={() => importInput.current.click()}><Upload size={14} /> {isImporting ? 'Importing…' : 'Import JSON'}</button>
              <button className="button button-secondary compact-add" disabled={!plans.length} onClick={() => exportData('form-workout-plans', plans, 'form-workout-plans.json')}><Download size={14} /> Export all</button>
              <button className="button button-secondary compact-add" onClick={() => setPlanDialogOpen(true)}><Plus size={14} /> New plan</button>
            </div></div>
            <p className="panel-description">Import a single plan or a collection. Imported plans are added to your saved plans. JSON weights are stored in kilograms.</p>
            {workouts.active && <div className="active-workout-banner"><div><strong>{workouts.active.name}</strong><span>Workout in progress · {workouts.active.exercises.filter((exercise) => exercise.status !== 'pending').length} of {workouts.active.exercises.length} exercises updated</span></div><button className="button button-orange" onClick={() => setViewedWorkoutId(workouts.active.id)}>view work out</button></div>}
            {plans.length ? <div className="saved-plan-list">{plans.map((plan, index) => <div className="plan-entry" key={plan.id}><details className="saved-plan" open={index === 0}>
              <summary><span className="saved-plan-name">{plan.name}</span><span className="saved-plan-count">{plan.exercises.length} {plan.exercises.length === 1 ? 'exercise' : 'exercises'}</span><ChevronDown size={15} /></summary>
              <ul>{plan.exercises.map((exercise) => <li key={exercise.id}><span className={`exercise-type-dot ${exercise.type}`} /><strong>{exercise.name}</strong><span className="saved-exercise-details">{exercise.type === 'strength' ? `${exercise.sets} sets \u00d7 ${exercise.reps} reps \u00b7 ${formatWeight(exercise.weight)} ${settings.weightUnit} \u00b7 ${exercise.rest}s rest` : `${exercise.type === 'warmup' ? 'Warm-up' : 'Cardio'} \u00b7 ${exercise.duration} min`}</span></li>)}</ul>
              <div className="saved-plan-actions"><button className="button button-secondary compact-add" aria-label={`Edit ${plan.name}`} onClick={() => editPlan(plan)}><Pencil size={14} /> Edit plan</button><button className="button button-secondary compact-add" aria-label={`Export ${plan.name} as JSON`} onClick={() => exportData('form-workout-plans', [plan], `${plan.name.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').slice(0, 60) || 'workout-plan'}.json`)}><Download size={14} /> Export plan</button></div>
            </details><div className="plan-workout-actions"><button className="button button-orange" disabled={Boolean(workouts.active && workouts.active.planId !== plan.id)} onClick={() => workouts.active?.planId === plan.id ? setViewedWorkoutId(workouts.active.id) : startWorkout(plan)}>{workouts.active?.planId === plan.id ? 'view work out' : 'start work out'}</button></div></div>)}</div> : <p className="plans-empty">No plans yet. Create a workout plan or import one from a JSON file.</p>}
          </section>

          <section className="panel settings-panel" id="settings">
            <div className="sessions-header"><div><div className="panel-kicker">MAKE IT PERSONAL</div><h2>Settings</h2></div><button className="button button-secondary compact-add" onClick={() => exportData('form-settings', settings, 'form-settings.json')}><Download size={14} /> Export settings JSON</button></div>
            <div className="settings-fields">
              <label className="field-label">Display name<input maxLength={60} defaultValue={settings.displayName} onBlur={(event) => { const displayName = event.target.value.trim(); if (displayName) setSettings((current) => ({ ...current, displayName })); event.target.value = displayName || settings.displayName }} /></label>
              <label className="field-label">Weight unit<select value={settings.weightUnit} onChange={(event) => setSettings((current) => ({ ...current, weightUnit: event.target.value }))}><option value="kg">Kilograms (kg)</option><option value="lb">Pounds (lb)</option></select></label>
              <label className="field-label">Monthly workout goal<input type="number" min="1" max="100" step="1" defaultValue={settings.monthlyGoal} onBlur={(event) => { const goal = Number(event.target.value); if (Number.isInteger(goal) && goal >= 1 && goal <= 100) setSettings((current) => ({ ...current, monthlyGoal: goal })); else event.target.value = settings.monthlyGoal }} /></label>
            </div>
            <p className="panel-description" role="status">{settingsStatus}</p>
          </section>
          <footer className="page-footer"><span>Built on consistency <span className="footer-heart">♥</span></span><span>FORM TRAINING · 2026</span></footer>
        </div>
      </main>
      {isPlanDialogOpen && <WorkoutPlanDialog key={editingPlan?.id || 'new-plan'} onClose={closePlanDialog} onSave={savePlan} weightUnit={settings.weightUnit} initialPlan={editingPlan} />}
      {viewedWorkout && <WorkoutDialog workout={viewedWorkout} weightUnit={settings.weightUnit} onClose={closeWorkout} onUpdate={updateWorkout} error={workoutError} />}
    </div>
  )
}

export default App
