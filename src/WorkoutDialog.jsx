import { useEffect, useRef } from 'react'
import { Check, Dumbbell, X } from 'lucide-react'

export default function WorkoutDialog({ workout, weightUnit, onClose, onUpdate, error }) {
  const dialog = useRef(null)
  const completed = workout.exercises.filter((exercise) => exercise.status === 'complete').length
  const skipped = workout.exercises.filter((exercise) => exercise.status === 'skipped').length
  const updated = completed + skipped
  const ended = Boolean(workout.endedAt)

  useEffect(() => {
    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.current.querySelector('button')?.focus()
    const handleKey = (event) => {
      if (event.key === 'Escape') onClose()
      if (event.key !== 'Tab') return
      const buttons = [...dialog.current.querySelectorAll('button:not(:disabled)')]
      const first = buttons[0]
      const last = buttons[buttons.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', handleKey)
    return () => {
      window.removeEventListener('keydown', handleKey)
      document.body.style.overflow = previousOverflow
      previousFocus?.focus()
    }
  }, [onClose])

  const exerciseDetails = (exercise) => exercise.type === 'strength' ?
    `${exercise.sets} sets × ${exercise.reps} reps · ${Number((Number(exercise.weight) * (weightUnit === 'lb' ? 2.2046226218 : 1)).toFixed(2))} ${weightUnit} · ${exercise.rest}s rest` :
    `${exercise.type === 'warmup' ? 'Warm-up' : 'Cardio'} · ${exercise.duration} min`

  return <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <section ref={dialog} className="plan-dialog workout-dialog" role="dialog" aria-modal="true" aria-labelledby="workout-dialog-title">
      <header className="dialog-header"><div><div className="panel-kicker">{ended ? 'WORKOUT ENDED' : 'WORKOUT IN PROGRESS'}</div><h2 id="workout-dialog-title">{workout.name}</h2><p>{ended ? 'Every exercise has been completed or skipped.' : 'Tick each exercise when complete, or use × to skip it.'}</p></div><button className="dialog-close" onClick={onClose} aria-label="Close workout"><X size={19} /></button></header>
      <div className="workout-progress-heading" role="status"><strong>{ended ? 'Workout finished' : `${updated} of ${workout.exercises.length} exercises updated`}</strong><span>{completed} complete · {skipped} skipped</span></div>
      <div className="workout-progress-track" role="progressbar" aria-label="Exercises updated" aria-valuemin={0} aria-valuemax={workout.exercises.length} aria-valuenow={updated}><i style={{ width: `${updated / workout.exercises.length * 100}%` }} /></div>
      <ul className="workout-checklist">{workout.exercises.map((exercise, index) => <li className={`workout-task ${exercise.status}`} key={exercise.id}>
        <span className="exercise-index">{exercise.status === 'complete' ? <Check size={15} /> : exercise.status === 'skipped' ? <X size={15} /> : String(index + 1).padStart(2, '0')}</span>
        <div className="workout-task-info"><strong>{exercise.name}</strong><span>{exerciseDetails(exercise)}</span><small>{exercise.status === 'complete' ? 'Complete' : exercise.status === 'skipped' ? 'Skipped' : 'To do'}</small></div>
        <div className="workout-task-actions">
          <button className="workout-tick" disabled={ended} aria-label={`Complete ${exercise.name}`} aria-pressed={exercise.status === 'complete'} title="Mark complete" onClick={() => onUpdate(exercise.id, 'complete')}><Check size={19} /></button>
          <button className="workout-skip" disabled={ended} aria-label={`Skip ${exercise.name}`} aria-pressed={exercise.status === 'skipped'} title="Skip exercise" onClick={() => onUpdate(exercise.id, 'skipped')}><X size={19} /></button>
        </div>
      </li>)}</ul>
      {error && <p className="form-error" role="alert">{error}</p>}
      {ended && <div className="workout-finished" role="status"><Dumbbell size={19} /><div><strong>Workout ended automatically</strong><p>{completed} complete and {skipped} skipped. Your workout has been saved.</p></div></div>}
      <footer className="dialog-footer"><button className="button button-secondary" onClick={onClose}>{ended ? 'Done' : 'Close — keep workout in progress'}</button></footer>
    </section>
  </div>
}
