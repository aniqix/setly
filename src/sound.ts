let ctx: AudioContext | null = null

type AudioCtor = typeof AudioContext

/** Browsers only allow audio after a tap, so call this from a click handler. */
export function unlockAudio() {
  try {
    const Ctor: AudioCtor | undefined =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext
    if (!Ctor) return
    ctx ??= new Ctor()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch {
    /* no audio available */
  }
}

function tone(freq: number, start: number, dur: number, gain = 0.25) {
  if (!ctx) return
  const t = ctx.currentTime + start
  const osc = ctx.createOscillator()
  const amp = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.value = freq
  amp.gain.setValueAtTime(0.0001, t)
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.015)
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  osc.connect(amp).connect(ctx.destination)
  osc.start(t)
  osc.stop(t + dur + 0.05)
}

/** Timer finished: a two-note bell. */
export function bell() {
  tone(880, 0, 1.1)
  tone(1760, 0, 0.7, 0.08)
  tone(1318, 0.35, 1.2)
}

/** Last-seconds countdown tick. */
export function beep() {
  tone(660, 0, 0.12, 0.2)
}

export function buzz(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* unsupported */
  }
}
