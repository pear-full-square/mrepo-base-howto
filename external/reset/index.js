// reset: howto/reset . [<org>/<package>/<name>], the scene thrown away:
// every mrepo below it torn down, deepest first, then the scene; the
// stepping starts again (README.md beside it).
import { keyOf } from '../../internal/script/index.js'
import { senderOf, sceneOf, clear } from '../../internal/scene/index.js'
import { resumedOf } from '../run/index.js'

export async function reset (exec, { args = [] }) {
  if (exec.resumed) return resumedOf(exec, 'reset')
  // (a how-to named: its key checked, recorded with the reset)
  const howto = args[0] ? keyOf(args[0]).key : null
  const sender = senderOf(exec)
  const scene = sceneOf(exec)
  exec.log('verbose', 'clearing', `The scene, ${scene}, thrown away${howto ? ` (${howto})` : ''}.`)
  return exec.wait(async () => {
    const { torn } = await clear(sender, scene)
    return torn.length ? `The scene thrown away: ${torn.join(', ')} torn down; stepping starts again.` : 'No scene here: nothing to throw away; stepping starts again.'
  })
}
