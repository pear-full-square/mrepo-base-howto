// step: howto/step . <org>/<package>/<name>, a how-to a step at a time:
// the next step run, its answer; the first deploys the scene fresh
// (README.md beside it).
import { scriptAt, fresh, blockOf, attached, resumedOf } from '../run/index.js'
import { senderOf, sceneOf, runBlock, recordsOf } from '../../internal/scene/index.js'
import { said, excerptOf } from '../../internal/script/index.js'

// The next step of a how-to, by the runner's own records, newest first:
// 1 after a reset or a run (any: each throws the scene away), or when
// another how-to's first step deployed the scene since; else the one
// after its last step, when that one passed. -> the step, 1 the first;
// an error when its last step failed.
export function nextOf (records, key) {
  for (const r of [...records].reverse()) {
    if (r.failed) continue
    if (r.action === 'reset' || r.action === 'run') return 1
    if (r.action !== 'step' || !r.run) continue
    if (r.run.howto !== key) { if (r.run.step === 1) return 1; continue }
    if (!r.run.ok) throw new Error(`${key}: step ${r.run.step} failed (howto/reset . to start again)`)
    return r.run.step + 1
  }
  return 1
}

export async function step (exec, { args = [] }) {
  if (exec.resumed) return resumedOf(exec, 'stepped')
  const { key, script } = await scriptAt(exec, args[0])
  const n = nextOf(await recordsOf(exec), key)
  const of = script.steps.length
  if (n > of) throw new Error(`${key}: all ${of} steps done (howto/reset . to step through again)`)
  exec.log('verbose', 'next', `${key}: step ${n} of ${of}.`)
  const sender = senderOf(exec)
  const scene = sceneOf(exec)
  return exec.wait(async () => {
    const s = script.steps[n - 1]
    const result = (ok, blocks) => ({ howto: key, kind: 'step', step: n, of, ok, blocks })
    // the first: the scene thrown away, deployed fresh, its own lines run
    const first = n === 1 ? await fresh(sender, scene, script) : null
    if (first && !first.ok) return { message: [`${key}: the scene, ${first.title}: not prepared.`, ...said(first.lines)].join('\n'), attachments: attached(result(false, [first])) }
    const b = blockOf(s.title, false, await runBlock(sender, scene, s), s.lines.length)
    const message = [`${key}: step ${n} of ${of}, ${s.title}: ${b.ok ? 'passed' : 'not passed'}.`, ...(b.ok ? b.lines.flatMap(l => [`$ ${l.line}`, ...excerptOf(l.answer).split('\n').map(a => `  ${a}`)]) : said(b.lines))].join('\n')
    return { message, attachments: attached(result(b.ok, [...(first ? [first] : []), b])) }
  })
}
