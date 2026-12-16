import { useState } from 'react'
import { useAuth } from '../auth'
import { useT } from '../hooks'

export default function LoginPage() {
  const { signInGoogle, signInEmail, signUpEmail, continueAsGuest } = useAuth()
  const t = useT()
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setMsg(await (mode === 'in' ? signInEmail : signUpEmail)(email.trim(), password))
    setBusy(false)
  }

  return (
    <main className="login">
      <div className="card">
        <div className="brand" style={{ padding: 0 }}>
          <span className="brand-mark" aria-hidden>S</span> Setly
        </div>
        <p className="sub">{t('Your workouts plan themselves. Sign in to keep them in sync across your devices.')}</p>

        <button className="btn primary" onClick={async () => setMsg(await signInGoogle())}>{t('Continue with Google')}</button>
        <div className="divider">{t('or use email')}</div>

        <form className="stack" onSubmit={submit}>
          <label className="field">{t('Email')}
            <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label className="field">{t('Password')}
            <input type="password" required minLength={6} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          {msg && <p className="error" role="alert">{msg}</p>}
          <button className="btn" type="submit" disabled={busy}>{t(mode === 'in' ? 'Sign in' : 'Create account')}</button>
        </form>
        <button className="btn small ghost" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setMsg(null) }}>
          {t(mode === 'in' ? 'New here? Create an account' : 'Have an account? Sign in')}
        </button>
        <button className="btn small ghost" onClick={continueAsGuest}>{t('Use on this device only')}</button>
      </div>
    </main>
  )
}
