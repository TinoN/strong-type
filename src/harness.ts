import type { RunSummaryV1 } from './run'

export function mount(main: HTMLElement) {
  main.innerHTML = `
    <h1>Local input check</h1>
    <p>Enter a reference, then type it in the second field. Finish clears both fields and shows a run summary without the text.</p>
    <p><label>Reference <input id="reference" autocomplete="off" spellcheck="false"></label></p>
    <p><label>Typing <input id="typing" autocomplete="off" spellcheck="false" disabled></label></p>
    <button disabled>Finish</button>
    <pre aria-live="polite"></pre>`
  const reference = main.querySelector<HTMLInputElement>('#reference')!
  const typing = main.querySelector<HTMLInputElement>('#typing')!
  const finish = main.querySelector('button')!
  const output = main.querySelector('pre')!
  let start: number | undefined

  reference.oninput = () => {
    output.textContent = ''
    typing.disabled = !reference.value
  }
  typing.oninput = () => {
    start ??= performance.now()
    reference.disabled = true
    finish.disabled = !typing.value
  }
  finish.onclick = () => {
    if (start === undefined) return
    // This diagnostic compares final code points, not keystrokes or a game score.
    const expected = Array.from(reference.value)
    const entered = Array.from(typing.value)
    const summary: RunSummaryV1 = {
      version: 1,
      localRunId: crypto.randomUUID(),
      exerciseId: 'local-input',
      rulesVersion: 'diagnostic-1',
      entered: entered.length,
      matching: entered.filter((unit, index) => unit === expected[index]).length,
      elapsedMs: Math.round(performance.now() - start),
    }
    reference.value = typing.value = ''
    start = undefined
    reference.disabled = false
    typing.disabled = finish.disabled = true
    output.textContent = JSON.stringify(summary, null, 2)
    reference.focus()
  }
}
