# test/

The tests of mrepo-base-howto, a section per file, each test by its name.

## `howto.test.js`

- the script read: its needs, its scene, its steps, each line its position, its command and what it answers
- the script read: what it cannot hold, said with its line
- a how-to's key: <org>/<package>/<name>
- a line's answer, what the terminal prints, and its checks: every fragment in it; a failure passes only when expected
- run: the scene deployed fresh below the runner, its lines and every step a hop into it; passed, its result attached
- run: a line that does not pass ends it, what was expected and what it answered said; no package, no how-to, said
- run: a continuation a line answers with sent on as haicc/script, its answer after the line's; each line waited for up to 900 s
- step: one at a time, where it is read from the request log; the first deploys the scene fresh; the end said
- where stepping is: after a run, a reset, or another how-to's first step, the first; after a failed step, said
- report: the last run, from the request log, each line's answer and its time; as Markdown; stepped; its records attached
- the series a report reads: the last run, or the steps since the last first step
- reset: the scene thrown away, deepest first; a scene whose runtime died torn down all the same, what is below a dead mrepo left; no scene, said
- the runner's records: its own requests, one sent on by a hop among them; a job's own request, its parent this mrepo, left out
