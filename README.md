# mrepo-base-howto

The mrepo howto protocol: a how-to's steps run where it is installed, each line a request, its answer checked.

A how-to is a page and its script, `steps.haicc`, beside it, in its
package's `howto/<name>/`. The runner reads the script from the
package's bundle, where the install's sources offer it, and sends each
line through its own mrepo's inbox, a hop into the scene, as if typed
after `haicc` there: `.` is the scene, a child the runner deploys below
itself; what the line reaches is below it. Offered by
`haiccing/base-package-howto`.

## Links

- [external](external/)
- [internal](internal/)
- [test](test/)

## Commands

```
haicc howtos howto/run . haiccing/base-package-runtime/own-install
haicc howtos howto/step . haiccing/base-package-runtime/own-install
haicc howtos howto/report . haiccing/base-package-runtime/own-install md
haicc howtos howto/reset .
```

## The script

`steps.haicc`, a line a command (internal/script):

- `# step: <title>` opens a step; its lines follow, one at least.
- A line as typed after `haicc`: its position first (`.`, `host`,
  `host/peer-1`), then the command: `. crud/read "swarms/*"`.
- `# expect: <fragment>` under a line: the fragment is in its answer,
  what the `haicc` command prints (the message, each attachment's
  `Attached: ...` line and its value), or `error: <message>` when it
  failed; a continuation's answer after it (the terminal's own `haicc .
  haicc/script ...` line not: it is no request's). A line that fails fails its step,
  unless an expect says the failure is its answer (`# expect: error:
  ...`).
- `# scene: <title>`, once, before the first step: lines that prepare
  what the steps need, run and checked as steps are, not a step.
- `# needs: docker` (or `network`), first: what it needs beyond an
  install; said in its runs, for who runs it to skip it without.
- Other comments are the page's; blank lines nothing.

## Design

- **No tool, no outside runner** (the human, 2026-11-21): "the required
  functionality becomes internal"; a how-to runs where it is installed.
- **Every step an ordinary request** (ours, agreed): a line is sent as a
  terminal sends it, through the mrepo's own inbox, checked at the door
  as one from outside; each line's record is in the request log, its
  offset in the run's result; the report reads the run's result. A continuation a line answers
  with is sent on as the terminal does.
- **Forward only**: a line's `.` is the scene; a line reaches what is
  below it, nothing above.
- **The scene, a child of its own** (the human, 2026-12-02: "Go
  ahead"): deployed below the runner's mrepo, fresh for a run and for a
  first step; a line's `.` is the scene, `<runner>-scene` (the human, 2026-12-03: "Go ahead", on the opening review). A reset
  tears down every mrepo below the scene, deepest first, then the
  scene, its records with it (`haicc/mrepos` asked at the runner, which
  reads the install's folders: a scene whose runtime died is torn down
  all the same (the human, 2026-12-03: "Go ahead", on the re-review); a teardown's cascade is its package's
  `decommission`, fixed): records are history, a scene is not emptied
  in place. Whatever is linked below the scene goes, deployed by a line
  or not. Each an ordinary request, through the runner's own inbox,
  waited for up to 900 s (a nested run's line holds a whole run (the human, 2026-12-03: "Go ahead", on the re-review)); a
  line timed by the runner.
- **A run's result, structure** (the human, 2026-12-03: "Go ahead", on the re-review): `run`'s and `step`'s answers in
  words, their result attached, `haiccing/base-package-howto/howto-run`,
  each field what acts on it (`howto`, `kind`: `step` and `report`
  finding a how-to's series; `step`, `of`, `ok`: `step` finding the
  next or refusing after a failed one; `blocks`: `report`); `report
  json` attaches the series' records, `md` its page as its message.
- **An expect reads what the terminal prints** (the same): the message,
  then each attachment's `Attached: ...` line and its value; a failure
  `error: <message>`; one function for it, in `mrepo-base-request`.
- **Simple first** (the human: "we can start with simple howto runners
  and build them up"): run, step, report, reset; `explore` and `plan`
  later (`help-mvp`).

## Tests

- `brittle-bare test/*.test.js` (Bare installed): the script read, its errors; a line's hop, answer and checks; a run, a step, a report and a reset on an execution written for them, the install a model of what is deployed where; each test by its name in [test/](test/).
