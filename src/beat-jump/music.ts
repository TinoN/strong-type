import { sound } from '../sound'

// The kick and jump melody keep their own switch; the shared engine's mute and volume also reach them.
export function music(settings: { sound: boolean }) {
  let ctx: AudioContext | null = null
  function tone(hz: number, end: number, amp: number, secs: number, kind: OscillatorType = 'sine', delay = 0) {
    const out = sound.output()
    if (!settings.sound || !ctx || ctx.state === 'closed' || !out) return
    const t = ctx.currentTime + delay,
      osc = ctx.createOscillator(),
      vol = ctx.createGain()
    osc.type = kind
    osc.frequency.setValueAtTime(hz, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + secs)
    vol.gain.setValueAtTime(0.0001, t)
    vol.gain.exponentialRampToValueAtTime(amp, t + 0.009)
    vol.gain.exponentialRampToValueAtTime(0.0001, t + secs)
    osc.connect(vol)
    vol.connect(out)
    osc.start(t)
    osc.stop(t + secs + 0.01)
  }
  function unlock() {
    if (!settings.sound) return
    try {
      if (!ctx) ctx = sound.context() ?? null
      if (ctx?.state === 'suspended')
        ctx.resume().catch(() => {
          ctx = null
        })
    } catch {
      ctx = null
    }
  }
  function kick(n: number) {
    tone(n % 4 === 0 ? 160 : 119, 48, 0.14, 0.16)
    tone(n % 4 === 0 ? 880 : 620, 410, 0.028, 0.063, 'triangle')
  }
  const tune = [330, 392, 494, 587, 659, 587, 494, 392, 294, 370, 440, 587, 740, 659, 587, 784]
  function playNote(num: number) {
    let f = tune[num - 1]!
    tone(f, f, 0.078, 0.24, 'triangle')
    tone(f * 2, f * 2, 0.024, 0.18)
    if (num === 16) {
      tone(988, 988, 0.064, 0.32, 'triangle', 0.1)
      tone(1175, 1175, 0.062, 0.44, 'triangle', 0.19)
    }
  }
  return { unlock, kick, playNote, tone }
}
