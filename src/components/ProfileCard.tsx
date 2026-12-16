import { useStore } from '../store'
import { GENDERS, PROFILE_LIMITS, hasProfileData } from '../domain/profile'
import type { Gender, Profile } from '../domain/types'

const LB = 2.20462

export function ProfileCard() {
  const settings = useStore((s) => s.data.settings)
  const update = useStore((s) => s.updateSettings)
  const p: Profile = settings.profile ?? {}
  const unit = settings.unit
  const patch = (next: Partial<Profile>) => update({ profile: { ...p, ...next } })
  const num = (v: string) => (v === '' ? undefined : Number(v))

  return (
    <section className="card stack" id="profile">
      <div>
        <h2>About you <span className="tag">optional</span></h2>
        <p className="sub" style={{ marginTop: 4 }}>
          Nothing here is required or shown to anyone. It is only added to the AI prompt if you tick "Include my details"
          when you copy it, so the chatbot can suggest suitable exercises. It syncs with your account.
        </p>
      </div>

      <div className="grid2">
        <label className="field">Age
          <input type="number" inputMode="numeric" min={PROFILE_LIMITS.age[0]} max={PROFILE_LIMITS.age[1]} value={p.age ?? ''} onChange={(e) => patch({ age: num(e.target.value) })} />
        </label>
        <label className="field">Gender
          <select value={p.gender ?? ''} onChange={(e) => patch({ gender: (e.target.value || undefined) as Gender | undefined })}>
            <option value="">Prefer not to say</option>
            {GENDERS.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
          </select>
        </label>
        <label className="field">Height (cm)
          <input type="number" inputMode="numeric" min={PROFILE_LIMITS.heightCm[0]} max={PROFILE_LIMITS.heightCm[1]} value={p.heightCm ?? ''} onChange={(e) => patch({ heightCm: num(e.target.value) })} />
        </label>
        <label className="field">Weight ({unit})
          <input
            type="number" inputMode="decimal" step="0.1"
            value={p.weightKg ? +(p.weightKg * (unit === 'kg' ? 1 : LB)).toFixed(1) : ''}
            onChange={(e) => {
              const v = num(e.target.value)
              patch({ weightKg: v === undefined ? undefined : v / (unit === 'kg' ? 1 : LB) })
            }}
          />
        </label>
      </div>

      <label className="field">Injuries, limits or equipment (up to {PROFILE_LIMITS.notes} characters)
        <textarea
          className="code" rows={3} maxLength={PROFILE_LIMITS.notes} style={{ fontFamily: 'inherit', fontSize: 16 }}
          placeholder="For example: sore left knee, no pull-up bar, 20 minutes max"
          value={p.notes ?? ''} onChange={(e) => patch({ notes: e.target.value })}
        />
      </label>

      {hasProfileData(p) && (
        <div>
          <button className="btn small danger" onClick={() => update({ profile: { bannerDismissed: true } })}>Clear my details</button>
        </div>
      )}
    </section>
  )
}
