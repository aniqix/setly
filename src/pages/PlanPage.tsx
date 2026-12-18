import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { useStore } from '../store'
import { useT, useToday } from '../hooks'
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
  const t = useT()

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
          <h1>{t('Plan')}</h1>
          <p className="sub">{t('Set your week once. Each day builds itself.')}</p>
        </div>
      </div>

      <h2 className="section-title" style={{ marginTop: 0 }}>{t('Weekly split')}</h2>
      <section className="card">
        {ORDER.map((dow) => (
          <div key={dow} className={`weekrow ${dow === todayDow ? 'today' : ''}`}>
            <b>{t(weekdayName(dow))}</b>
            <select
              aria-label={t('{day} workout', { day: t(weekdayName(dow)) })}
              value={data.weekly[dow] ?? '__rest'}
              onChange={(e) => setWeekly(dow, e.target.value === '__rest' ? null : e.target.value)}
            >
              <option value="__rest">{t('Rest')}</option>
              {data.templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>{tpl.name}</option>
              ))}
            </select>
          </div>
        ))}
      </section>

      <h2 className="section-title">{t('Workouts')}</h2>
      <div className="stack">
        {data.templates.map((tpl) => {
          const isOpen = open === tpl.id
          return (
            <section key={tpl.id} className="card">
              <div className="row">
                <div className="grow">
                  <b>{tpl.name}</b>
                  <p className="sub">{t('{n} exercises', { n: tpl.exerciseIds.length })}</p>
                </div>
                <button className="btn small" onClick={() => setOpen(isOpen ? null : tpl.id)} aria-expanded={isOpen}>
                  {t(isOpen ? 'Done' : 'Edit')}
                </button>
              </div>
              {isOpen && (
                <div className="reveal">
                  <label className="field" style={{ marginTop: 12 }}>
                    {t('Name')}
                    <input type="text" value={tpl.name} onChange={(e) => upsertTemplate({ ...tpl, name: e.target.value })} />
                  </label>
                  <div className="picklist">
                    {data.exercises.map((e) => {
                      const on = tpl.exerciseIds.includes(e.id)
                      return (
                        <label key={e.id} className="pick">
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() =>
                              upsertTemplate({
                                ...tpl,
                                exerciseIds: on ? tpl.exerciseIds.filter((x) => x !== e.id) : [...tpl.exerciseIds, e.id],
                              })
                            }
                          />
                          <span className="grow">{e.name}</span>
                          <span className="tag">{t(e.sets.length === 1 ? '{n} set' : '{n} sets', { n: e.sets.length })}</span>
                        </label>
                      )
                    })}
                    {data.exercises.length === 0 && <p className="sub">{t('Add exercises in the Exercises tab first.')}</p>}
                  </div>
                  <button
                    className="btn small danger"
                    style={{ marginTop: 12 }}
                    onClick={() => {
                      if (confirm(t('Delete "{name}"? Days using it become rest days.', { name: tpl.name }))) deleteTemplate(tpl.id)
                    }}
                  >
                    <Trash2 size={16} /> {t('Delete workout')}
                  </button>
                </div>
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
          <input type="text" placeholder={t('New workout name, e.g. Full body')} value={name} onChange={(e) => setName(e.target.value)} aria-label={t('New workout name')} />
          <button className="btn primary" type="submit"><Plus size={18} /> {t('Add')}</button>
        </form>
      </div>
    </div>
  )
}
