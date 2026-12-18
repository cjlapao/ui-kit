# The matrix learns to compare — states, glyphs, and hues of its own

Date: 2026-12-03
Component: `AccessMatrix` (`react/src/components/AccessMatrix.tsx`) + its playground
(`react/demo/src/kit-docs/components/access-matrix/`)
Status: approved in brainstorming

## The ask

The matrix ships two marks — a ringed tick for `enabled`, a faint dash for its absence — plus a
word cell (`value`) and per-mark hues (`checkTone`/`dashTone`). Two states cannot compare products:
feature tables live and die on *"yes, but limited"* and *"doesn't apply to this plan"*. And the marks
are private inline `<svg>`s in the component — the kit's icon registry cannot be pointed at them.

Agreed in brainstorming (each fork asked and answered):

| Fork | Decision |
|---|---|
| Extra states | **Four**: `yes` / `partial` / `no` / `na` (yes = shipped tick, no = shipped dash) |
| API shape | **`state?: MatrixState` beside the still-required `enabled`** — absent means shipped behavior exactly |
| Icon overrides | **Component-level props only**, registry names, **both marks** (plus the two new ones) |
| Colors | **Per-entry hues** (`entry.tone`) overriding component-level knobs for a single cell |
| Raw elements | **Rejected** — registry names only; `registerIcons` already *is* the custom-glyph path |
| Accessible words | **`stateLabels` overrides per instance**, plain strings, shipped defaults preserved |

## 1 — Data model

```ts
export type MatrixState = "yes" | "partial" | "no" | "na";

export interface AccessMatrixPermission {
  group: string;
  resource: string;
  action: string;
  enabled: boolean;   // stays required; the fallback when state is absent
  value?: string;     // unchanged: a word replaces the mark entirely
  state?: MatrixState;   // new: present → picks mark + label, wins over enabled
  tone?: PanelTone;      // new: this cell's mark hue; absent → the state's resolution chain
}
```

`PanelTone` is `SurfaceTone` (`react/src/components/Panel.tsx:49`) — `"none"` or a `TrueColor`, with
`getSurfaceAccentColor("none") → "neutral"` as everywhere in the kit.

One resolution ladder per cell: **word > state mark > enabled mark**. `state` absent ⇒ `enabled`
maps to `yes`/`no` ⇒ byte-identical to shipped behavior (fixtures, snippets, tests all untouched).

## 2 — The four shipped marks

Same family as the tick: 20×20 viewBox, `currentColor`, `h-5 w-5`, inside the existing accessible
span. New siblings of `EnabledCell`/`DisabledCell`:

- **yes** — shipped ringed tick, untouched (`circle r=9 fillOpacity=.12` + stroke 1.75 path).
- **partial** — the tick's ring with a tilde inside: `M 6.5 10.5 q 1.75 -2 3.5 0 t 3.5 0`
  (stroke 1.75, round caps) — reads "yes, but not all of it".
- **no** — shipped dash, untouched.
- **na** — a lone faint dot, **no ring**: `circle r=1.75 fill=currentColor`, optically quieter than
  the dash; the feature does not apply here.

## 3 — Color chain (inheritance, not new vocabulary)

Each new state hangs off its older sibling, so untouched pages change nothing:

| state | mark classes | resolved accent |
|---|---|---|
| yes | `text-{a}-500 dark:text-{a}-400` | `checkTone` → card accent (as shipped) |
| partial | same ladder as yes | `partialTone ?? ` the **check's** resolved accent |
| no | `text-{a}-300 dark:text-{a}-600`, literal `text-slate-300 dark:text-slate-600` when unset | `dashTone` → slate (as shipped) |
| na | same ladder as no | `naTone ?? ` the **dash's** resolved accent |

Per-entry `entry.tone` overrides the accent for its own cell only. Word cells keep the rung ladder by
state: yes-word `600/400`, partial/no/na-word `500/400` (a partial's word never carries the granted
600), neutral fallbacks exactly as today when no accent resolved. `entry.tone` overrides these too.

**Icon props**: `checkIcon`, `dashIcon`, `partialIcon`, `naIcon` — `IconName` strings only
(`resolveIcon` consults the custom registry first, so `registerIcons` names work). Rendering:
`const Glyph = name ? resolveIcon(name) : undefined` → `<CustomIcon icon={Glyph ?? shippedGlyph}
className={`h-5 w-5 text-${accent}-… dark:text-${accent}-…`} />`. An unresolvable name falls back to
the shipped glyph — a typo must never leave a blank cell that still *announces* a state. The
accessible spans (`aria-label`, see §4) stay the component's, not the icon's.

## 4 — Vocabulary

`stateLabels?: Partial<Record<MatrixState, string>>` — the accessible words on the cell spans.
Shipped defaults `{ yes: "Enabled", partial: "Partial", no: "Disabled", na: "Not applicable" }`: the
access-control page announces exactly as shipped, while a comparison passes
`{ yes: "Yes", partial: "Limited", no: "No", na: "—" }`. Plain strings — the component still never
consults the kit dictionary (a snippet test enforces that). Word cells keep announcing the word
itself; labels never reach them.

## 5 — Playground

Everything stays one source of truth (control ↔ state ↔ snippet):

- **`dataset` gains "Three plans, one feature list"**: resources = features, action columns = plan
  names, entries carrying all four `state`s and two `tone`s (one granted cell `amber`, one refused
  `rose`) — the comparison story visible on the stage and inside the printed `PERMISSIONS` literal.
- **`partialTone` / `naTone`**: swatch fields (the engine's `control: "swatches"`), sentinel
  `"inherit"` labelled "Follow the tick — as shipped" / "Follow the dash — as shipped".
- **Four icon fields** (`choice`, sentinel `"shipped"` prints nothing), shortlist of real registry
  names — `Check`, `CheckCircle`, `Star`, `Verified` / `Close`, `Disable`, `Blocked`, `Trash` /
  `Equal`, `HalfCogs`, `Star` / `Dots`, `EyeClosed`, `PauseCircular` — existence pinned by a test
  against the union, so a registry rename cannot silently rot the page.
- **`comparisonLabels`** toggle (real prop `stateLabels`): prints
  `stateLabels={{ yes: "Yes", partial: "Limited", no: "No", na: "—" }}` when on.

Snippet: `state:` and `tone:` print inside entry literals only when set; component props print only
when off their sentinel. INVENTORY: 20 → 27 fields; the audit script is re-run, not hand-edited.

## 6 — Tests

- Kit (`AccessMatrix.test.tsx`): `state` picks its glyph; `state` absent is byte-identical to
  shipped (the existing 21 tests stay green untouched); word > state > enabled precedence; each
  state's accessible word + `stateLabels` override; the partial→check / na→dash inheritance
  (`partialTone` unset follows `checkTone`'s hue; `naTone` unset follows `dashTone`'s, slate when
  unset); per-entry `tone` across the four families (500/500/300/300 + the word rungs); unknown icon
  name falls back to the shipped glyph; a `registerIcons`-registered name renders through the custom
  registry.
- Demo (`accessMatrix*` suites): the products dataset drives stage + printed literal; every new
  control edits state and prints exactly its line; the icon-option names all exist in the union.
- Full battery as usual: both matrix suites, Table untouched, `tsc`, inventory audit.

## 7 — Out of scope (honesty ledger)

- **React only.** The Vue matrix keeps two states — same bucket as the known neutral-band drift;
  one follow-up ticket now covers both.
- **No rename, no alias.** `FeatureMatrix` would be public API churn; the ask was behavior, not
  naming.
- **No safelist work**: every `text-{hue}-{300,400,500,600}` / `dark:` shape is already emitted
  (they are the `checkTone`/`dashTone` shapes).
- Icons render one way only: tinted by the cell's accent through `currentColor`. Multi-color glyphs
  arrive by registering a colored component, not by new props.

## Commits

1. `docs(specs): the matrix learns to compare` — this file.
2. `feat: let the matrix marks compare in states` — kit + kit tests.
3. `feat: teach the Access Matrix playground to compare products` — playground + demo tests + INVENTORY.
