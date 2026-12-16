import { useState } from 'react'
import { Bell, BellOff, Plus, X } from 'lucide-react'
import { useStore } from '../store'
import { enableReminders, showReminder, useDeviceReminders, usePermission } from '../notify'
import { isNative } from '../platform'
import { DEFAULT_REMINDER_TIME, isValidTime, reminderTimes, setTimesFor, upcomingReminders } from '../domain/reminders'
import { weekdayName } from '../domain/dates'
import { useT } from '../hooks'

const ORDER = [1, 2, 3, 4, 5, 6, 0]

function DayTimes({ dow }: { dow: number }) {
  const data = useStore((s) => s.data)
  const update = useStore((s) => s.updateSettings)
  const [draft, setDraft] = useState(DEFAULT_REMINDER_TIME)
  const t = useT()
  const day = t(weekdayName(dow))
  const times = reminderTimes(data.settings)[dow]
  const workout = data.templates.find((tpl) => tpl.id === data.weekly[dow])?.name

  const save = (next: string[]) => update({ reminders: setTimesFor(data.settings, dow, next).reminders })

  return (
    <div className="remrow">
      <div className="remday">
        <b>{day}</b>
        <span className="sub">{workout ?? t('Rest')}</span>
      </div>
      <div className="remtimes">
        {times.map((time) => (
          <span key={time} className="timechip num">
            {time}
            <button aria-label={t('Remove {time} reminder on {day}', { time, day })} onClick={() => save(times.filter((x) => x !== time))}>
              <X size={14} />
            </button>
          </span>
        ))}
        <span className="addtime">
          <input type="time" aria-label={t('New reminder time for {day}', { day })} value={draft} onChange={(e) => setDraft(e.target.value)} />
          <button className="btn small" disabled={!isValidTime(draft)} onClick={() => save([...times, draft])} aria-label={t('Add reminder on {day}', { day })}>
            <Plus size={16} />
          </button>
        </span>
      </div>
    </div>
  )
}

export function RemindersCard() {
  const data = useStore((s) => s.data)
  const update = useStore((s) => s.updateSettings)
  const enabled = useDeviceReminders((s) => s.enabled)
  const setEnabled = useDeviceReminders((s) => s.set)
  const [message, setMessage] = useState<string | null>(null)
  const [quick, setQuick] = useState(DEFAULT_REMINDER_TIME)
  const t = useT()

  const next = upcomingReminders(data, new Date(), 14)[0]
  const perm = usePermission(enabled)

  const turnOn = async () => {
    const r = await enableReminders()
    setMessage(r.ok ? (r.note ? t(r.note) : null) : t(r.message))
  }

  const applyToTrainingDays = () => {
    let s = data.settings
    for (let dow = 0; dow < 7; dow++) if (data.weekly[dow]) s = setTimesFor(s, dow, [...reminderTimes(s)[dow], quick])
    update({ reminders: s.reminders })
  }

  return (
    <section className="card stack">
      <div className="row between">
        <h2>{t('Reminders')}</h2>
        {enabled ? (
          <button className="btn small" onClick={() => setEnabled(false)}><BellOff size={16} /> {t('Turn off here')}</button>
        ) : (
          <button className="btn small primary" onClick={() => void turnOn()}><Bell size={16} /> {t('Turn on here')}</button>
        )}
      </div>

      {message && <p className="error" role="alert">{message}</p>}
      {enabled && (perm === 'denied' || perm === 'unsupported') && (
        <p className="error" role="alert">{t('Reminders are on, but this browser is blocking notifications. Allow them in the site settings.')}</p>
      )}
      <p className="sub" aria-live="polite">
        {next
          ? t('Next reminder: {day} at {time} for {workout}.', { day: t(weekdayName(next.at.getDay())), time: next.time, workout: next.workout })
          : t('No upcoming reminders. Add a time on a training day below.')}
      </p>

      <div className="row" style={{ flexWrap: 'wrap' }}>
        <label className="field" style={{ flex: '0 0 auto' }}>
          {t('Same time on all training days')}
          <input type="time" value={quick} onChange={(e) => setQuick(e.target.value)} />
        </label>
        <button className="btn" style={{ alignSelf: 'flex-end' }} disabled={!isValidTime(quick)} onClick={applyToTrainingDays}>{t('Add to training days')}</button>
      </div>

      <div>{ORDER.map((dow) => <DayTimes key={dow} dow={dow} />)}</div>

      <div className="row" style={{ flexWrap: 'wrap' }}>
        <button className="btn" disabled={!enabled || perm !== 'granted'} onClick={() => void showReminder(t('Setly test'), t('Reminders are working on this device.'), '#/', 'setly-test')}>
          {t('Send test notification')}
        </button>
      </div>

      <p className="sub">
        {t('Reminders skip rest days and days you have already finished.')}{' '}
        {isNative
          ? t('They are scheduled on your phone for the next two weeks, so they arrive even when Setly is closed. Open the app now and then to keep them topped up.')
          : t('On the web they appear while Setly is open in a tab or installed app, and shortly after you reopen it if one was missed. The Android app reminds you even when it is closed.')}{' '}
        {t('Turning reminders on is per device; the times sync with your account.')}
      </p>
    </section>
  )
}
