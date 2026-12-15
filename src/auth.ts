import { create } from 'zustand'
import type { Session } from '@supabase/supabase-js'
import { supabase, cloudEnabled } from './supabase'
import { clearLocalData } from './store'
import { startSync, stopSync } from './sync'

const GUEST_KEY = 'repwise:guest'

interface AuthState {
  ready: boolean
  session: Session | null
  guest: boolean
  continueAsGuest: () => void
  signInGoogle: () => Promise<string | null>
  signInEmail: (email: string, password: string) => Promise<string | null>
  signUpEmail: (email: string, password: string) => Promise<string | null>
  signOut: () => Promise<void>
}

export const useAuth = create<AuthState>((set) => ({
  ready: !cloudEnabled,
  session: null,
  guest: localStorage.getItem(GUEST_KEY) === '1',

  continueAsGuest: () => {
    localStorage.setItem(GUEST_KEY, '1')
    set({ guest: true })
  },

  signInGoogle: async () => {
    if (!supabase) return 'Cloud sync is not configured.'
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + window.location.pathname },
    })
    return error?.message ?? null
  },

  signInEmail: async (email, password) => {
    if (!supabase) return 'Cloud sync is not configured.'
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error?.message ?? null
  },

  signUpEmail: async (email, password) => {
    if (!supabase) return 'Cloud sync is not configured.'
    const { data, error } = await supabase.auth.signUp({ email, password })
    if (error) return error.message
    if (!data.session) return 'Check your inbox to confirm your email, then sign in.'
    return null
  },

  signOut: async () => {
    stopSync()
    await supabase?.auth.signOut()
    localStorage.removeItem(GUEST_KEY)
    clearLocalData() // a shared device must not leak one account's data to the next
    set({ session: null, guest: false })
  },
}))

if (supabase) {
  supabase.auth.getSession().then(({ data }) => {
    useAuth.setState({ session: data.session, ready: true })
    if (data.session) startSync(data.session.user.id)
  })
  supabase.auth.onAuthStateChange((event, session) => {
    useAuth.setState({ session, ready: true })
    if (session && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION')) {
      startSync(session.user.id)
    }
  })
}
