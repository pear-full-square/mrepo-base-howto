# scene

Where a how-to runs, a child below the runner: its script, its lines as requests, the scene, the runner's records.

## Functions

- `bundleOf(exec, pkg)`, `scriptOf(exec, key)`: a package's bundle where
  the install's sources offer it (the folders the packages manifest
  records, `mrepo-base-request`'s `available(sourcesOf(...))`); the
  script from it. No package there, or no such how-to (those it has
  named), an error.
- `sceneOf(exec)`: the scene's position, the runner's name and
  `-scene` (`howtos-scene`): a child's unique URI is its parent's
  namespace and its name, so the runner's name keeps it unique, a
  runner inside a scene too.
- `senderOf(exec)`: the runtime's way into its own inbox, for a job the
  request waits for: a line an ordinary request, its offset its
  identity (not the runtime's own internal requests).
- `runLine(sender, scene, line)`: the line sent (`mrepo-base-request`'s
  `send`, waited for up to `WAIT`, 900 s: a nested run's line holds a
  whole run), its answer; a continuation it answers with sent on as
  `haicc/script`, as the terminal does, its answer after the line's;
  timed here. `{ n, line, offsets, answer, ms, ok, checks, failed }`, `failed` null unless it failed unexpected.
- `runBlock(sender, scene, block)`: its lines in order, the first that
  fails ending it.
- `prepare(sender, scene)`: the scene deployed, from this package
  (`haiccing/base-package-howto`).
- `clear(sender, scene)`: the scene thrown away: `haicc/mrepos` at the
  runner, every mrepo below the scene torn down at its parent's
  position, deepest first, where every mrepo on the way to it runs;
  then the scene, at the runner. `{ torn: [position...] }`, none where
  there is no scene.
- `recordsOf(exec)`: the runner's own records in the request log
  (`request/done`, through `exec.xpath`), oldest first, `{ offset,
  action, howto, failed, run }`, `run` a run's or a step's result (its
  `howto-run` attachment, opened by the runtime's types); a job's own
  request (its `parent` this mrepo) left out, one sent on by a hop (its
  `parent` the mrepo that sent it) kept.

## Design

- **Through its own inbox**: a line is a request from outside, checked
  at the door; the request that runs it waits (`exec.wait`), the runtime
  free to execute the lines meanwhile.
- **The request log is the state**: where stepping is and what a report
  says are read from the records, nothing kept beside them.
