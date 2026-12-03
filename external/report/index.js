// report: howto/report . <org>/<package>/<name> [json|md], the last run of a
// how-to from the request log: every block's lines, each its command, its
// answer, its checks, its time (README.md beside it).
import { keyOf } from '../../internal/script/index.js'
import { recordsOf } from '../../internal/scene/index.js'
import { attached } from '../run/index.js'

export const FORMATS = ['json', 'md']

// The last series of a how-to in the runner's records: its last run, or
// its steps since its last first step. -> { kind, at, runs } or null:
// at the offset of the request that began it, runs its howto-run records
export function seriesOf (records, key) {
  const mine = records.filter(r => !r.failed && r.run && r.run.howto === key)
  for (let i = mine.length - 1; i >= 0; i--) {
    const r = mine[i]
    if (r.action === 'run') return { kind: 'run', at: r.offset, runs: [r.run] }
    if (r.action === 'step' && r.run.step === 1) return { kind: 'stepped', at: r.offset, runs: mine.slice(i).filter(x => x.action === 'step').map(x => x.run) }
  }
  return null
}

// What a series says, together: { howto, kind, at, passed, steps, ran,
// blocks }, its blocks in the order they ran, the scene's first.
export function summaryOf (key, s) {
  const blocks = s.runs.flatMap(r => r.blocks)
  const of = s.runs[0].of
  const ran = blocks.filter(b => !b.scene).length
  return { howto: key, kind: s.kind, at: s.at, passed: ran === of && blocks.every(b => b.ok), steps: of, ran, blocks }
}

// The report as Markdown: a section a block, its lines in a code block
// each with its answer and its time, its checks a list.
export function markdownOf (r) {
  const out = [`# ${r.howto}`, '', `${r.passed ? 'Passed' : 'Not passed'}: ${r.ran} of ${r.steps} steps, ${r.kind}, request ${r.at}.`, '']
  let n = 0
  for (const b of r.blocks) {
    out.push(`## ${b.scene ? 'Scene' : `Step ${++n}`}: ${b.title}`, '', b.ok ? 'Passed.' : 'Not passed.', '')
    for (const l of b.lines) {
      out.push('```haicc', l.line, '```', '', `Answered in ${l.ms} ms:`, '', '```', l.answer.length > 2000 ? `${l.answer.slice(0, 2000)}...` : l.answer, '```', '')
      for (const c of l.checks) out.push(`- ${c.ok ? 'ok' : 'not ok'}: ${c.expect}`)
      if (l.failed) out.push(`- failed: ${l.failed}`)
      if (l.checks.length || l.failed) out.push('')
    }
  }
  return out.join('\n').trimEnd() + '\n'
}

export async function report (exec, { args = [] }) {
  const { key } = keyOf(args[0])
  const format = args[1] ?? 'json'
  if (!FORMATS.includes(format)) throw new Error(`no format: ${format} (${FORMATS.join(', ')})`)
  const s = seriesOf(await recordsOf(exec), key)
  if (!s) throw new Error(`no run of ${key} here yet (howto/run . ${key}, or howto/step)`)
  const r = summaryOf(key, s)
  exec.log('verbose', 'report', `${key}: ${r.kind}, ${r.passed ? 'passed' : 'not passed'}, as ${format}.`)
  if (format === 'md') return markdownOf(r).trimEnd()
  let n = 0
  const lines = r.blocks.map(b => `${b.scene ? 'the scene' : `step ${++n}`}, ${b.title}: ${b.ok ? 'ok' : 'not ok'}, ${b.lines.reduce((t, l) => t + l.ms, 0)} ms.`)
  return { message: [`${key}: ${r.passed ? 'passed' : 'not passed'}, ${r.ran} of ${r.steps} steps, ${r.kind}, request ${r.at}.`, ...lines].join('\n'), attachments: s.runs.flatMap(attached) }
}
