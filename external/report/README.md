# report

The last run of a how-to, from the request log: each line, its answer whole, its checks, what it changed, its time.

## Signature

`report(exec, { args })`: requested as `howto/report . <org>/<package>/<name> [json|md]`.

## Arguments

1. The how-to, by its key.
2. The format: `json`, the default, or `md`, Markdown to read.

## Returns

- `json`: in words, `<key>: passed, <ran> of <steps> steps, <run |
  stepped>, request <offset>.`, then a line a block, its time; attached,
  the series' results as they were kept (`howto-run`: one for a run,
  one a step for a stepped series, its steps since its first).
- `md`: the same as a page, its message: a section a block, each line in
  a code block, its answer and its time, its checks a list.

## Errors

- As `run`'s, for the key.
- No format of those: `no format: ...`.
- Never run here: `no run of <key> here yet`.

## Design

- **From its own request log**: the runner's own records hold each
  run's and step's result, every line's answer and time in it; nothing
  written for the report. What a line changed, and the traces of Track
  B, come with stage 2 (a request sent on is written back with its
  answer only).
