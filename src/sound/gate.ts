// Decides what one keystroke sounds like. A scene reports its action on each accepted key and
// its payoff when that key completes something; both arrive within the same input handler, in
// either order, and only one cue may play for that key.

// Fast typing would otherwise stack transients into a buzz, so actions closer than this are dropped.
export const actionGap = 60

export class Gate {
  private action: string | undefined
  private outcome: string | undefined
  private last = -Infinity

  hit(id: string) { this.action = id }
  payoff(id: string) { this.outcome = id }

  // The payoff replaces the key's action, never stacks with it, and is never suppressed.
  take(now: number): { kind: 'action' | 'payoff'; id: string } | undefined {
    const { action, outcome } = this
    this.action = this.outcome = undefined
    if (outcome) {
      this.last = now
      return { kind: 'payoff', id: outcome }
    }
    if (!action || now - this.last < actionGap) return
    this.last = now
    return { kind: 'action', id: action }
  }
}
