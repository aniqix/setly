import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useStore } from '../store'
import { useToday } from '../hooks'
import { dowOf, weekdayName } from '../domain/dates'

const ORDER = [1, 2, 3, 4, 5, 6, 0] // Monday first

export default function PlanPage() {
  const data = useStore((s) => s.data)
  const setWeekly = useStore((s) => s.setWeekly)
  const upsertTemplate = useStore((s) => s.upsertTemplate)
  const deleteTemplate = useStore((s) => s.deleteTemplate)
  const todayDow = dowOf(useToday())
  const [open, setOpen] = useState<string | null>(null)
  const [name, setName] = useState('')

  const addTemplate = () => {
    const n = name.trim()
    if (!n) return
    const id = crypto.randomUUID()
    upsertTemplate({ id, name: n, exerciseIds: [] })
    setName('')
    setOpen(id)
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Plan</h1>
          <p className="sub">Set your week once. Each day builds itself.</p>
        </div>
      </div>

      <h2 className="section-title" style={{ marginTop: 0 }}>Weekly split</h2>
      <section className="card">
        {ORDER.map((dow) => (
          <div key={dow} className={`weekrow ${dow === todayDow ? 'today' : ''}`}>
            <b>{weekdayName(dow)}</b>
            <select
              aria-label={`${weekdayName(dow)} workout`}
              value={data.weekly[dow] ?? '__rest'}
              onChange={(e) => setWeekly(dow, e.target.value === '__rest' ? null : e.target.value)}
            >
              <option value="__rest">Rest</option>
              {data.templates.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
        ))}
      </section>

      <h2 className="section-title">Workouts</h2>
      <div className="stack">
        {data.templates.map((t) => {
          const isOpen = open === t.id
          return (
            <section key={t.id} className="card">
              <div className="row">
                <div className="grow">
                  <b>{t.name}</b>
                  <p className="sub">{t.exerciseIds.length} exercises</p>
                </div>
                <button className="btn small" onClick={() => setOpen(isOpen ? null : t.id)} aria-expanded={isOpen}>
                  {isOpen ? 'Done' : 'Edit'}
                </button>
              </div>
              {isOpen && (
                <>
                  <label className="field" style={{ marginTop: 12 }}>
                    Name
                    <input type="text" value={t.name} onChange={(e) => upsertTemplate({ ...t, name: e.target.value })} />
                  </label>
                  <div className="picklist">
                    {data.exercises.map((e) => {
                      const on = t.exerciseIds.includes(e.id)
                      return (
                        <label key={e.id} className="pick">
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() =>
                              upsertTemplate({
                                ...t,
                                exerciseIds: on ? t.exerciseIds.filter((x) => x !== e.id) : [...t.exerciseIds, e.id],
                              })
                            }
                          />
                          <span className="grow">{e.name}</span>
                          <span className="tag">{e.sets.length} {e.sets.length === 1 ? 'set' : 'sets'}</span>
                        </label>
                      )
                    })}
                    {data.exercises.length === 0 && <p className="sub">Add exercises in the Exercises tab first.</p>}
                  </div>
                  <button
                    className="btn small danger"
                    style={{ marginTop: 12 }}
                    onClick={() => {
                      if (confirm(`Delete "${t.name}"? Days using it become rest days.`)) deleteTemplate(t.id)
                    }}
                  >
                    <Trash2 size={16} /> Delete workout
                  </button>
                </>
              )}
            </section>
          )
        })}

        <form
          className="row"
          onSubmit={(e) => {
            e.preventDefault()
            addTemplate()
          }}
        >
          <input type="text" placeholder="New workout name, e.g. Full body" value={name} onChange={(e) => setName(e.target.value)} aria-label="New workout name" />
          <button className="btn primary" type="submit"><Plus size={18} /> Add</button>
        </form>
      </div>
    </div>
  )
}
