# reset

The scene thrown away: every mrepo below it torn down, deepest first, then the scene; stepping starts again.

## Signature

`reset(exec, { args })`: requested as `howto/reset . [<org>/<package>/<name>]`.

## Arguments

1. The how-to, optional: recorded with the reset. Every how-to's stepping
   starts again either way: the scene is one.

## Returns

In words: `The scene thrown away: <position>, ... torn down; stepping
starts again.` (from the runner, deepest first, the scene last); no
scene, `No scene here: nothing to throw away; stepping starts again.`

## Errors

- A key that is not one: `not a how-to: ...`.
- A teardown that fails: the command, and its error.

## Design

- **Deepest first, from what the install holds**: a teardown's cascade
  is its package's `decommission`, fixed, and a scene's children are
  whatever its lines deployed; so `haicc/mrepos`, asked at the runner
  (it reads the install's folders, a dead scene listed all the same),
  says every mrepo below the scene, and each is torn down at its
  parent's position, deepest first, where every mrepo on the way to it
  runs (a hop through one that does not would wait for it); then the
  scene, at the runner, allowed with its runtime not answering.
- **Whatever is linked below the scene goes**, deployed by a line or
  not.
- **The scene's records go with it**: records are history (a delete is
  a tombstone), so a scene is not emptied in place.
