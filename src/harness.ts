import { board } from './board'
import { referenceText } from './exercise'
import type { RunSummaryV1 } from './run'
import { goalStatus, InvalidProgress, type Progress, type ProgressRules } from './progress'
import { saves } from './save'

// Diagnostic thresholds exercise the plumbing only, not gameplay policy.
const rules: ProgressRules = {
  rulesVersion: 'diagnostic-2', previousVersions: ['diagnostic-1'],
  goal: { metric: 'matching', target: 10 },
  achievements: [{ id: 'check-1', metric: 'runs', target: 1 }], retiredIds: ['check-0'],
}

export function mount(main: HTMLElement) {
  if (new URLSearchParams(location.search).get('level') === 'rhythm-duel') {
    void import('./rhythm-duel').then(({ mount }) => mount(main, detail => {
      main.dispatchEvent(new CustomEvent('rhythm-duel:complete', { detail, bubbles: true }))
    }))
    return
  }
  main.innerHTML = `
    <h1>Local input check</h1>
    <p>Enter a reference, then type it in the second field. Finish clears both fields and shows a run summary without the text.</p>
    <p><label>Reference <input id="reference" autocomplete="off" spellcheck="false" disabled></label></p>
    <p><label>Typing <input id="typing" autocomplete="off" spellcheck="false" disabled></label></p>
    <button id="finish" disabled>Finish</button>
    <button id="retry" disabled>Retry last save</button>
    <pre aria-live="polite"></pre>
    <h2>Private progress check</h2>
    <p id="totals"></p>
    <p role="status">Checking local storage…</p>
    <p>Storage can be temporary. Clearing site data or ending private browsing can erase progress. Anyone with a backup can read it.</p>
    <fieldset disabled>
      <legend>Local backup</legend>
      <button id="export">Export progress</button>
      <button id="reset">Reset progress</button>
      <p><label>Restore from file <input type="file" accept=".json" id="restore"></label></p>
    </fieldset>
    <section></section>`
  const input = (id: string) => main.querySelector<HTMLInputElement>('#' + id)!
  const reference = input('reference')
  const typing = input('typing')
  const restore = input('restore')
  const finish = main.querySelector<HTMLButtonElement>('#finish')!
  const retry = main.querySelector<HTMLButtonElement>('#retry')!
  const backup = main.querySelector('fieldset')!
  const output = main.querySelector('pre')!
  const totals = main.querySelector<HTMLElement>('#totals')!
  const status = main.querySelector<HTMLElement>('[role=status]')!
  const ranking = board(main.querySelector('section')!)
  let ticket: string | undefined
  let submitting = false
  const save = saves(rules)
  let start: number | undefined
  let pending: Promise<string | null>
  let last: RunSummaryV1 | undefined

  function show(progress: Progress, message: string) {
    const { metric, value, target, reached } = goalStatus(progress, rules)
    totals.textContent = `Runs: ${progress.runs} · ${metric}: ${value}/${target}${reached ? ' (reached)' : ''} · Unlocks: ${progress.unlocked.join(', ') || 'none'}`
    status.textContent = message
  }

  async function perform(action: () => Promise<void>, savingRun = false) {
    ranking.rank.disabled = backup.disabled = reference.disabled = retry.disabled = finish.disabled = typing.disabled = true
    try {
      await action()
    } catch (error) {
      status.textContent = error instanceof InvalidProgress
        ? 'Invalid or incompatible progress. Nothing changed.'
        : savingRun
          ? 'Run not saved. Retry before typing again or reloading. You can still practice.'
          : 'Storage unavailable. Changes not saved. You can still practice.'
    } finally {
      ranking.rank.disabled = submitting
      reference.disabled = backup.disabled = !!ticket
      typing.disabled = !reference.value
      retry.disabled = !!ticket || !last
    }
  }

  function clearRun() {
    last = undefined
    output.textContent = ''
    reference.value = typing.value = ''
  }

  ranking.rank.onclick = () => {
    if (ticket) {
      ticket = undefined
      ranking.rank.textContent = 'Rank one run'
      ranking.rank.disabled = reference.disabled = backup.disabled = start !== undefined
      retry.disabled = start !== undefined || !last
      ranking.cancel()
      return
    }
    void perform(async () => {
      ticket = await ranking.start()
      if (!ticket) return
      reference.value = referenceText
      ranking.rank.textContent = 'Cancel ranking'
    }).then(() => typing.focus())
  }
  reference.oninput = () => {
    typing.disabled = !reference.value
  }
  typing.oninput = () => {
    if (start === undefined) {
      ranking.rank.disabled = !ticket
      status.textContent = 'Run in progress. Checking local storage…'
      start = performance.now()
      backup.disabled = retry.disabled = reference.disabled = true
      pending = save.begin().then(id => {
        status.textContent = 'Ready to save locally on Finish.'
        return id
      }).catch(() => {
        status.textContent = 'Storage unavailable. This run will not be saved locally.'
        return null
      })
    }
    finish.disabled = !typing.value
  }
  async function commit(summary: RunSummaryV1) {
    const { progress, applied, earned } = await save.complete(summary)
    show(progress, !applied ? 'Already saved or no longer pending. Nothing added.' :
      earned.length ? `Saved locally. New unlock: ${earned.join(', ')}.` : 'Saved locally.')
  }
  retry.onclick = () => perform(() => commit(last!), true)
  finish.onclick = () => {
    if (start === undefined) return
    // Count final code points only; clear input before waiting for storage.
    const expected = Array.from(reference.value)
    const entered = Array.from(typing.value)
    const counts = {
      entered: entered.length,
      matching: entered.filter((unit, index) => unit === expected[index]).length,
      elapsedMs: Math.round(performance.now() - start),
    }
    start = undefined
    if (ticket) {
      submitting = true
      void ranking.finish(ticket, counts).finally(() => {
        submitting = false
        ranking.rank.disabled = reference.disabled
      })
      ticket = undefined
      ranking.rank.textContent = 'Rank one run'
    }
    clearRun()
    void perform(async () => {
      const id = await pending
      const summary: RunSummaryV1 = {
        version: 1, localRunId: id ?? crypto.randomUUID(), exerciseId: 'local-input',
        rulesVersion: rules.rulesVersion, ...counts,
      }
      output.textContent = JSON.stringify(summary, null, 2)
      if (!id) return
      last = summary
      await commit(summary)
    }, true).then(() => reference.focus())
  }
  main.querySelector<HTMLButtonElement>('#export')!.onclick = () => perform(async () => {
    const progress = await save.backup()
    const link = document.createElement('a')
    link.download = 'progress.json'
    link.href = URL.createObjectURL(new Blob([JSON.stringify(progress)], { type: 'application/json' }))
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    show(progress, 'Backup requested.')
  })
  main.querySelector<HTMLButtonElement>('#reset')!.onclick = () => {
    if (!confirm('Erase local progress and cancel all pending runs in this browser?')) return
    void perform(async () => {
      show(await save.reset(), 'Progress reset.')
      clearRun()
    })
  }
  restore.onchange = () => {
    const file = restore.files?.[0]
    restore.value = ''
    if (!file || !confirm('Replace local progress and cancel all pending runs in this browser?')) return
    void perform(async () => {
      show(await save.restore(file), 'Progress restored.')
      clearRun()
    })
  }
  void perform(async () => show(await save.load(), 'Local storage ready.'))
}
