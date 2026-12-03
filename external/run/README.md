# run

A how-to run through: its scene thrown away and deployed fresh, every step and check, the first failing line ending it.

## Signature

`run(exec, { args })`: requested as `howto/run . <org>/<package>/<name>`,
at the runner's mrepo; `howto` alone is `howto/run`.

## Arguments

1. The how-to, by its key: `haiccing/base-package-runtime/own-install`,
   its package in the install's sources.

## Returns

In words: `<key>: passed, <n> steps.`; or `<key>: not passed, at <step
n | the scene>: <title>.`, then the line that did not pass, what was
expected of it and what it answered. Attached, its result,
`haiccing/base-package-howto/howto-run`: `{ howto, kind: 'run', step: 0,
of, ok, blocks }`, each block `{ title, scene, ok, lines }`, each line
`{ n, line, offsets, answer, ms, ok, checks, failed }` (`failed` null
unless it failed unexpectedly), its answer
whole, its time the runner's.

## Errors

- No key, or not one: `not a how-to: ...`.
- Its package not in the install's sources, or no such how-to: said,
  with the how-tos it has.
- Its script not in the form: the line, and why (`internal/script`).
- The scene not deployed, or not torn down: the command and why.

A line that does not pass is no error: the run answers, not passed.

## Design

- **The request waits** (`exec.wait`): the lines are requests of their
  own through the runner's inbox, each recorded; their offsets in the
  result.
- **The scene thrown away first and deployed fresh**: a run starts from
  what a deploy gives, whatever ran before it.
