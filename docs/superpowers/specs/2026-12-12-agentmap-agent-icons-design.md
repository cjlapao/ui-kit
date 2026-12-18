# AgentMap — replace the AiRobots with icons (`agentIcon`)

**Date:** 2026-12-12
**Status:** approved by caller in session
**Component:** `AgentMap` (React only — Vue has no `AgentMap` or `AiRobot` port)

## Summary

Setting one new prop, `agentIcon?: IconName | ReactElement`, flips the whole map from
robots to icons: the four `<AiRobot>` call sites — map orbs, roster-list avatars, inspector
avatar, and the built-in empty state — each draw the agent's own `icon` (new field on
`AgentMapAgent`) or fall back to the map-wide `agentIcon`. Glyphs keep the **exact pixel
sizes the robots use today** (24 / 26 / 24 / 64) and the same status tone, so the rings,
glows, and layout are untouched. `agentIcon` unset keeps robot mode byte-for-byte as it is.
It is strictly one or the other: icon mode never mixes a robot in.

## Decisions (from brainstorming)

| Question | Decision |
| --- | --- |
| Scope | All robot spots: map orbs, roster avatars, inspector avatar, built-in empty state |
| Icon source | Per-agent `icon` (mirrors `identity`) with a map-wide `agentIcon` fallback; hubs keep showing project initials, so no project-level icon |
| Mode switch | Setting `agentIcon` is the toggle — present → icon mode everywhere, absent → robot mode. No boolean, no mixed mode |
| Icon value type | `IconName \| ReactElement` — the kit's dominant per-item icon convention (AvatarGroup, FileTree, Combobox, EmptyState) |
| Sizing | Same pixels as the robots per site: orb 24, roster 26, inspector 24, empty state 64 |
| Tint | Status tone, same `TONES` map the robots use (`working` blue, `attention` amber, `blocked` red, `idle` neutral, `completed` green) |
| Empty state | Icon mode swaps the built-in empty-state robot for the `agentIcon` fallback at 64 px; a custom `emptyProjects` node still replaces the whole view |

## Public API

```tsx
// react/src/components/AgentMap/AgentMap.tsx
export interface AgentMapAgent {
  // …id, name, status, activity, identity unchanged…
  /** Glyph drawn for this agent when the map is in icon mode (`agentIcon` set). Falls back to `agentIcon`. */
  icon?: IconName | ReactElement;
}

// AgentMapProps gains one member:
//   agentIcon?: IconName | ReactElement;
```

- `IconName` comes from `../../icons/registry` (built-ins plus anything the consumer
  registers via the custom registry); `ReactElement` from `react`.
- Both new type members ride out of the existing barrel — `components/index.ts:1020`
  already `export *`s the AgentMap folder index, which re-exports `AgentMapAgent` and
  `AgentMapProps`. No new export surface.
- Docs on `agentIcon`: *"Set to draw every agent as an icon instead of a robot — orbs,
  roster avatars, inspector avatar and the built-in empty state. Each agent may override
  with its own `icon`; agents without one draw `agentIcon`. Unset keeps the AiRobots;
  `robotVariant` and `identity` are then ignored."*

## Rendering — one internal `agentGlyph`

A component-private helper in `AgentMap.tsx` (alongside `agentList`, closing over
`agentIcon`, `robotVariant` and the kit's icon renderer) becomes the single glyph call-site
pattern, replacing the four `<AiRobot>` usages:

```tsx
  function agentGlyph(agent: AgentMapAgent | undefined, size: number, tone: TrueColor): ReactElement {
    if (agentIcon === undefined) return <AiRobot identity={agent?.identity} size={size} tone={tone} variant={robotVariant} paused={agent ? agent.status !== "working" : true} />;
    return <span className={["inline-flex shrink-0 items-center justify-center", getTrueColorTextClass(tone)].filter(Boolean).join(" ")} style={{ width: size, height: size }} aria-hidden="true">{renderIcon(agent?.icon ?? agentIcon, undefined, "h-full w-full")}</span>;
  }
```

`renderIcon` is the kit's own `useIconRenderer()` (FileTree/EmptyState convention), whose
default routes names through `CustomIcon` — free registry + custom-registry resolution, and
the existing missing-name console-warn + lettered placeholder — and clones elements with the
given classes. The fixed-size wrapper span (`width/height: size`) plus
`getTrueColorTextClass(tone)` — the very class `AiRobot` tints itself with — keep the glyph
at the robot's exact size and colour in both branches; the wrapper is `aria-hidden` like the
robot. (The brainstorm sketch called for a module-level `AgentGlyph` + `renderAgentIcon`;
the renderer hook subsumes the string/element split and honours consumer `IconProvider`s.)

Per-site mapping — sizes identical to today, so "either or the other, same size" is a
property of the component, not a consumer promise:

| Site | Today | Icon mode |
| --- | --- | --- |
| Map orb (`AgentMap.tsx:383`) | `<AiRobot size={24} tone={TONES[status]} variant paused>` | same glyph at 24 |
| Roster avatar (`:363`) | `size={26}` inside `.cj-agent-map__list-avatar` (38 px ring) | 26 |
| Inspector avatar (`:394`) | `size={24}` in the details heading | 24 |
| Empty state (`:372`) | `size="md"` (64) tinted `glowTone`/blue | 64, same tint, `agentIcon` fallback |

## States & wiring

- **Mode is derived, never stored**: `agentIcon === undefined` ⇔ robot mode. No new state.
- **`identity` and `robotVariant` are inert in icon mode** — documented, not runtime-validated.
  `paused`/animation logic has no icon counterpart; the attention ring and orb glow live on
  the wrapper spans (`.cj-agent-map__orb`, `.cj-agent-map__list-avatar`) and are untouched.
- **A11y unchanged**: orb/roster/inspector buttons already carry their accessible names;
  glyphs stay decorative in both modes.
- **Zoom** is a canvas `transform`, so icon-mode canvases scale exactly like robot mode —
  nothing to do.
- **Loading/skeleton/narrow-list paths** render no robots today (skeleton bars, project
  initial avatars), so they are untouched.
- **Unknown icon string** → `CustomIcon`'s existing console-warn + lettered placeholder —
  accepted behavior, matching every other icon prop in the kit.

## Tests

Extend `react/src/components/AgentMap.test.tsx` (same rendering helper / fixture style as
the existing suite):

1. no `agentIcon` → `.cj-ai-robot` svgs in the expanded orbs (robot-mode regression);
2. `agentIcon="Robot"` → expanded orb shows **no** `.cj-ai-robot` and does show an icon
   glyph; roster avatars and the inspector avatar flip too;
3. per-agent override: `icon="Rocket"` on one agent wins over the map fallback;
4. a `ReactElement` icon (`<svg data-testid="…"/>`) renders in place of the robot;
5. size parity: the icon glyph's wrapper is 24 px on the orb/inspector and 26 px in the
   roster list (assert the inline width the same way `AiRobot` tests read `size`);
6. icon mode + no agents → built-in empty state shows the fallback icon, not a robot;
7. glyph is decorative in icon mode: orb button keeps its `aria-label`, glyph carries
   `aria-hidden="true"`.

## Demo & docs

- **Playground** (`react/demo/src/kit-docs/components/agent-map/`):
  - `agentMapPlayground.ts` — `fleet`-group choice `agentIcon`, label "Agent glyph":
    `Robots (default)` → no prop, plus `Robot`, `Rocket`, `AiBrain`, `Bug` (all real
    registry names); emitted as `agentIcon="…"` per the `robotVariant` control's pattern;
  - `agentMapFixture.ts` — `agentIconOf(state)` (undefined ⇒ robots), `icon` on two
    Atlas fleet agents (`Rocket` on Reviewer, `Bug` on Tester) so the per-agent override is
    visible, a caption clause naming the chosen glyph, and the custom empty card mirroring
    the built-in one (`<CustomIcon … customSize={64} tone="blue" />` in icon mode);
  - `AgentMapPlayground.tsx` — thread `agentIcon` into the rendered component;
  - `agentMapSnippet.test.ts` — add `agentIcon` to the covered prop lists (:165, :257) with
    round-trip coverage.
- **AgentMapPage** — `agentIcon` PropsTable row (same voice as the `robotVariant` row, with
  the `AgentMap.tsx` line refs); amend the `robotVariant` row to say it is ignored while
  `agentIcon` is set.

## Out of scope

- Vue — no `AgentMap`/`AiRobot` exists there.
- Per-project fallback icons; hubs keep project initials.
- Mixed robot + icon maps, per-agent opt-in without a map-wide fallback.
- A `renderAgentGlyph` escape hatch (Approach B — declined).
- Consumer-colored icons beyond the status tone; element icons tint via `currentColor`
  on their own, which the wrapper's tone class already feeds.

## Files touched

| File | Change |
| --- | --- |
| `react/src/components/AgentMap/AgentMap.tsx` | `icon` on `AgentMapAgent`, `agentIcon` prop, internal `AgentGlyph` + `renderAgentIcon`, four call sites |
| `react/src/components/AgentMap/AgentMap.test.tsx` | icon-mode suite (7 cases above) |
| `react/demo/src/kit-docs/components/agent-map/agentMapPlayground.ts` | `agentIcon` choice |
| `react/demo/src/kit-docs/components/agent-map/agentMapFixture.ts` | `agentIconOf`, per-agent `icon`s, caption clause, custom-empty glyph |
| `react/demo/src/kit-docs/components/agent-map/AgentMapPlayground.tsx` | thread `agentIcon` |
| `react/demo/src/kit-docs/components/agent-map/agentMapSnippet.test.ts` | prop coverage lists |
| `react/demo/src/kit-docs/components/agent-map/AgentMapPage.tsx` | PropsTable row + `robotVariant` amendment |

## Amendment — special agents (same day)

The "never mixed" rule relaxed one notch at the user's request: `AgentMapAgent.icon` alone
makes that agent a **special agent** — it draws its icon even in robot mode, while every
other agent keeps its robot. `agentGlyph`'s single decision line covers both modes:

```tsx
const icon = agentIcon !== undefined ? (agent?.icon ?? agentIcon) : agent?.icon;
```

- Robot mode: only agents with their own `icon` draw icons; the built-in empty state (no
  agent) stays a robot. Sizing, tone and decoration rules are the ones above.
- Icon mode (`agentIcon` set): unchanged — `icon` overrides the map-wide fallback.

The demo fleet's Reviewer (`Rocket`) and Tester (`Bug`) are special agents, visible in the
default playground state; the robot-mode caption says so. Two extra test cases cover the
mixed render (neighbours keep robots; the special agent's inspector avatar follows it).
