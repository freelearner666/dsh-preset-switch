# dsh-preset-switch

A DeepSeek Harness (dsh) bundle plugin that lets you switch a session's agent
preset after the session has already started. The next turn runs under the
newly chosen preset.

## Screenshots

![Preset picker in the session header](assets/screenshots/01-preset-switcher.png)

![The switch takes effect from the next turn](assets/screenshots/02-next-turn.png)

## What it does

By default a session fixes its agent preset once a turn has started under the
recorded preset. This plugin relaxes that rule:

- The `agentPresetSelectable` session projection reports `true` again, so the
  composer preset chip is offered on a started session.
- A preset picker is added to the session header (next to the session title):
  click the preset name, choose another preset from the menu.
- The host's `agentPresets.select` keeps the mid-turn guard — a preset cannot
  be switched while a turn is running — and otherwise recomposes the Agent
  and records `agent-preset/selected`, exactly like the pre-turn switch path.

## Install

Install through the plugin market, or:

```sh
dsh plugin --profile web add dsh-preset-switch
```

## Notes

- The switch takes effect from the next turn; the current turn is refused
  while it is running.
- The plugin wraps the live `agentPresets` service instance and restores it
  when unloaded.
- Requires DSH `>=0.3.0-rc.1 <0.4.0`.
