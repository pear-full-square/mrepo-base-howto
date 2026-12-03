// scene: where a how-to runs, a child the runner deploys below its own
// mrepo, <runner>-scene: its script read from its package's bundle in the
// install's sources, a line run as a request through the runner's own
// inbox, a hop into the scene; the scene thrown away; the runner's own
// records read back from its request log (README.md beside it).
import { readFileSync } from 'bare-fs'
import Bundle from 'bare-bundle'
import { send, lineOf, manifestOf, sourcesOf, available, opened } from 'mrepo-base-request'
import { keyOf, partsOf, answerOf, checksOf, FILE } from '../script/index.js'

// The protocol's name: its own records in the request log are found by it.
export const PROTOCOL = 'howto'
// The package a scene is deployed from: the runner's own, a how-to's boot.
export const PACKAGE = 'haiccing/base-package-howto'
// A run's or a step's result, attached to its answer: the package's type.
export const RUN = 'haiccing/base-package-howto/howto-run'
// How long a line is waited for, in seconds: a nested run's line holds a
// whole run (send's own default, 300, too short for it).
export const WAIT = 900

// A package's bundle where the install's sources offer it (the folders
// this mrepo's packages manifest records): its file, or null.
// log: none (reads; the action says what it found)
export async function bundleOf (exec, pkg) {
  return available(sourcesOf(await manifestOf(exec))).find(p => p.pkg === pkg)?.file ?? null
}

// A how-to's script, from its package's bundle (bundleOf). -> its text
// log: none (reads; the action says what it found)
export async function scriptOf (exec, key) {
  const k = keyOf(key)
  const file = await bundleOf(exec, k.pkg)
  if (!file) throw new Error(`no package: ${k.pkg} (not in the install's sources)`)
  const b = Bundle.from(readFileSync(file))
  if (!(k.file in b.files)) {
    const has = Object.keys(b.files).filter(f => f.startsWith('/howto/') && f.endsWith(`/${FILE}`)).map(f => f.split('/')[2]).sort()
    throw new Error(`no how-to: ${k.key} (${k.pkg} has ${has.join(', ') || 'none with steps'})`)
  }
  return b.read(k.file).toString()
}

// The scene's position below the runner's mrepo: the runner's name, then
// -scene (a child's unique URI is its parent's namespace and its name:
// the runner's name keeps it unique, a runner inside a scene too).
// log: none (a name)
export const sceneOf = exec => `${String(exec.runtime.uri ?? 'howtos').split('/').pop()}-scene`

// The runtime's way into its own inbox, from an execution, what a job the
// request waits for sends with: a line an ordinary request, from outside,
// its offset its identity (not the runtime's own internal requests).
// log: none (the runtime's view handed on; the lines are requests, each its own log)
export const senderOf = exec => ({ dir: exec.runtime.dir, uri: exec.runtime.uri, submit: exec.runtime.submit, completedBy: exec.runtime.completedBy })

// One command sent through the runner's inbox, waited for. -> { offset, request }
const sent = (sender, parts) => send(sender, parts, { timeout: WAIT })

// A continuation a request returned with: { at, script }, or null.
const continuationOf = c => (c && typeof c === 'object' && typeof c.at === 'string' && c.at && typeof c.script === 'string' && c.script.trim() ? c : null)

// One line run, as the terminal runs it: sent, its answer read; a
// continuation it answers with sent on as haicc/script, as the haicc
// command does, its answer after the line's. Timed here: a request sent
// on keeps its answer only. -> { n, line, offsets, answer, ms, ok,
// checks, failed }: offsets every request's it made, the line's first;
// failed its error where it failed unexpected, else null.
export async function runLine (sender, scene, line) {
  // time: a line's own, the runner's: a request sent on keeps its answer only
  const began = Date.now()
  const { offset, request } = await sent(sender, partsOf(line, scene))
  const offsets = [offset]
  let answer = answerOf(request)
  let failed = request?.returned?.status === 'failed'
  const c = failed ? null : continuationOf(request?.processing?.continuation)
  if (c) {
    const more = await sent(sender, ['haicc/script', c.at, c.script])
    offsets.push(more.offset)
    answer += `\n${answerOf(more.request)}`
    failed = more.request?.returned?.status === 'failed'
  }
  // time: its end, the line's time (above)
  return { n: line.n, line: line.line, offsets, answer, ms: Date.now() - began, failed: null, ...checksOf(line, answer, failed) }
}

// A block's lines in order, the first that fails ending it. -> [line's result]
export async function runBlock (sender, scene, block) {
  const out = []
  for (const line of block.lines) {
    const r = await runLine(sender, scene, line)
    out.push(r)
    if (!r.ok) break
  }
  return out
}

// A command of the runner's own, at its mrepo: what it returned; failed,
// an error saying the command and why.
async function own (sender, parts) {
  const { request } = await sent(sender, parts)
  if (request?.returned?.status !== 'done') throw new Error(`${lineOf(parts)}: ${request?.returned?.message ?? 'no answer'}`)
  return request.returned
}

// The scene deployed, fresh: a child of the runner's own package below it.
export const prepare = (sender, scene) => own(sender, ['boot/deploy', scene, PACKAGE])

// A line of haicc/mrepos: <uri> at <position>, from <package>, running.
// (an mrepo not reached from the runner says so, no position: not one)
const LISTED = /^(\S+) at (\S+), from (.+), (running|not running)\.$/

// The scene thrown away: haicc/mrepos asked at the runner (it reads the
// install's folders, a scene whose runtime died listed all the same),
// every mrepo below the scene torn down at its parent's position,
// deepest first, where every mrepo on the way to it runs (a hop through
// one that does not would wait for it); then the scene, at the runner
// (a teardown allowed with its runtime not answering). No scene: nothing.
// Whatever is linked below the scene goes, deployed by a line or not.
// -> { torn: [position...] }
export async function clear (sender, scene) {
  const listed = (await own(sender, ['haicc/mrepos'])).message.split('\n').map(l => LISTED.exec(l)).filter(Boolean).map(([, uri, position, , state]) => ({ uri, position, running: state === 'running' }))
  const at = new Map(listed.map(m => [m.position, m]))
  if (!at.has(scene)) return { torn: [] }
  const below = listed.filter(m => m.position.startsWith(`${scene}/`)).sort((a, b) => b.position.split('/').length - a.position.split('/').length)
  // its parent: the nearest mrepo above it, the scene at the furthest
  const parentOf = p => [scene, ...below.map(m => m.position)].filter(q => p.startsWith(`${q}/`)).sort((a, b) => b.length - a.length)[0]
  // reached: the scene and every mrepo between it and the parent running
  const reached = p => [scene, ...below.map(m => m.position)].filter(q => q === p || p.startsWith(`${q}/`)).every(q => at.get(q).running)
  const torn = []
  for (const m of below) {
    const parent = parentOf(m.position)
    if (!reached(parent)) continue
    await own(sender, ['haicc', parent, 'boot/teardown', m.position.slice(parent.length + 1)])
    torn.push(m.position)
  }
  await own(sender, ['boot/teardown', scene])
  torn.push(scene)
  return { torn }
}

// The runner's own records in the request log (request/done, read
// through exec.xpath), oldest first: [{ offset, action, howto, failed,
// run }], run a run's or a step's result (its howto-run attachment),
// else null. A job's own request (its parent this mrepo: what the
// runner's request waited for) is not one: its parent's record says it. A
// request sent on to the runner by a hop (haicc howtos ...) has a parent
// too, the mrepo that sent it: it is one.
// log: none (reads; the action says what it found)
export async function recordsOf (exec) {
  const out = []
  for (const ref of await (await exec.xpath('request/done/*')).all()) {
    let rec
    // catch: a record that does not read is not the runner's
    try { rec = await ref.content() } catch { continue }
    const request = rec?.value
    const form = request?.form
    if (form?.protocol !== PROTOCOL || request.parent?.mrepo === exec.runtime.uri) continue
    const r = request.returned
    const a = r?.status === 'done' ? (r.attachments ?? []).find(x => x.type === RUN) : null
    out.push({ offset: Number(rec.offset), action: form.action, howto: form.args?.[0] ?? null, failed: r?.status !== 'done', run: a ? opened(exec.runtime.types, [a])[0].value : null })
  }
  return out.sort((a, b) => a.offset - b.offset)
}
