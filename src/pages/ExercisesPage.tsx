import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import { useStore } from '../store'
import type { Exercise, ExerciseType, MuscleGroup } from '../domain/types'
import { Modal } from '../components/Modal'
import { HowToLink } from '../components/HowToLink'
import { GROUP_LABEL, TYPE_LABEL, fmtTarget, fmtWeight } from '../format'

const GROUPS: MuscleGroup[] = ['upper', 'lower', 'core', 'other']

const blank = (): Exercise => ({
  id: crypto.randomUUID(), name: '', type: 'reps', group: 'upper', sets: [10, 10, 10], perSide: false, restSec: 60,
})

export default function ExercisesPage() {
  const data = useStore((s) => s.data)
  const upsert = useStore((s) => s.upsertExercise)
  const remove = useStore((s) => s.deleteExercise)
  const [draft, setDraft] = useState<Exercise | null>(null)
  const unit = data.settings.unit

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Exercises</h1>
          <p className="sub">Your library. Add to workouts in Plan.</p>
        </div>
        <div className="row">
          <Link className="btn" to="/import"><Sparkles size={18} /> Import with AI</Link>
          <button className="btn primary" onClick={() => setDraft(blank())}><Plus size={18} /> New</button>
        </div>
      </div>

      {GROUPS.map((g) => {
        const list = data.exercises.filter((e) => e.group === g)
        if (list.length === 0) return null
        return (
          <section key={g}>
            <h2 className="section-title">{GROUP_LABEL[g]}</h2>
            {list.map((e) => (
              <div key={e.id} className="libitem">
                <div className="grow">
                  <b>{e.name}</b>{' '}
                  {e.perSide && <span className="tag">each side</span>} <HowToLink name={e.name} />
                  <p className="sub num">
                    {TYPE_LABEL[e.type]} · {e.sets.map((n) => fmtTarget(e.type, n)).join(' / ')} · rest {e.restSec}s
                    {e.weightKg ? ` · ${fmtWeight(e.weightKg, unit)}` : ''}
                  </p>
                </div>
                <button className="iconbtn" aria-label={`Edit ${e.name}`} onClick={() => setDraft(structuredClone(e))}><Pencil size={18} /></button>
              </div>
            ))}
          </section>
        )
      })}
      {data.exercises.length === 0 && <div className="card empty">No exercises yet. Add your first one.</div>}

      {draft && (
        <EditExercise
          key={draft.id}
          initial={draft}
          unit={unit}
          isNew={!data.exercises.some((e) => e.id === draft.id)}
          onSave={(e) => { upsert(e); setDraft(null) }}
          onDelete={() => {
            if (confirm(`Delete "${draft.name}"? It is removed from all workouts.`)) { remove(draft.id); setDraft(null) }
          }}
          onClose={() => setDraft(null)}
        />
      )}
    </div>
  )
}

function EditExercise({ initial, unit, isNew, onSave, onDelete, onClose }: {
  initial: Exercise; unit: 'kg' | 'lb'; isNew: boolean
  onSave: (e: Exercise) => void; onDelete: () => void; onClose: () => void
}) {
  const [e, setE] = useState(initial)
  const patch = (p: Partial<Exercise>) => setE((x) => ({ ...x, ...p }))
  const factor = unit === 'kg' ? 1 : 2.20462
  const valid = e.name.trim().length > 0 && e.sets.length > 0 && e.sets.every((n) => n > 0)

  return (
    <Modal title={isNew ? 'New exercise' : 'Edit exercise'} onClose={onClose}>
      <div className="stack">
        <label className="field">Name
          <input type="text" value={e.name} autoFocus onChange={(ev) => patch({ name: ev.target.value })} />
        </label>

        <div className="field">Type
          <div className="seg" role="group" aria-label="Exercise type">
            {(['reps', 'timed', 'weighted'] as ExerciseType[]).map((t) => (
              <button key={t} type="button" aria-pressed={e.type === t} onClick={() => patch({ type: t })}>{TYPE_LABEL[t]}</button>
            ))}
          </div>
        </div>

        <label className="field">Muscle group
          <select value={e.group} onChange={(ev) => patch({ group: ev.target.value as MuscleGroup })}>
            {GROUPS.map((g) => <option key={g} value={g}>{GROUP_LABEL[g]}</option>)}
          </select>
        </label>

        <div className="field">Sets ({e.type === 'timed' ? 'seconds' : 'reps'} per set)
          <div>
            {e.sets.map((n, i) => (
              <div className="setrow" key={i}>
                <span>Set {i + 1}</span>
                <input type="number" min={1} inputMode="numeric" aria-label={`Set ${i + 1} target`} value={n || ''}
                  onChange={(ev) => patch({ sets: e.sets.map((x, j) => (j === i ? Number(ev.target.value) : x)) })} />
                <button type="button" className="iconbtn" aria-label={`Remove set ${i + 1}`}
                  onClick={() => patch({ sets: e.sets.filter((_, j) => j !== i) })}><Trash2 size={16} /></button>
              </div>
            ))}
            <button type="button" className="btn small" onClick={() => patch({ sets: [...e.sets, e.sets.at(-1) ?? 10] })}>
              <Plus size={16} /> Add set
            </button>
          </div>
        </div>

        <label className="row" style={{ gap: 10 }}>
          <input type="checkbox" style={{ width: 20, height: 20, accentColor: 'var(--accent)' }} checked={e.perSide} onChange={(ev) => patch({ perSide: ev.target.checked })} />
          Done on each side (left, then right)
        </label>

        <label className="field">Rest between sets (seconds)
          <input type="number" min={0} inputMode="numeric" value={e.restSec} onChange={(ev) => patch({ restSec: Math.max(0, Number(ev.target.value)) })} />
        </label>

        {e.type === 'weighted' && (
          <label className="field">Weight ({unit}, optional)
            <input type="number" min={0} step="0.5" inputMode="decimal"
              value={e.weightKg ? +(e.weightKg * factor).toFixed(1) : ''}
              onChange={(ev) => patch({ weightKg: ev.target.value ? Number(ev.target.value) / factor : undefined })} />
          </label>
        )}

        <div className="row between">
          {!isNew ? <button className="btn danger" onClick={onDelete}><Trash2 size={16} /> Delete</button> : <span />}
          <button className="btn primary" disabled={!valid} onClick={() => onSave({ ...e, name: e.name.trim() })}>Save</button>
        </div>
      </div>
    </Modal>
  )
}
