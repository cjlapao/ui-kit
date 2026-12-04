# S96-diagramflow-architecture — brief

**The owner's asks of 2026-12-03, verbatim:**

> I want you to update the specs for the ux to basically build this on our UI-kit, the idea is to use our already
> existing diagramflow component and expand it to have more shapes and connectors and to basically fill in the
> complex scenarios here, we can keep those tasks just make sure we change it in relation to the ui kit. so lets also
> make the agents wait for the ui-kit to be ready, they can build everything up to there.

> lets make the ui-kit ones a new slice not to confuse the agents, the build of the ui-kit component in a new slice,
> the task to then implement the ux in the app stay

Full design: [`design.md`](design.md). Build plan: [`plan.md`](plan.md). Seven tasks: [`tasks/T1.md`](tasks/T1.md)–[`T7.md`](tasks/T7.md).

## What this slice is

The expansion of the ui-kit's `DiagramFlow` that the architecture view (S95) needs: node shapes and fills, ports on a
node's border, connector styles, nested and collapsible and banded groups, node and edge states with badges, and
viewport control with a minimap and image export. It is built **in the ui-kit repository**, released as a new kit
version, and handed to S95, whose adoption tasks (T18, T19) are blocked on it.

## Which agent works where

| Slice | Repository | Never touches |
| --- | --- | --- |
| **S96** (this one) | the ui-kit repo, `/home/cjlapao/code/cjlapao/ui-kit` | the Aeon app (`ui/`), the Aeon daemon, the S95 files except to record its own evidence |
| **S95** | the Aeon repo | the ui-kit repo, and anything under `ui/node_modules/@cjlapao/ui-kit` |

An agent that holds one slice does not start the other. The only crossing is the version number: S96 T7 records the
published release in `design.md`, and S95's Gate K opens on it.

## The laws this slice has to keep

| Law | Where it bites |
| --- | --- |
| **Additive and optional** | No existing prop changes meaning; a graph that uses none of the new fields renders as before; `DiagramFlow.test.tsx` passes unedited |
| **The kit stays generic** | No architecture vocabulary (module, zone, pattern) anywhere in the kit |
| **Non-colour cues** | Every state and line style is distinguishable without hue (dash, icon, outline) |
| **Keyboard and screen-reader parity** | New selectable things (ports, collapsed groups) are focusable and announced; `docs/a11y-sr-checklist.md` |
| **The operations model** | New interactions are `DiagramFlowOperation` variants, so undo history and `applyDiagramFlowOperation` keep working |
| **The kit's own definition of done** | `docs/component-hardening-brief.md` §6–§7: lint, tests, build, demo build, screenshots light and dark, `Learnings.md` appended, numbers reported |
| **Consumers keep working** | T7 installs the build into an Aeon worktree and runs the flow-blueprint tests there; no Aeon file is committed |
| **Publishing is the owner's** | T7 prepares and stops |

## What it does not do

No auto-layout (Aeon computes positions), no Vue port (Vue has no `DiagramFlow`; stated, not hidden), no new inspector,
no architecture knowledge, no publishing.
