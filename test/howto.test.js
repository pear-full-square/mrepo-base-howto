// The runner on an execution written for it: its runtime's way into its
// inbox (submit, completedBy) answering from a model of the install (what
// is deployed where, running or not), the sources a folder of its own,
// the packages manifest and the request log read through exec.xpath
// stood in (the real query's cases are mrepo-base-execute's).
import test from 'brittle'
import Bundle from 'bare-bundle'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'bare-fs'
import { join } from 'bare-path'
import { tmpdir } from 'bare-os'
import { words } from 'mrepo-base-request'
import { parse, keyOf, partsOf, answerOf, checksOf, run, step, report, reset, nextOf, seriesOf, recordsOf, RUN, WAIT } from '../index.js'

const SCRIPT = `# needs: docker
# scene: something deployed
. boot/deploy host haiccing/base-package-runtime
# step: read back
# what the page says, not the run
host info/get
# expect: The mrepo runtime
# step: through the host
host/peer-1 crud/read .
# expect: error: not now
`

test('the script read: its needs, its scene, its steps, each line its position, its command and what it answers', (t) => {
  const s = parse(SCRIPT)
  t.alike(s.needs, ['docker'], 'what it needs')
  t.is(s.scene.title, 'something deployed', 'its scene')
  t.alike(s.scene.lines.map(l => [l.n, l.at, l.words]), [[3, '.', ['boot/deploy', 'host', 'haiccing/base-package-runtime']]], 'the scene\'s line, its words as the shell splits them')
  t.alike(s.steps.map(x => x.title), ['read back', 'through the host'], 'its steps, in order')
  t.alike(s.steps[0].lines[0].expects, ['The mrepo runtime'], 'an expect under its line; another comment the page\'s')
  t.alike(partsOf(s.scene.lines[0], 'howtos-scene'), ['haicc', 'howtos-scene', 'boot/deploy', 'host', 'haiccing/base-package-runtime'], 'at `.`: a hop into the scene')
  t.alike(partsOf(s.steps[1].lines[0], 'howtos-scene'), ['haicc', 'howtos-scene/host/peer-1', 'crud/read', '.'], 'elsewhere: a hop to its position below the scene')
})

test('the script read: what it cannot hold, said with its line', (t) => {
  t.exception(() => parse(''), /no steps/, 'empty')
  t.exception(() => parse('# scene: x\n. crud/read .\n'), /no steps/, 'a scene and no step')
  t.exception(() => parse('. crud/read .\n# step: x\n. crud/read .\n'), /line 1: .*before the first # step/, 'a line before any step')
  t.exception(() => parse('# step: x\n# expect: y\n'), /line 2: # expect: under a line/, 'an expect under no line')
  t.exception(() => parse('# step: x\ncrud/read\n'), /line 2: .*a position, then a command/, 'no position')
  t.exception(() => parse('# step: x\n--raw . info/get\n'), /line 2: .*an option of the haicc command/, 'an option of the terminal\'s')
  t.exception(() => parse('# step: x\n. crud/read .\n# scene: y\n. crud/read .\n'), /line 3: # scene: once, before the first step/, 'a scene after a step')
  t.exception(() => parse('# step: x\n# step: y\n. crud/read .\n'), /"x" has no line/, 'a step with no line')
  t.exception(() => parse('# needs: gpu\n# step: x\n. crud/read .\n'), /# needs: gpu, none such/, 'an unknown need')
  t.exception(() => parse('# step: x\n. crud/read \'oops\n'), /line 2: .*a quote not closed/, 'a quote not closed')
})

test('a how-to\'s key: <org>/<package>/<name>', (t) => {
  t.alike(keyOf('haiccing/base-package-crud/notes'), { key: 'haiccing/base-package-crud/notes', pkg: 'haiccing/base-package-crud', name: 'notes', file: '/howto/notes/steps.haicc' })
  t.exception(() => keyOf('base-package-crud/notes'), /not a how-to/)
  t.exception(() => keyOf(undefined), /not a how-to: none/)
})

test('a line\'s answer, what the terminal prints, and its checks: every fragment in it; a failure passes only when expected', (t) => {
  const line = { expects: ['Its service is started.'] }
  const done = { returned: { status: 'done', message: 'Deployed rt.\nIts service is started.', attachments: [{ name: 'p', type: 'haiccing/x/y', at: 'main/p' }] } }
  t.is(answerOf(done), 'Deployed rt.\nIts service is started.\nAttached: p (haiccing/x/y), at main/p', 'its message, then each attachment\'s line, as the terminal prints them')
  t.is(answerOf({ returned: { status: 'failed', message: 'no protocol: nope (crud)' } }), 'error: no protocol: nope (crud)', 'failed: its error')
  t.alike(checksOf(line, answerOf(done)), { ok: true, checks: [{ expect: 'Its service is started.', ok: true }] }, 'found')
  t.is(checksOf(line, 'Its service is booted.').ok, false, 'not found')
  t.is(checksOf({ expects: [] }, 'error: nope', true).ok, false, 'a failure nothing expects')
  t.is(checksOf({ expects: [] }, 'error: nope', true).failed, 'error: nope', 'said')
  t.is(checksOf({ expects: ['error: no'] }, 'error: nope', true).ok, true, 'a failure expected')
  t.is(checksOf({ expects: ['nope'] }, 'error: nope', true).ok, false, 'a fragment of it, not said to be the error: still failed')
})

// The install as the runner's mrepo sees it: what is deployed, by its
// position from the runner (local/howtos), running or not; each command
// sent into the runner's inbox answered from it, its request kept in the
// request log; the sources a folder with the how-to's package.
function install (script, { answer = () => null } = {}) {
  const work = mkdtempSync(join(tmpdir(), 'howto-'))
  const sources = join(work, 'sources')
  mkdirSync(join(sources, 'haiccing'), { recursive: true })
  const b = new Bundle()
  b.write('/howto/demo/steps.haicc', script)
  b.write('/howto/other/README.md', '# other\n')
  writeFileSync(join(sources, 'haiccing', 'base-package-demo.bundle'), b.toBuffer())
  writeFileSync(join(sources, 'haiccing', 'manifest.json'), JSON.stringify({ packages: { 'haiccing/base-package-demo': { file: 'haiccing/base-package-demo.bundle' } } }))
  const deployed = new Map([['.', { uri: 'local/howtos', running: true }]])
  const done = []
  const sent = []
  let clock = 1764000000000
  const answered = new Map()
  const reply = (status, message, more = {}) => ({ returned: { status, message, attachments: [] }, ...more })
  // a command at the runner: its position (a hop's) and its words
  const answerFor = w => {
    if (w[0] === 'haicc') {
      const [, at, ...rest] = w
      // reached: every mrepo on the way to it running (a hop through one that is not would wait)
      const way = at.split('/').map((_, i, a) => a.slice(0, i + 1).join('/')).filter(p => deployed.has(p))
      if (!deployed.has(at) || !way.every(p => deployed.get(p).running)) return reply('failed', `not reachable: ${at}`)
      if (rest[0] === 'boot/deploy') { deployed.set(`${at}/${rest[1]}`, { uri: `local/${rest[1]}`, running: true }); return reply('done', `Deployed ${rest[1]} as local/${rest[1]}.`) }
      if (rest[0] === 'boot/teardown') { deployed.delete(`${at}/${rest[1]}`); return reply('done', `Torn down ${rest[1]}.`) }
      return answer(at, rest) ?? reply('done', `${rest.join(' ')} at ${at}.`)
    }
    if (w[0] === 'boot/deploy') { deployed.set(w[1], { uri: `local/${w[1]}`, running: true }); return reply('done', `Deployed ${w[1]} as local/${w[1]}, from ${w[2]}.`) }
    if (w[0] === 'boot/teardown') { deployed.delete(w[1]); return reply('done', `Torn down ${w[1]}.`) }
    if (w[0] === 'haicc/mrepos') return reply('done', [`${deployed.size + 2} mrepos in the install's registry.`, 'local/boot, not reached from here, from haiccing/base-component-boot, running.', ...[...deployed].filter(([p]) => p !== '.').map(([p, m]) => `${m.uri} at ${p}, from haiccing/x, ${m.running ? 'running' : 'not running'}.`)].join('\n'))
    if (w[0] === 'haicc/script') return reply('done', `Ran its script at ${w[1]}.`)
    return reply('failed', `no such command here: ${w.join(' ')}`)
  }
  const keep = (offset, request) => done.push({ offset, value: request })
  const submit = async request => {
    const offset = clock++
    sent.push(request.command)
    const back = { ...request, ...answerFor(words(request.command)) }
    keep(offset, back)
    answered.set(offset, back)
    return offset
  }
  const logged = []
  const exec = {
    runtime: { dir: work, uri: 'local/howtos', submit, completedBy: async o => answered.get(o) ?? null, types: null },
    wait: job => job(),
    log: (level, event, line) => logged.push([level, event, line]),
    xpath: async uri => {
      const records = uri === 'packages/manifest/*' ? [{ offset: 1, value: { packages: [{ name: 'haiccing/base-package-howto' }], sources: [`folder:${sources}`, 'github:haiccing'] } }] : uri === 'request/done/*' ? [...done].reverse() : []
      const refs = records.map(r => ({ at: `${uri}[${r.offset}]`, content: async () => r }))
      return { metadata: () => ({ logical: { mode: 'logical' } }), take: async n => refs.slice(0, n), all: async () => refs }
    }
  }
  // a request of the runner's own, recorded as the runtime records it (a
  // job waited for: its answer the request's)
  const ask = async (action, args, fn) => {
    const out = await fn(exec, { args })
    const said = typeof out === 'string' ? { message: out, attachments: [] } : out
    keep(clock++, { command: `howto/${action}`, form: { protocol: 'howto', action, uri: ['main', '.'], args }, parent: null, returned: { status: 'done', ...said } })
    return said
  }
  return { exec, sent, logged, deployed, ask, close: () => rmSync(work, { recursive: true, force: true }) }
}
const DEMO = `# scene: a host
. boot/deploy host haiccing/base-package-runtime
# step: read
host info/get
# expect: info/get at howtos-scene/host
# step: deeper
host boot/deploy peer-1 haiccing/base-package-runtime
# expect: Deployed peer-1
`
const KEY = 'haiccing/base-package-demo/demo'
const resultOf = said => said.attachments.find(a => a.type === RUN)?.value

test('run: the scene deployed fresh below the runner, its lines and every step a hop into it; passed, its result attached', async (t) => {
  const m = install(DEMO)
  try {
    const said = await m.ask('run', [KEY], run)
    t.is(said.message, `${KEY}: passed, 2 steps.`, 'in words')
    t.alike(m.sent, ['haicc/mrepos', 'boot/deploy howtos-scene haiccing/base-package-howto', 'haicc howtos-scene boot/deploy host haiccing/base-package-runtime', 'haicc howtos-scene/host info/get', 'haicc howtos-scene/host boot/deploy peer-1 haiccing/base-package-runtime'], 'no scene yet: nothing torn down; the scene deployed, <runner>-scene, then its lines and the steps, each a hop into it')
    const r = resultOf(said)
    t.alike([r.howto, r.kind, r.step, r.of, r.ok], [KEY, 'run', 0, 2, true], 'its result: howto-run')
    t.alike(r.blocks.map(b => [b.title, b.scene, b.ok, b.lines.length]), [['a host', true, true, 1], ['read', false, true, 1], ['deeper', false, true, 1]], 'its blocks, the scene\'s first')
    const l = r.blocks[1].lines[0]
    t.alike([l.n, l.line, l.offsets.length, l.ok, l.checks], [4, 'host info/get', 1, true, [{ expect: 'info/get at howtos-scene/host', ok: true }]], 'a line: its number, as written, its request, its checks')
    t.ok(l.ms >= 0 && l.answer === 'info/get at howtos-scene/host.', 'its answer whole, its time the runner\'s')
    m.sent.length = 0
    await m.ask('run', [KEY], run)
    t.alike(m.sent.slice(0, 5), ['haicc/mrepos', 'haicc howtos-scene/host boot/teardown peer-1', 'haicc howtos-scene boot/teardown host', 'boot/teardown howtos-scene', 'boot/deploy howtos-scene haiccing/base-package-howto'], 'again: what the scene reaches torn down deepest first, each at its parent, then the scene, then it deployed fresh')
    t.ok(m.logged.some(([level, event]) => level === 'verbose' && event === 'script'), 'logged')
  } finally { m.close() }
})

test('run: a line that does not pass ends it, what was expected and what it answered said; no package, no how-to, said', async (t) => {
  const m = install(DEMO, { answer: (at, w) => (w[0] === 'info/get' ? { returned: { status: 'done', message: 'Something else.', attachments: [] } } : null) })
  try {
    const said = await m.ask('run', [KEY], run)
    t.alike(said.message.split('\n'), [`${KEY}: not passed, at step 1: read.`, 'Line 4: host info/get', '  expected: info/get at howtos-scene/host', '  answered: Something else.'], 'said')
    t.alike([resultOf(said).ok, resultOf(said).blocks.length], [false, 2], 'nothing after it')
    await t.exception(run(m.exec, { args: ['haiccing/base-package-demo/other'] }), /no how-to: haiccing\/base-package-demo\/other \(haiccing\/base-package-demo has demo\)/, 'no script: said, with those there are')
    await t.exception(run(m.exec, { args: ['haiccing/base-package-none/demo'] }), /no package: haiccing\/base-package-none \(not in the install's sources\)/, 'no package in the sources')
  } finally { m.close() }
})

test('run: a continuation a line answers with sent on as haicc/script, its answer after the line\'s; each line waited for up to 900 s', async (t) => {
  const m = install('# step: go\n. haicc/file x\n# expect: Ran its script at host\n', { answer: (at, w) => (w[0] === 'haicc/file' ? { returned: { status: 'done', message: 'A script.', attachments: [] }, processing: { continuation: { at: 'host', script: 'crud/read .' } } } : null) })
  try {
    const said = await m.ask('run', [KEY.replace('demo', 'demo')], run)
    const l = resultOf(said).blocks[0].lines[0]
    t.alike([l.answer, l.offsets.length, l.ok], ['A script.\nRan its script at host.', 2, true], 'the line\'s answer, then its continuation\'s')
    t.is(m.sent.at(-1), 'haicc/script host "crud/read ."', 'sent on at the runner, where it was answered for')
    t.is(WAIT, 900, 'a nested run\'s line holds a whole run')
  } finally { m.close() }
})

test('step: one at a time, where it is read from the request log; the first deploys the scene fresh; the end said', async (t) => {
  const m = install(DEMO)
  try {
    const one = await m.ask('step', [KEY], step)
    t.alike([resultOf(one).step, resultOf(one).of, resultOf(one).ok, resultOf(one).blocks.map(b => b.scene)], [1, 2, true, [true, false]], 'the first, the scene with it')
    t.is(one.message.split('\n')[0], `${KEY}: step 1 of 2, read: passed.`, 'in words, each line and its answer below')
    m.sent.length = 0
    const two = await m.ask('step', [KEY], step)
    t.alike([resultOf(two).step, resultOf(two).blocks.length, m.sent.includes('haicc/mrepos')], [2, 1, false], 'the next, the scene as it is')
    await t.exception(step(m.exec, { args: [KEY] }), /all 2 steps done/, 'past the last: said')
    await m.ask('reset', [KEY], reset)
    t.is(resultOf(await m.ask('step', [KEY], step)).step, 1, 'after a reset, the first again')
  } finally { m.close() }
})

test('where stepping is: after a run, a reset, or another how-to\'s first step, the first; after a failed step, said', (t) => {
  const k = 'a/b/c'
  const st = (howto, s, ok = true) => ({ action: 'step', run: { howto, step: s, ok } })
  t.is(nextOf([], k), 1, 'nothing yet')
  t.is(nextOf([st(k, 1)], k), 2, 'after its first')
  t.is(nextOf([st(k, 1), { action: 'run', run: { howto: 'x/y/z', step: 0, ok: true } }], k), 1, 'a run since')
  t.is(nextOf([st(k, 2), st('x/y/z', 1)], k), 1, 'another\'s first step since')
  t.is(nextOf([st(k, 2), st('x/y/z', 3)], k), 3, 'another\'s later step: not the scene thrown away')
  t.exception(() => nextOf([st(k, 2, false)], k), /step 2 failed/, 'failed')
  t.is(nextOf([st(k, 2, false), { action: 'reset', run: null }], k), 1, 'a reset since')
  t.is(nextOf([st(k, 1), { action: 'run', failed: true, run: null }], k), 2, 'a run that failed: none')
})

test('report: the last run, from the request log, each line\'s answer and its time; as Markdown; stepped; its records attached', async (t) => {
  const m = install(DEMO)
  try {
    await t.exception(report(m.exec, { args: [KEY] }), /no run of haiccing\/base-package-demo\/demo here yet/, 'none yet')
    await m.ask('run', [KEY], run)
    const r = await report(m.exec, { args: [KEY] })
    t.ok(r.message.startsWith(`${KEY}: passed, 2 of 2 steps, run, request `), 'its run, in words')
    t.alike(r.message.split('\n').slice(1).map(l => l.replace(/, \d+ ms\.$/, '')), ['the scene, a host: ok', 'step 1, read: ok', 'step 2, deeper: ok'], 'a line a block, its time')
    t.alike(r.attachments.map(a => [a.type, a.value.kind]), [[RUN, 'run']], 'its record attached, as it was kept')
    const md = await report(m.exec, { args: [KEY, 'md'] })
    t.ok(md.startsWith(`# ${KEY}\n\nPassed: 2 of 2 steps, run,`), 'as a page')
    t.ok(md.includes('## Scene: a host') && md.includes('## Step 2: deeper') && md.includes('- ok: Deployed peer-1'), 'a section a block, its checks')
    await t.exception(report(m.exec, { args: [KEY, 'pdf'] }), /no format: pdf/, 'a format there is not')
    await m.ask('step', [KEY], step)
    const s = await report(m.exec, { args: [KEY] })
    t.ok(s.message.startsWith(`${KEY}: not passed, 1 of 2 steps, stepped`), 'stepped since: what was done, not yet passed')
  } finally { m.close() }
})

test('the series a report reads: the last run, or the steps since the last first step', (t) => {
  const k = 'a/b/c'
  const recs = [{ offset: 1, action: 'run', run: { howto: k, step: 0 } }, { offset: 2, action: 'step', run: { howto: k, step: 1 } }, { offset: 3, action: 'step', run: { howto: k, step: 2 } }]
  t.alike([seriesOf(recs, k).kind, seriesOf(recs, k).at, seriesOf(recs, k).runs.length], ['stepped', 2, 2])
  t.alike([seriesOf(recs.slice(0, 1), k).kind, seriesOf(recs.slice(0, 1), k).at], ['run', 1])
  t.is(seriesOf(recs, 'x/y/z'), null)
})

test('reset: the scene thrown away, deepest first; a scene whose runtime died torn down all the same, what is below a dead mrepo left; no scene, said', async (t) => {
  const m = install(DEMO)
  try {
    t.is((await m.ask('reset', [], reset)).message, 'No scene here: nothing to throw away; stepping starts again.', 'none yet')
    await m.ask('run', [KEY], run)
    t.is((await m.ask('reset', [KEY], reset)).message, 'The scene thrown away: howtos-scene/host/peer-1, howtos-scene/host, howtos-scene torn down; stepping starts again.', 'deepest first')
    t.alike([...m.deployed.keys()], ['.'], 'nothing of it left')
    await m.ask('run', [KEY], run)
    m.deployed.get('howtos-scene').running = false
    m.sent.length = 0
    await m.ask('reset', [], reset)
    t.alike(m.sent, ['haicc/mrepos', 'boot/teardown howtos-scene'], 'its runtime dead: what is below it not reachable, left; the scene torn down at the runner')
    await t.exception(reset(m.exec, { args: ['nope'] }), /not a how-to: nope/)
  } finally { m.close() }
})

test('the runner\'s records: its own requests, one sent on by a hop among them; a job\'s own request, its parent this mrepo, left out', async (t) => {
  const result = { howto: 'a/b/c', kind: 'step', step: 1, of: 2, ok: true, blocks: [] }
  const rec = (offset, parent, more = {}) => ({ offset, value: { form: { protocol: 'howto', action: 'step', args: ['a/b/c'] }, parent, returned: { status: 'done', message: 'm', attachments: [{ name: 'a/b/c', type: RUN, value: result }] }, ...more } })
  const done = [rec(3, null), rec(2, { mrepo: 'local/howtos', number: 7 }), rec(1, { mrepo: 'local/boot', number: 4 }), { offset: 4, value: { form: { protocol: 'crud', action: 'read', args: [] }, parent: null, returned: { status: 'done', message: 'x', attachments: [] } } }]
  const exec = { runtime: { uri: 'local/howtos', types: null }, xpath: async () => ({ all: async () => done.map(r => ({ content: async () => r })) }) }
  const records = await recordsOf(exec)
  t.alike(records.map(r => [r.offset, r.action, r.run?.step]), [[1, 'step', 1], [3, 'step', 1]], 'its own, oldest first: one sent on by a hop (its parent the boot) kept, the job\'s own (its parent this mrepo) and another protocol\'s left out')
})
