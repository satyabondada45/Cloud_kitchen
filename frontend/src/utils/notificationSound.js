let sharedAudioCtx = null

function getAudioContext() {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctx()
    } catch {
      return null
    }
  }
  return sharedAudioCtx
}

/**
 * Unlocks Web Audio silently during a user gesture when allowed by browser policy.
 */
export function unlockNotificationAudio() {
  const ctx = getAudioContext()
  if (!ctx || ctx.state !== 'suspended') return
  ctx.resume().catch(() => {})
}

/**
 * Plays a subtle two-note kitchen chime cleanly, ignoring autoplay restrictions safely.
 */
export async function playNewOrderChime() {
  const ctx = getAudioContext()
  if (!ctx) return false

  try {
    if (ctx.state === 'suspended') {
      await ctx.resume()
    }
    if (ctx.state !== 'running') return false

    const now = ctx.currentTime
    const notes = [
      { freq: 587.33, start: now, duration: 0.16 }, // D5
      { freq: 880.0, start: now + 0.14, duration: 0.24 }, // A5
    ]

    for (const note of notes) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(note.freq, note.start)

      gain.gain.setValueAtTime(0.0001, note.start)
      gain.gain.exponentialRampToValueAtTime(0.09, note.start + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, note.start + note.duration)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(note.start)
      osc.stop(note.start + note.duration + 0.02)
    }

    return true
  } catch {
    return false
  }
}
