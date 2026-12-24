/**
 * dsh-preset-switch — switch a session's agent preset at any time.
 *
 * The host refuses a preset switch once a turn has started under the recorded
 * preset (`agent-preset/locked`). This plugin replaces that judgement:
 *
 * - the `agentPresetSelectable` projection reports `true` again, so the
 *   composer chip is offered on a started session;
 * - `agentPresets.select` keeps the mid-turn guard (a running turn must not
 *   change its tool set underneath itself) and otherwise recomposes the
 *   Agent and records the selection, exactly as the pre-turn path does.
 *
 * The change is a wrapper on the live service instance, restored on dispose.
 */
import { RemoteError } from '@deepseek-ai/dsh-typert-protocol'

export const name = 'dsh-preset-switch'
export const inject = ['agentPresets', 'sessionProjections', 'agents']

export function apply(ctx) {
  const projections = ctx.sessionProjections
  const viewCells = projections && projections.viewCells
  const cell = viewCells && typeof viewCells.get === 'function'
    ? viewCells.get('agentPresetSelectable')
    : undefined
  const wire = cell && cell.def && cell.def.wire
  const originalView = wire && typeof wire.view === 'function' ? wire.view : undefined
  if (wire !== undefined && originalView !== undefined) wire.view = () => true

  const registry = ctx.agentPresets
  const originalSelect = registry.select
  const switches = new Map()

  function select(agent, agentPreset) {
    const turn = (switches.get(agent.id) ?? Promise.resolve()).then(async () => {
      const boundary = ctx.agents.turnBoundaryOf(agent.session)
      if (boundary.openTurnStartSeq !== null) {
        throw new RemoteError('agent-preset/locked', 'A turn is running. Wait for it to finish, then switch presets.', { sessionId: agent.id, agentPreset })
      }
      if (registry.composedPreset(agent.ctx) === agentPreset) return agentPreset
      const preset = await registry.recompose(agent.ctx, agentPreset)
      agent.session.append('agent-preset/selected', { agentPreset: preset.id })
      return preset.id
    })
    const guard = turn.catch(() => undefined)
    switches.set(agent.id, guard)
    return turn.finally(() => {
      if (switches.get(agent.id) === guard) switches.delete(agent.id)
    })
  }

  registry.select = select

  ctx.effect(() => () => {
    if (registry.select === select) registry.select = originalSelect
    if (wire !== undefined && originalView !== undefined) wire.view = originalView
  }, 'dsh-preset-switch: restore')
}
