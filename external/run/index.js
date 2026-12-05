// run: howto/run . <org>/<package>/<name>, a how-to run through: its scene
// thrown away and deployed fresh, then its scene's lines and every step,
// every check; in words, its result attached (README.md beside it).
import { keyOf, parse, said } from '../../internal/script/index.js'
import { scriptOf, senderOf, sceneOf, runBlock, prepare, clear, RUN } from '../../internal/scene/index.js'

// A block as its result keeps it: its title, whether it is the scene's,
// passed (every line ran and passed), its lines.
export const blockOf = (title, scene, lines, of) => ({ title, scene, ok: lines.length === of && lines.every(l => l.ok), lines })

// A result attached: the howto-run record, by the how-to's key.
export const attached = value => [{ name: value.howto, type: RUN, value }]

// The script read and checked, before anything runs: { key, script }.
export async function scriptAt (exec, given) {
  const { key } = keyOf(given)
  const script = parse(await scriptOf(exec, key))
  exec.log('verbose', 'script', `${key}: ${script.scene ? 'a scene, ' : ''}${script.steps.length} steps${script.needs.length ? `, needs ${script.needs.join(', ')}` : ''}.`)
  return { key, script }
}

// The scene thrown away and deployed fresh, then its own lines (none: a
// block that passed). -> its block, or null where the script has none
export async function fresh (sender, scene, script) {
  await clear(sender, scene)
  await prepare(sender, scene)
  return script.scene ? blockOf(script.scene.title, true, await runBlock(sender, scene, script.scene), script.scene.lines.length) : null
}

// The job, run outside the execution while the request waits: the scene
// fresh, then the steps in order, the first that fails ending the run.
// -> { message, attachments: its howto-run }
export async function through (sender, scene, key, script) {
  const first = await fresh(sender, scene, script)
  const steps = []
  if (!first || first.ok) {
    for (const s of script.steps) {
      const b = blockOf(s.title, false, await runBlock(sender, scene, s), s.lines.length)
      steps.push(b)
      if (!b.ok) break
    }
  }
  const ok = (!first || first.ok) && steps.length === script.steps.length && steps.every(s => s.ok)
  const failed = first && !first.ok ? ['the scene', first] : steps.length && !steps.at(-1).ok ? [`step ${steps.length}`, steps.at(-1)] : null
  const message = ok ? `${key}: passed, ${steps.length} steps.` : [`${key}: not passed, at ${failed[0]}: ${failed[1].title}.`, ...said(failed[1].lines)].join('\n')
  return { message, attachments: attached({ howto: key, kind: 'run', step: 0, of: script.steps.length, ok, blocks: [...(first ? [first] : []), ...steps] }) }
}

// After the wait: what the job said, as it said it; failed, its error.
export function resumedOf (exec, event) {
  if (exec.resumed.status === 'failed') throw new Error(exec.resumed.message)
  exec.log('info', event, exec.resumed.message.split('\n')[0])
  return { message: exec.resumed.message, attachments: exec.resumed.attachments }
}

// log: script (scriptAt), ran (resumedOf); its lines are requests, each its own log
export async function run (exec, { args = [] }) {
  if (exec.resumed) return resumedOf(exec, 'ran')
  const { key, script } = await scriptAt(exec, args[0])
  const sender = senderOf(exec)
  const scene = sceneOf(exec)
  return exec.wait(() => through(sender, scene, key, script))
}
