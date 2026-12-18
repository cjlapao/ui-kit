# Component mobile readiness — inventory

A survey, not a spec: what each kit component does today on a phone, and whether it
needs a `format?: ComponentFormat` rung at all. Produced 2026-12-16 by reading the
source of every entry under `react/src/components/` (159 entries: 121 component files,
38 feature directories) and cross-checking the public barrel
[`react/src/components/index.ts`](../react/src/components/index.ts) and the docs
registry [`react/demo/src/kit-docs/registry.ts`](../react/demo/src/kit-docs/registry.ts)
(149 doc pages). **No component was changed by the survey pass itself.** Since it
ran, six rows have shipped rungs — `MultiToggle`, `CodeBlock` and `SpeedDial`, in
[`the thumb-rung spec`](superpowers/specs/2026-12-16-thumb-rung-quick-wins-design.md)
and its [plan](superpowers/plans/2026-12-16-thumb-rung-quick-wins.md); and
`DatePicker`, `MultiSelectPanel` and `MultiSelectPills`, in
[`the calendar-and-option-group spec`](superpowers/specs/2026-12-16-calendar-and-option-group-rungs-design.md)
and its [plan](superpowers/plans/2026-12-16-calendar-and-option-group-rungs.md) — and
one row (`Menu`) turned out to describe a hole that does not exist. Rows carry `✓`
when their rung is in.

The rules this inventory measures against live in
[AGENTS.md](../AGENTS.md) ("Component formats — the 'views' decision") and the ladder
itself in [`common/theme/ComponentFormat.ts`](../common/theme/ComponentFormat.ts).
Per-component decisions belong in a dated spec under `docs/superpowers/specs/`; this
file only says which components owe one.

## Legend

| mark | meaning |
| --- | --- |
| ✅ **On the ladder** | has `format?: ComponentFormat` and draws designed rungs |
| 🟢 **Adaptive** | no prop, but already re-fits itself by measuring its container/viewport |
| 🔧 **Needs prep** | something breaks on a thumb; owes a rung **or** a written "no rung, the host owns this" |
| ➖ **No rung needed** | atom / theme-only / decorative — a rung would be noise; its `size` prop is enough |

Two questions every 🔧 has to answer, because they are the only two a rung can answer:

1. **What must grow.** The thumb floor is 44px (`min-h-11`), and *any* text field at
   mobile goes `text-base` (16px) — below that iOS zooms the viewport on focus and the
   control ends up half off screen. Few components carry the floor today
   (`Accordion, Chat, CodeBlock, DatePicker, InputOtp, MultiSelectPanel,
   MultiSelectPills, MultiToggle, Picker ×2, SmartInput, SpeedDial, StartupStageStepper,
   StatCard, TagPicker, VariableMenu`).
2. **What must drop.** The micro-labels — counts, uppercase tracked captions, unit and
   axis labels, metadata rows. The honest mobile move is to **drop the label, not
   shrink it**: nothing on a phone should be set below ~10–11px, and the kit currently
   paints 8px text in three components (§"The type-scale watch list").

## ✅ Already on the ladder

Six components speak the ladder. Each has its own geometry table, a playground control
exposing all three rungs, and a test per drawn rung — that is the bar.

| Component | Rung table / spec | What the rungs do |
| --- | --- | --- |
| [`StatCard`](../react/src/components/StatCard.tsx) | `STAT_CARD_FORMATS` · [spec](../docs/superpowers/specs/2026-12-15-statcard-mobile-format-design.md) | the worked example: desktop stack → tablet stack at `sm`/`rounded-md` → mobile one-line row |
| [`Gantt`](../react/src/components/Gantt/Gantt.tsx) | [spec](../docs/superpowers/specs/2026-12-15-gantt-mobile-format-design.md) | lane grid collapses, `overflow-x` scroll container; 13 labels at ≤10px are the rung's pruning problem |
| [`TaskBoard`](../react/src/components/TaskBoard/TaskBoard.tsx) | [spec](../docs/superpowers/specs/2026-12-15-taskboard-mobile-format-design.md) | `isMobile`/`isTablet` branch, rung-derived `size`, card list instead of lane grid |
| [`Picker`](../react/src/components/Picker.tsx) | [`pickerFormat.ts`](../react/src/components/pickerFormat.ts) · [spec](../docs/superpowers/specs/2026-12-16-picker-formats-design.md) | popup → bottom sheet (`max-h-[72vh]`, grabber, `role="dialog"`), 44px rows, 16px search input, pill cap |
| [`TagPicker`](../react/src/components/TagPicker.tsx) | same table · same spec | as `Picker`, plus `tagLimit` rung default |
| [`VariablePicker`](../react/src/components/VariablePicker.tsx) (+ `VariableMenu`) | same table · same spec | sheet + thumb rows; the *field* input stays on the field scale (an input-family decision, not a picker's) |

`pickerFormat.ts` is the idiom to copy: one rung object holding class strings and
numbers, desktop entries verbatim (so the desktop render stays byte-identical), each
field documented with what it drops.

## 🔧 Needs prep — the queue

### P1 — broken or unusable on a 390px screen

| Component | What breaks on a thumb | Type scale found | Rung to design | Effort |
| --- | --- | --- | --- | --- |
| [`Table`](../react/src/components/Table.tsx) | 3.1k LOC. Columns carry `min-w-[240px]`/`min-w-[220px]`, so a 390px screen fits about one and a half of them; the body scrolls (`TableViewport` owns `scrollLeft`, header follows on scroll) but headers drag-resize with a mouse, text cells truncate into a `TooltipWrapper` tooltip that a thumb will not discover, `whitespace-nowrap` everywhere, and `density` has nothing below compact | 12px floor | `mobile` = one card per row (primary column as title, rest as label/value lines) or auto-pin column 1 + `overflow-x-auto`; `tablet` = compact `density` and tertiary columns dropped. `columnVisibility` is the host's manual escape hatch today — that is not a substitute | **L** |
| [`BacklogTable`](../react/src/components/BacklogTable/BacklogTable.tsx) | same table shape + pointer-drag reordering (`window.innerWidth`-based drop rail) | 12px floor | follows `Table`; drag becomes a long-press/move-handle affordance | L |
| [`SplitView`](../react/src/components/SplitView.tsx) | two panes, `cursor-col-resize` divider, `max-w-[45%]` — 390px cannot hold two panes; 4 `group-hover` reveals are invisible without a mouse | 10px ×3 | `mobile` = single pane + segmented pane switcher; divider + resize dropped; `tablet` = narrower split ratio | M |
| [`SidePanel`](../react/src/components/SidePanel.tsx) | `width` default **420px** (> a phone), close button below the floor, 10px text. ~~mouse drag-resize, hover-reveal chrome~~ **fixed 2026-12-18** — the edge drags on one pointer path (`onPointerDown` + pointer capture + `pointercancel`) with `touch-action: none` on the strip, and where nothing can hover the strip deepens from 12px to the 24px floor while the bar and grip wear the hover rung at rest: [`design`](superpowers/specs/2026-12-18-sidepanel-touch-resize-design.md) | 10px ×1 | `mobile` = full-bleed sheet, `width` ignored, close button ≥44px. **Not** the resize-handle removal this row used to prescribe — an edge resize has no other route, so the drag was made touch-capable instead of dropped | S |
| [`DatePicker`](../react/src/components/DatePicker/DatePicker.tsx) | **rung shipped 2026-12-16** — `format="mobile"` takes the calendar off the field's anchor and lays it on the bottom edge of the viewport: `inset-x-0 bottom-0 max-h-[72vh]`, a grabber above the header, a scrim of its own with the page held still behind it, `role="dialog"` and `aria-modal`. Day cells, the month navigation, the two title buttons and the field's own icons stand on the 44px floor, and the glyphs inside those floored boxes grow a step with them (20px to 24px at `md`) with the margin in front of the trailing buttons let go — a big box around a small glyph with its old gap still attached is what makes a thumb-sized field look over-padded inside; the field's own vertical padding steps out at the rungs as well, because the floored button sits inside it — leaving `py-2` on produced a 61px field with 24px of air above the text where desktop has 13px, so the floor replaced the padding instead of stacking on it; the cells take `w-full`, because seven cells at 44px are wider than a narrow phone and the wrapper clips, so the height is the floor and the width is whatever the phone has; the input goes `text-base` so iOS will not zoom on focus. `tablet` leaves the card hanging where it always hung and floors every target at 40px. Nothing is dropped at any rung — the same grid, weekday header, month and year views and Today/Clear bar — and `inline` / `appendTo="self"` keep their own surfaces, since a calendar that is part of the page has no bottom edge to move to. The field's `format` kept its old life as the date token, which is why the token now has a name of its own: `dateFormat` | 11px floor | [`design`](superpowers/specs/2026-12-16-calendar-and-option-group-rungs-design.md) · [`plan`](superpowers/plans/2026-12-16-calendar-and-option-group-rungs.md) · shared floor and sheet constants in [`thumbRung.ts`](../react/src/components/thumbRung.ts) | M ✓ |
| [`Menu`](../react/src/components/Menu) · [`DropdownMenu`](../react/src/components/DropdownMenu.tsx) | **audited wrong, corrected 2026-12-16.** The claim was "submenus open on `onMouseEnter`, so a thumb cannot reach them" — but `activate` calls `preventDefault()` and toggles the tier on click (`Menu/Menu.tsx:178`) and the submenu render is gated on `expanded` (`:233`). A tap already drills in; `onMouseEnter` (`:223`) is mouse sugar and `ArrowRight` (`:219`) the keyboard path | 12px floor | no tap fix to build — the only rung-worthy part left is item height ≥44px | S |
| [`AccessMatrix`](../react/src/components/AccessMatrix.tsx) | matrix: sticky left column + `density`; the grid is the only view | 14px | `mobile` = one row per item with the columns stacked; `tablet` = compact density | M |

### P2 — usable but cramped, or hover-only

| Component | What breaks on a thumb | Type scale | Rung / fix | Effort |
| --- | ---| --- | --- | --- |
| [`PageHeader`](../react/src/components/PageHeader.tsx) | title + actions on one row; wraps, but actions push the title off. AGENTS.md names "a phone header variant" as the canonical rung case | — | `mobile` = back + one-line truncated title + overflow kebab; subtitle dropped | M |
| [`Toolbar`](../react/src/components/Toolbar.tsx) | `role="toolbar"` with `flex-wrap gap-2`: it wraps ✓, but with 6+ actions it eats the header it sits in and there is no overflow path | — | `mobile` = keep N actions, the rest into a kebab sheet; icon-only buttons gain a visible label or a long-press name | M |
| [`HeaderGroup`](../react/src/components/HeaderGroup.tsx) | measures (ResizeObserver) but has nothing to collapse *into* — it just gets crowded | — | `mobile` rung supplies the collapsed form (title + count + kebab) | S |
| [`Tabs`](../react/src/components/Tabs.tsx) | the base strip renders `whitespace-nowrap` + `shrink-0` with no overflow path of its own; the kit's answer is the separate [`ResponsiveTabs`](../react/src/components/ResponsiveTabs/ResponsiveTabs.tsx) (measured, priority-ordered, tail folded into a `More` `MenuButton`), so a host reaching for plain `Tabs` in a narrow pane gets the clipped version | 12px floor | no new rung; the prep is (a) point the docs at `ResponsiveTabs` wherever a strip can overflow, (b) `min-h-11` on tabs and the `More` trigger at mobile, (c) `fullWidth` as the mobile default | S |
| [`InfoRow`](../react/src/components/InfoRow.tsx) | 1.1k LOC; label/value rows with 8 truncations and 1 hover-reveal action block — the value is the thing that disappears | 11px ×2 | `mobile` = stacked label-over-value, copy-on-tap; `tablet` = tighter gutter | M |
| [`FilterBar`](../react/src/components/FilterBar.tsx) | chips wrap ✓, but the bar's own chrome (labels, add-filter button) stays desktop | 12px | `mobile` = "Filters (n)" button + sheet of the pickers (which already have sheets ✓) | M |
| [`MultiSelectPanel`](../react/src/components/MultiSelectPanel.tsx) · [`MultiSelectPills`](../react/src/components/MultiSelectPills.tsx) | **rung shipped 2026-12-16** — `format="tablet"` floors every card / every pill at 40px and `mobile` at 44px; the panel additionally drops to one card per row *when `columns` was left unset*, because a rung is a default and not an override (`columns={3}` keeps three tracks on a phone, awkward as that will be). Two thirds of what this row prescribed were rejected in the spec: neither group has a popup — both are always-visible fieldsets — so there is nothing to lay on a bottom edge, and there is no `+N` cap either; that folklore belongs to `Picker`, whose pills live inside a one-line trigger, while here every pill is already its own control and hiding options on the smallest screen to save a row a finger can reach is the wrong trade. What a phone costs these two is reach, not chrome. The card is the control in the panel (it carries the `role` and the click) and the whole pill is the `<button>`, so flooring those is what floors the tap target; the 20px checkbox box and the pill's glyph stay exactly as `size` drew them | 12px | [`design`](superpowers/specs/2026-12-16-calendar-and-option-group-rungs-design.md) · [`plan`](superpowers/plans/2026-12-16-calendar-and-option-group-rungs.md) · [`multiSelectFormat.ts`](../react/src/components/multiSelectFormat.ts) | S ✓ |
| [`MultiToggle`](../react/src/components/MultiToggle.tsx) | **rung shipped 2026-12-16** — `format="mobile"` wears the `lg` row of the size table (`h-11 text-base`: a 44px track at a 16px label); `tablet` floors `xs` at `sm`; `lg`/`xl` draw as pinned. Segments keep their labels: the rung sizes, it does not trim | 11px ×2 (closed at mobile) | [`design`](superpowers/specs/2026-12-16-thumb-rung-quick-wins-design.md) · [`plan`](superpowers/plans/2026-12-16-thumb-rung-quick-wins.md) · icon-only segments rejected on purpose (spec, Decision 4) | S ✓ |
| [`Stepper`](../react/src/components/Stepper.tsx) · [`CondensedStepper`](../react/src/components/CondensedStepper.tsx) · [`DotStepper`](../react/src/components/DotStepper) · [`StartupStageStepper`](../react/src/components/StartupStageStepper.tsx) | every step label rendered; `CondensedStepper` paints **nine ≤10px labels, floor 8px**, and 5 fixed widths | 8–11px | `mobile` = current step only (+ dots), label of the active step at ≥12px; `tablet` = truncate non-active labels | M |
| [`Chat`](../react/src/components/Chat.tsx) | bubbles capped by `%` widths, 10px metadata, hover-reveal message actions, composer input | 10px ×2, 11px ×3 | `mobile` = full-width bubbles, tap-reveal actions, composer `text-base` + 44px send | M |
| [`ActivityFeed`](../react/src/components/ActivityFeed.tsx) | timeline with per-entry timestamp + actor meta | 11px ×1 | `mobile` = group-by-day headers, time collapsed to HH:mm | M |
| [`Tree`](../react/src/components/Tree.tsx) · [`TreeView`](../react/src/components/TreeView/TreeView.tsx) · [`FileTree`](../react/src/components/FileTree.tsx) | indent depth eats the width; row actions are `group-hover`; `Tree` scrolls x ✓ | 10px ×1 | `mobile` = 44px rows, chevron ≥44px, actions become a swipe/kebab; depth cap with an indent reset | M |
| [`OrganizationChart`](../react/src/components/OrganizationChart.tsx) | nested card tree with connector lines; the branches are side by side and **9px** node labels make them unreadable long before they overflow | 9px | `mobile` = indented list view; the tree is the `desktop` view | M |
| [`WorkflowTracker`](../react/src/components/WorkflowTracker/WorkflowTracker.tsx) | rail + detail composition; 10 breakpoints help, but the rail is a desktop column and `WorkflowTimeline` hides details on hover | 10px ×2, 11px ×4 | `mobile` = rail collapses to a step chip + horizontal snap strip, details full-width | M |
| [`TimelinePanel`](../react/src/components/TimelinePanel/TimelinePanel.tsx) | lane gutter drawn with absolute positioning and inline pixel widths (`SVG_W`/`TRUNK_X`, `style={{ width: 58 - … }}`) — those pixels do not shrink with the pane | 12px | `mobile` = label column becomes a header row, gutter to a fixed small rail | M |
| [`PanelList`](../react/src/components/PanelList.tsx) | reorder is HTML5 `draggable` on the row — keyboards are covered (the grip answers `ArrowUp`/`ArrowDown`), touch is not, because mobile browsers do not run HTML5 drag | — | `mobile` = pointer-based drag on the grip, or explicit move-up/down buttons beside it | S |
| [`SmartGridLayout`](../react/src/components/SmartGridLayout.tsx) · `SmartGridItemPalette` · `SmartGridTileBoundary` | container-measured ✓ (good), but the tile grip/edit chrome is hover-reveal and drag-only | 10px ×1 | `mobile` = always-visible handles + long-press drag | M |
| [`SmartInput`](../react/src/components/SmartInput.tsx) · `VariableMenu` | token chips at 10px, anchored variable menu (row thumb floor already ✓) | 10px ×1 | `mobile` = chip text ≥11px, token rows ≥44px, menu → sheet | S |
| [`KeyValueArrayField`](../react/src/components/KeyValueArrayField.tsx) | key+value+delete on one row | 11px ×1 | `mobile` = stacked key field over value field, delete on its own | S |
| [`FileUpload`](../react/src/components/FileUpload/FileUpload.tsx) | `<input type="file">` ✓ works, but the drop zone sells drag ("drop files here") at 10px | 10px ×1 | `mobile` = "Choose files" button ≥44px, drop copy dropped | S |
| [`IdentityPicker`](../react/src/components/IdentityPicker/IdentityPicker.tsx) | identity swatch grid (`grid-cols-4` up to `grid-cols-8`) beside a preview, no viewport awareness | 10px ×1 | `mobile` = grid to two columns of ≥44px swatches, preview above the grid | S |
| [`MarkdownEditor`](../react/src/components/MarkdownEditor.tsx) | toolbar row + split preview | 12px | `mobile` = preview as a toggle, toolbar wraps to a scroll strip | M |
| [`Toast`](../react/src/components/Toast/ToastViewport.tsx) | already solved: `width` defaults to 18.75rem (fits 390px), `maxWidth` takes any CSS length, and `breakpoints` injects media queries — the gap is that nothing tells a host to use them on a phone | — | no rung; document `maxWidth="min(92vw, 34rem)"` + bottom placement as the mobile recipe, and consider `swipeToDismiss` only if it stays discoverable | S |
| [`Popover`](../react/src/components/Popover.tsx) | clamps to the viewport ✓; a *form* in a popover is still a form over content | — | decide + document the rule (payload with fields ⇒ host uses a sheet); no rung until a payload needs one | S |
| [`SpeedDial`](../react/src/components/SpeedDial.tsx) | **rung shipped 2026-12-16** — a `circle` fan's labels reveal on open at `mobile`/`tablet`, *and* on any `(hover: none)` device with no prop at all (the media query alone was not enough: jsdom cannot reproduce a phone, and a host pinning the rung should not wait on pointer capability); the fan's buttons and the `unit` that spaces them are raised to the `lg`/`md` rows, so it lays out for what it drew | 12px | [`design`](superpowers/specs/2026-12-16-thumb-rung-quick-wins-design.md) · **still no kit-docs page**, so this rung has no playground control — see the plan's Deviations | S ✓ |
| [`ColorSwatches`](../react/src/components/ColorSwatches.tsx) · `CustomColorSwatches` | swatch targets below floor, 10px hex labels, editor is portal-anchored | 10px ×1 | `mobile` = ≥44px swatches, hex to 11px, editor → sheet | S |
| graph family — [`DiagramFlow`](../react/src/components/DiagramFlow/DiagramFlow.tsx), [`ConnectionFlow`](../react/src/components/ConnectionFlow/ConnectionFlow.tsx), [`NetworkGraph`](../react/src/components/NetworkGraph), [`TraceGraph`](../react/src/components/TraceGraph), [`AgentMap`](../react/src/components/AgentMap) | measured ✓; node/port labels 10–11px; pan runs on `onPointerDown` and zoom on wheel/buttons, so **pinch and `touch-action` are unverified**, and ports/nodes are small hit areas | 10–11px | one shared decision: verify or enable two-finger pinch + `touch-action`, ≥44px hit areas, labels hidden below a zoom threshold | M |
| [`knowledge/`](../react/src/components/knowledge) (Knowledge Explorer) | grid + library + map + detail composed as a desktop app shell | 11px ×1 | `mobile` = detail as a sheet, map behind a tab, toolbar collapses | M |
| [`Terminal`](../react/src/components/Terminal) | measured ✓; keyboard/toolbar strip | 12px | `mobile` = toolbar to icons, height to `dvh` | S |
| [`Breadcrumb`](../react/src/components/Breadcrumb.tsx) | item labels truncate ✓, but the whole trail renders and each crumb is a small tap target | — | `mobile` = first + ellipsis + last, crumbs ≥44px tall | S |
| [`CodeBlock`](../react/src/components/CodeBlock.tsx) | **rung shipped 2026-12-16** — `format="mobile"` puts the copy button on the 44px floor (`min-h-11 min-w-11`; the glyph keeps its `xs` size, because the rung is the target and not the icon), `tablet` puts it on 40px — and both rungs take the header row's `py-2` back as they grow, since the row is as tall as its tallest child: desktop's bar is already 44px (an `h-7` button over `py-2`), and the grown button alone was a 60px bar on a phone. The header, filename and line numbers are **not** collapsed: nothing is dropped at any rung | 12px | [`design`](superpowers/specs/2026-12-16-thumb-rung-quick-wins-design.md) · header collapse and a `wrapLines` default left out on purpose (spec, Decision 4) | S ✓ |

### P3 — polish; only worth a rung if a host is blocked

`Section` (6 labels at 9px — see watch list), `SectionCard` (10px), `Badge` (2 × 9px),
`Pill`, `AvatarGroup` (10px overflow counter), `UserAvatar`, `StatPager`,
`StatChartTile`, `StatGoalTile`, `StatCountTile`, `StatGraphTile`, `StatTile`,
`StatHealthCard`, `StatTileDrilldownPanel`, `BreakdownCard`, `DetailItemCard`,
`InlinePanel`, `PanelHero`, `ActionPanel`, `CollapsiblePanel`, `CollapsibleHelpText`,
`MeterGroup`, `MetricBar`, `MultiProgressBar` (10px), `ProgressSpinner` (**8px** ×2),
`Accordion` (11px), `EmptyState`, `Alert`, `ApiErrorState`, `NotificationModal`,
`SpeedDial` chrome, `HelpButton`, `IconToggleGroup`, `SideMenuIconButton`.

The **stat tile family** is the one worth batching: `StatCard` already proved the
ladder, and its siblings still paint 10px captions with no rung — a single spec covering
`StatTile`/`StatChartTile`/`StatGoalTile`/`StatCountTile`/`StatGraphTile`/`StatPager`
would make the whole Data category consistent. (Owner: whoever holds `StatCard`.)

## 🟢 Adaptive without a prop — and why that is not always enough

These re-fit themselves by measurement, so they are usable on a phone **without** a
rung. Do not add a rung that duplicates what the measurement already does — `Modal` is
the precedent: `responsiveBreakpoint` (default **640**) + `matchMedia` already takes it
full-bleed, so a `format` prop there would be two sources of truth for one decision.

**Measured on their own container** (a `ResizeObserver`, verified in each file):
`HeaderGroup`, `FilterBar`, `MultiToggle`, `Stepper`, `CondensedStepper`, `Toast`,
`TagPanel`, `ScrollArea`, `InfiniteScrollPanel`, `AvatarGroup`, `ColorSwatches`,
`CustomColorSwatches`, `AgentMap`, `NetworkGraph`, `Terminal`, `ConnectionFlow`,
`DiagramFlow`, `Tree`, `SmartInput`, `StackCarousel`, `SmartGridLayout`, `Popover`,
`DropdownMenu`, `Menu`.

**Also read `window.innerWidth`** (fine for full-page use, the wrong unit for a
component inside a narrow pane — worth moving to container measurement before adding a
rung): `Carousel`, `Modal`, `BacklogTable` (measurement only), plus `TraceGraph` and
`SmartInput` (both).

**Two more solve their own mobile case already, and are worth reading before
redesigning anything near them:** [`ResponsiveTabs`](../react/src/components/ResponsiveTabs/ResponsiveTabs.tsx)
measures its own strip and folds the overflow tabs into a `More` menu (the pattern `Tabs`
should point at), and [`Inspector`](../react/src/components/Inspector/Inspector.tsx)
stacks below the body under its `stackBelow` threshold (default 480) instead of
competing for width — both keep a mouse-only resize/drag handle, which is the only
thing left to fix there.

Nothing here means "no work": `Accordion`, `ActionPanel`, `ActivityFeed` and
`PanelList` measure nothing at all — they are on this list's neighbour rows precisely
because they reflow by flexing and hope.

**Tap-vs-hover detection, the right way:** `ExpandableButton` uses
`matchMedia("(hover: none)")`; `SideMenu`/`SideMenuLayout` use `useSidebarIsMobile` and
turn into a drawer. Both are precedents for "the component can tell a phone from a
desktop", which is *also* why a rung is a design decision and not a media query: the
host decides which view it wants, regardless of the device holding the browser.

The limit of measurement: it can reflow width, it cannot invent a mobile-only part
(overflow menu, sheet, card row, kebab) or remove a mouse-only affordance. Every 🔧 in
the P1/P2 tables above fails on exactly that, not on width.

## ➖ No rung needed

- **Atoms / indicators:** `Badge`, `BadgeIcon`, `Pill`, `Spinner`, `Loader`, `Shimmer`,
  `Progress`, `StatusSpinner`, `EcgMonitor`, `Led`, `UserAvatar`, `AvatarGroup`,
  `SmartValue`, `TruncatedText`, `CustomIcon`, icons (owned by the icons area).
  Their `size` union is the whole story; a rung would fork one vocabulary needlessly.
- **Decorative / theme-only:** `GlassBackground`, `GradientBackdrop`, `GridBackground`,
  `AiOrb`, `AiRobot`, `AppDivider`, `DynamicImg` (an `<img>` with fit and loading states
  — the source, not the layout, decides the aspect ratio).
- **Layout primitives that do no more than space and scroll:** `Section`, `SectionCard`,
  `ContentActions`, `PageBodyLayout`, `Panel`, `PanelList`, `CollapsiblePanel`,
  `ScrollArea`, `FormLayout`, `FormSection`, `FormField`, `FieldRow`. (They inherit the
  rung from whatever they contain; `FieldRow` is the one to watch because its label
  column wants a stacked mobile form treatment — decide it together with the form family.)
- **Form controls that are already thumb-sized or trivially sized:** `Input`,
  `Textarea`, `Select`, `Checkbox`, `Radio`, `Toggle`, `Slider`, `Rating`, `InputGroup`,
  `InputMask`, `InputOtp`, `PasswordInput`, `SlugInput`, `ButtonSelector`,
  `Combobox`, `IconButton`, `Button`, `RadioGroup`, `DynamicFormField` (it renders a field
  the host names — the fix belongs to the field family) — but see the 16px rule below:
  they own the zoom problem even though they don't own a rung.
- **Button composites that inherit sizing from `Button`:** `DropdownButton`, `MenuButton`.
  Their *menus* need no tap fix — `Menu` already opens a tier on click (`Menu.tsx:178`);
  the triggers are already buttons.
- **Internal, not a decision of their own:** `internal/`, `TableViewport`,
  `TableInfiniteScroll`, `CollapseToggleButton`, `SideMenuIconButton`,
  `SmartVariableParts`, `WorkflowTrackerDetails/Rail/Rollups/StepDetails`,
  `ConnectionFlow*` parts, `chart/react/features/*` (see below).
- **Chart family** (`chart/`, 17.5k LOC behind 18 docs pages): one decision, not eighteen.
  The files a rung would touch are
  [`chart/react/features/`](../react/src/components/chart/react/features) — `Legend`,
  `Tooltip`, `TitleCaption`, `AxisBadges`, `DataLabels`, `PolarAxis`, `RadarAxis` — where
  the axis/legend/tooltip type scale and hit targets live. Decide it as "Charts on
  mobile" with the chart owner; until then treat all 18 chart pages as one row.

## The type-scale watch list

The "small text" question, answered with the measured floor per component. `floor` is
the smallest `text-[Npx]`/`text-xs`-class the source paints; counts are occurrences.

| Component | floor | ≤10px | 11px | Component | floor | ≤10px | 11px |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `CondensedStepper` | **8** | 9 | 2 | `ProgressSpinner` | **8** | 2 | 1 |
| `Gantt` (rung'd) | **8** | 13 | 15 | `Section` | **9** | 6 | 0 |
| `Badge` | **9** | 2 | 1 | `OrganizationChart` | 9 | 1 | 0 |
| `SplitView` | 10 | 3 | 2 | `TaskBoard` (rung'd) | 10 | 8 | 4 |
| `PagedPanel` | 10 | 2 | 3 | `Chat` | 10 | 2 | 3 |
| `StatPager` | 10 | 2 | 1 | `StatChartTile` | 10 | 2 | 1 |
| `WorkflowTracker` | 10 | 2 | 4 | `DiagramFlow` | 10 | 2 | 1 |
| `SidePanel` | 10 | 1 | 1 | `SideMenu` | 10 | 1 | 1 |
| `SmartInput` | 10 | 1 | 0 | `SmartGridLayout` | 10 | 1 | 1 |
| `Tree` / `TreeView` | 10 | 1 | 0 | `UserAvatar` | 10 | 1 | 1 |
| `AvatarGroup` | 10 | 1 | 2 | `ButtonSelector` | 10 | 1 | 0 |
| `ColorSwatches` | 10 | 1 | 1 | `CustomColorSwatches` | 10 | 1 | 1 |
| `FileUpload` | 10 | 1 | 1 | `IdentityPicker` | 10 | 1 | 0 |
| `MultiProgressBar` | 10 | 1 | 1 | `SectionCard` | 10 | 1 | 0 |
| `ConnectionFlow` | 10 | 1 | 3 | `StatGoalTile` | 10 | 1 | 1 |
| `Picker` / `TagPicker` / `VariablePicker` | 10 | 1–2 | 0–1 | `Accordion` | 11 | 0 | 2 |
| `MultiToggle` | 11 | 0 | 2 | `InfoRow` | 11 | 0 | 2 |
| `Stepper` | 11 | 0 | 4 | `StartupStageStepper` | 11 | 0 | 3 |
| `ActivityFeed` | 11 | 0 | 1 | `BreakdownCard` | 11 | 0 | 2 |
| `ActionPanel` | 11 | 0 | 2 | `KeyValueArrayField` | 11 | 0 | 1 |
| `MultiSelectPills` / `Pill` | 11 | 0 | 1 | `knowledge/` | 11 | 0 | 1 |

The reading of this table, and the answer to "which text labels need to be small?":
**none of them get smaller.** A rung's typographic job is subtraction and promotion:

- **Subtract** labels that only make sense with room — `Gantt`'s 13 sub-10px lane
  captions, `CondensedStepper`'s 9, `Section`'s 6 9px captions, per-row metadata in
  `Chat`/`ActivityFeed`/`InfoRow`. `StatCard`'s mobile row is the model: it keeps one
  label and drops the rest rather than shrinking them.
- **Promote** whatever survives to ≥11px, and to 12px+ for anything a thumb also has to
  hit (tab labels, step labels, filter chips, weekday headers).
- **Never** fix a fit problem by going below 10px: 8px (`CondensedStepper`,
  `ProgressSpinner`, `Gantt`) and 9px (`Badge`, `Section`, `OrganizationChart`) are the
  numbers to raise, not to propagate.

### The 16px field rule

iOS zooms any field focused below 16px, so the mobile rung must set `text-base` on
every one of these: `Input`, `Textarea`, `SearchBar`, `Combobox`, `SmartInput`,
`FileUpload`, `MarkdownEditor`, `Chat` (composer), `Table` (inline edit),
`TaskBoard` (card edit), `Modal`/`InlinePanel` (fields inside), and the already-done
`Picker`, `TagPicker`, `VariableMenu`. `PasswordInput`, `InputMask`, `SlugInput`,
`KeyValueArrayField` and `InputOtp` render through `Input`, so fixing `Input` fixes them
— check the import before fixing the wrapper. `Select` is the counter-example worth
keeping: it renders a real `<select>`, so the platform draws the picker and there is
nothing for a rung to do.

Per the `VariablePicker` decision, this is an **input-family** change: it belongs in the
field/text-input rung table once, not in each picker's. `DatePicker` is the one that
could not wait and set it itself, on its `mobile` rung — its own input, so its own
`text-base`, which *replaces* the size token's text class rather than sitting next to it
(the input is the field's only text, and the 44px calendar it opens is worth more than
the xs–xl ladder's 12px). Everything else on the list above still waits for the field
family, and the first of them to adopt a `mobile` rung must either set `text-base` itself
or fix the field family first — and say which it did in its spec.

## Affordance audit (things a mouse is the only way to reach today)

- **Hover-revealed (`opacity-0` + `group-hover:opacity-100`)** — 14 files: `CustomColorSwatches`
  (4), `SplitView` (4), `SmartGridLayout` (2), `SideMenu` (2), `SidePanel` (2),
  `SpeedDial`, `SmartValue`, `InfoRow`, `Chat`, `ActionPanel`, `Gantt/GanttBodyRow`,
  `TreeView/TreeItemCard`, `WorkflowTracker/WorkflowTimeline`, `DiagramFlow/PortsLayer`.
  Each needs a tap path at the `mobile` rung (long-press, kebab, or always-visible).
- **Drag as the only path** — `SmartGridLayout`, `SmartGridItemPalette`, `PanelList`,
  `TreeView`, `TaskBoard`, `BacklogTable` (pointer rail), `Table` (column resize),
  `SplitView` (edge resize). Mobile needs buttons or handles, and a `mobile`
  rung that drops the resize chrome entirely. `SidePanel`'s edge resize is **off
  this list, fixed 2026-12-18** ([`design`](superpowers/specs/2026-12-18-sidepanel-touch-resize-design.md)),
  and it is the case where "drop the chrome" was the wrong prescription: a row
  drag has a kebab to fall back on, an edge resize has nothing, so the drag was
  made touch-capable rather than removed. `SplitView`'s divider still has no
  `touch-action` — `useResizable` is pointer-based, which gets it a `pointerdown`
  but not the gesture.
- ~~**Hover-open submenus** — `Menu`, `DropdownMenu`.~~ **Not a hole** — re-read at
  `Menu/Menu.tsx:178`: `activate` opens the tier on click and the render is gated on
  `expanded` (`:233`). Hover is an extra path, not the only one.
- **Pointer-drag pan with no verified pinch** — the graph family (`onPointerDown` pan,
  wheel/button zoom) and `Gantt`, whose rung already settles it.

## Ownership and hazards while working this list

- `Gantt/`, the gantt docs pages, `TaskBoard/`, `react/src/icons/` and the i18n catalogs
  are actively owned by other agents — read, don't edit. Gantt/TaskBoard rungs are done.
- A rung needs new copy. The picker rungs added `kit.picker.done`, `kit.picker.sheet`,
  `kit.tagpicker.sheet`, `kit.variablepicker.sheet` across all 5 locales; budget the
  same for every new "Filters (n)", "Done", "More" string. The calendar and
  option-group rungs added none, which is the cheaper shape worth aiming at: the sheet
  was given no chrome that speaks — the grabber is `aria-hidden`, and there is no
  `Done` button to name, because tapping a day commits and closes while the scrim,
  Escape and a click outside all put the calendar away.
- A rung is a spec-level decision: date it, write it to `docs/superpowers/specs/`,
  commit it before implementing, and keep the desktop render byte-identical (class-list
  equality against an unpinned twin).
- Docs fixtures must gain a `format` `PropDoc` row for every rung'd component, and the
  playground a control for all three rungs — the docs test asserts the table documents
  every prop its controls can print.
- Deliberate non-decisions worth re-reading before inventing anything: `"square"` is not
  a `SurfaceCorner` (use `"none"` + a wrapper clip), and `sizes` already thumb-sized at
  `lg`/`xl` (see `SIZES_ALREADY_THUMB_SIZED` in `pickerFormat.ts`) — check a component's
  size table before adding a `min-h-11`.

## Suggested order

1. **Table + BacklogTable + AccessMatrix** — one "tabular data on mobile" spec, the
   biggest single blocker (3 components, ~5k LOC of rendering, all P1).
2. **Form family fields** — set the `text-base` rule once (field/text-input + textarea),
   then everything with a field inherits the fix.
3. **Shell pieces: PageHeader, Toolbar, HeaderGroup, SidePanel, SplitView, Tabs** — the
   "app on a phone" frame; all S/M and all independent of each other.
4. **Popup family: `Menu`/`DropdownMenu`** — the calendar and the two option groups that
   used to sit in this item shipped their rungs 2026-12-16
   ([spec](superpowers/specs/2026-12-16-calendar-and-option-group-rungs-design.md)), and
   reading them properly dissolved the family: only `DatePicker`'s calendar is a popup,
   while `MultiSelectPanel` and `MultiSelectPills` are always-visible fieldsets with
   nothing to lay on a bottom edge. `Menu` is now
   only an item-height pass — its tier tap path already works (see the corrected P1 row).
   `Popover` gets a written rule instead of a rung.
5. **Stat tile family** — batch, following `StatCard`.
6. **Graph + chart families** — one decision each, with their owners.
7. Steppers, chat/activity, hover-reveal fixes as P3 polish.

## How this was produced (and re-run)

Signals per entry from a one-off script (`.tmp/audit4.mjs` in `react/`): smallest text
class and its counts, `format?:`/`isMobile` presence, `size`/`density` props, `min-h-11`
and `h-7`/`h-8` tokens, fixed `w-[Nrem|px]`/`max-w-[…]`, `grid-cols-N`, breakpoint
prefixes, `ResizeObserver`/`matchMedia`/`innerWidth`, `createPortal`, `overflow-x`,
`truncate`. Verdicts are hand-judgement on top of those signals — the signals are
heuristic (a component can own an `<input>` in a sub-file, a 10px class may be a
decoration, an "adaptive" component may still hide its only affordance behind hover),
so re-measure a component by reading it before writing its spec.

Re-run it from `react/` with `node .tmp/audit4.mjs`; it rewrites `.tmp/audit4.tsv`, one
row per entry under `src/components`, and the table above is a one-line `awk` over those
columns. The script is scratch (`.tmp/` is gitignored) — copy it somewhere durable if this
inventory is going to be maintained.
