# step

A how-to a step at a time: the next step run, each line and its answer; the first throws the scene away and deploys it fresh.

## Signature

`step(exec, { args })`: requested as `howto/step . <org>/<package>/<name>`.

## Arguments

1. The how-to, by its key.

## Returns

In words: `<key>: step <n> of <of>, <title>: passed.`, then each line
(`$ <line>`) and its answer below it, cut to its start; not passed, the
line that did not pass, what was expected and what it answered; the
scene not prepared, said. Attached, its result, `howto-run`: `{ howto,
kind: 'step', step, of, ok, blocks }`, the scene's block with the first.

## Errors

- As `run`'s, for the key and the script.
- Its last step did not pass: `step <n> failed (howto/reset . to start
  again)`.
- Every step done: `all <n> steps done (howto/reset . to step through
  again)`.

## Design

- **Where it is, from the request log**: the runner's own records (their
  results, `howto-run`),
  newest first: after a reset or a run, or another how-to's first step
  (each throws the scene away), the first; else the one after its last.
  Nothing kept beside them.
