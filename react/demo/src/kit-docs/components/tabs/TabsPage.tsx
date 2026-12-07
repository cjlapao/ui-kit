import React from "react";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  Kbd,
  KeyboardSupportTable,
  PropsTable,
  type KeyboardBinding,
  type PropDoc,
} from "../../shared/A11ySections";
import { TabsPlayground } from "./TabsPlayground";
import EveryVariant from "./examples/EveryVariant";
import everyVariantCode from "./examples/EveryVariant.tsx?raw";
import SizeLadder from "./examples/SizeLadder";
import sizeLadderCode from "./examples/SizeLadder.tsx?raw";
import EveryTone from "./examples/EveryTone";
import everyToneCode from "./examples/EveryTone.tsx?raw";
import Orientation from "./examples/Orientation";
import orientationCode from "./examples/Orientation.tsx?raw";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";
import Glass from "./examples/Glass";
import glassCode from "./examples/Glass.tsx?raw";
import Keyboard from "./examples/Keyboard";
import keyboardCode from "./examples/Keyboard.tsx?raw";

/**
 * Tabs, standardised against `react/src/components/Tabs.tsx` (877 lines). Every
 * line reference below was read in that file; the keyboard table lists only the
 * keys the component compares, and the class/stylesheet claims were checked
 * against `react/src/styles.css` as well.
 */

/** `TabsProps`, in the order the interface declares them (:74-116). */
export const TABS_PROPS: PropDoc[] = [
  {
    name: "items",
    type: "TabItem[]",
    default: "required",
    description:
      "The tabs. The only required prop (:75); each entry’s shape is the table below. An empty array renders the bar with no tabs and no actions — nothing warns.",
  },
  {
    name: "overflow",
    type: '"scroll" | "menu"',
    default: '"scroll"',
    description: "For horizontal tabs, menu measures the available width and moves lower-priority tabs into a MenuButton. Contextual actions appear below the strip; fullWidth, justify and dividers apply to scroll mode. Use textValue for rich labels and overflowAction for hidden trailing actions.",
  },
  {
    name: "overflowLabel / getOverflowLabel",
    type: "string / (more: string, selected?: string) => string",
    default: '"More" / —',
    description: "Localize the overflow trigger's visible and accessible names.",
  },
  {
    name: "overflowMenuProps",
    type: "TabsOverflowMenuProps",
    default: "— MenuButton defaults",
    description: "Configure the overflow popup's variant, tone, corner, padding, glass and transparency, placement, size, and item appearance. The Tabs playground exposes these under Overflow menu.",
  },
  {
    name: "value",
    type: "string",
    default: "—",
    description:
      "Defined makes the bar controlled: the active tab is `value ?? internalValue` (:395), so an arrow press only lands if you move it. Omit it and the bar keeps its own index.",
  },
  {
    name: "defaultValue",
    type: "string",
    default: "first tab",
    description:
      "Seeds the uncontrolled index — `defaultValue ?? items[0]?.id` (:392-394). Read once, like any uncontrolled seed: if the id names no item, an effect falls back to the first tab (:482-489).",
  },
  {
    name: "onChange",
    type: "(id, item) => void",
    default: "—",
    description:
      "Fires after a selection actually changes: a disabled tab is refused, and re-selecting the active one is a no-op unless `allowReselect` (:407-418). Both the id and the whole item come back.",
  },
  {
    name: "variant",
    type: "TabsVariant",
    default: '"underline"',
    description:
      "Seven: underline, soft, pill, segmented, minimal, glass, liquid-glass (:31-38), each a class record in `buildVariantConfig` (:207-361). Only underline and minimal paint dividers, and only the glass pair reads the four glass props.",
  },
  {
    name: "size",
    type: "TabsSize",
    default: '"md"',
    description:
      "The shared `ControlSize` scale — xs, sm, md, lg, xl (:44, `common/theme/Theme.ts:381`) — mapped to padding, type, gap and icon size at :133-171. `md` and `lg` share `text-base`; `md` is a fix, not a typo: `text-md` is not a Tailwind class (:154).",
  },
  {
    name: "color",
    type: "TrueColor",
    default: '"blue"',
    description:
      "One of the 21 tones (`common/theme/Theme.ts:35-57`). It feeds the tabs’ text and fill (:131,:207-361), the glass ring (:522-524), the focus ring (:128-131) and, through `actionsColor`, the action lane (:391).",
  },
  {
    name: "orientation",
    type: "TabsOrientation",
    default: '"horizontal"',
    description:
      "`horizontal` or `vertical` (:45). It becomes the tablist’s `aria-orientation` (:698,:773), swaps the arrow keys (:434-440), puts the actions below the column instead of beside it (:761-829) and ignores `justify` (:532-536).",
  },
  {
    name: "justify",
    type: "TabsJustify",
    default: '"start"',
    description:
      "start, center, end or between (:46) — flexbox classes on the horizontal bar’s list wrapper only (:532-536, applied at :681), where `between` also takes `w-full`.",
  },
  {
    name: "fullWidth",
    type: "boolean",
    default: "false",
    description:
      "Stretches that same wrapper to `w-full` (:537) and gives every tab `flex-1 justify-center` (:599), so the bar divides its width equally instead of packing to the start.",
  },
  {
    name: "className",
    type: "string",
    default: "—",
    description:
      "Appended to the root, after the variant container (:546-553).",
  },
  {
    name: "listClassName",
    type: "string",
    default: "—",
    description:
      "Appended to `baseList` — the wrapper the horizontal lane scrolls inside (:541, applied at :681) — not to the `role=\"tablist\"` element itself (:700-704). The vertical column builds its own classes (:768,:775-779) and never reads this prop, so the hook is horizontal-only.",
  },
  {
    name: "allowReselect",
    type: "boolean",
    default: "false",
    description:
      "When false, selecting the tab that is already active reports nothing (:411-413) — including an arrow that wraps onto it, which then only re-focuses (:471-477).",
  },
  {
    name: "panelIdPrefix",
    type: "string",
    default: '"tab-panel"',
    description:
      "The prefix on every panel id, so `tab-panel-deployments` (:584,:835). The tab’s own ids are `tab-{id}` and are not configurable (:609).",
  },
  {
    name: "showDividers",
    type: "boolean",
    default: "false",
    description:
      "A hairline between tabs, painted only by `underline` and `minimal` (:527-528) as an `aria-hidden` span (:663-673).",
  },
  {
    name: "hideUnderlineContainer",
    type: "boolean",
    default: "false",
    description:
      "Empties the underline variant’s container (:338), which is where that variant’s own classes live — no other variant is affected.",
  },
  {
    name: "containerClassName",
    type: "string",
    default: "—",
    description:
      "Replaces the variant’s container outright rather than adding to it, and therefore beats `hideUnderlineContainer` (:543-544).",
  },
  {
    name: "panelClassName",
    type: "string",
    default: "—",
    description:
      "Appended to the panel that is visible; the hidden ones keep the `hidden` class without it (:854).",
  },
  {
    name: "actionsColor",
    type: '"auto" | TrueColor',
    default: '"auto"',
    description:
      "`auto` follows the bar’s `color` (:391), which paints the whole action lane `text-{tone}-600` and lets the ghost IconButtons inherit it (:719,:789). Pass a tone to pin it, or set `color` on one action to exempt just that one (:730,:800).",
  },
  {
    name: "vibrancy",
    type: "GlassVibrancy",
    default: '"medium"',
    description:
      "Backdrop blur for the glass pair only (:512-519, `common/theme/glass.ts:24`). `liquid-glass` also raises the blur to `backdrop-blur-2xl` (:510-511).",
  },
  {
    name: "glassOpacity",
    type: "GlassOpacity",
    default: '"frosted"',
    description:
      "How much colour the frosted fill keeps (:516, `common/theme/glass.ts:38`). Note this one defaults to `frosted`, not to `clear` like some other glass surfaces.",
  },
  {
    name: "specularMode",
    type: "SpecularMode",
    default: '"none"',
    description:
      "none, classic or halo (`common/theme/glass.ts:46`) — painted on every tab as an absolutely positioned, `aria-hidden` layer (:525,:623-631).",
  },
  {
    name: "radius",
    type: "TabsRadius",
    default: '"md"',
    description:
      "The corner of the glass pills (:47,:197-205, read at :327). The other five variants carry their own radii and ignore it.",
  },
  {
    name: "…HTML attributes",
    type: "not spread",
    default: "—",
    description:
      "There is no pass-through: `TabsProps` extends nothing, and the component takes no `...rest` (:74-116,:363-387), so an unknown prop is dropped in silence. The four `*ClassName` props are the only escape hatches: nothing Tabs renders carries a `data-*` attribute, and `styles.css` has no rule that reads the component — the only `[role\"tablist\"]` / `[role\"tab\"]` rules in it are scoped under `.kit-terminal-tabs` (styles.css:1501-1506), a class Terminal paints and Tabs never does. Tabs’ own root class is a bare `tabs` (:547) that no stylesheet defines.",
  },
];

/** `TabItem` (:60-72), in declaration order — note `trailingAction` comes first. */
export const TAB_ITEM_PROPS: PropDoc[] = [
  {
    name: "trailingAction",
    type: "ReactNode",
    description:
      "A chip — a close control, usually — rendered *outside* the tab button, absolutely positioned at its right edge, with `pr-10` reserved on the button to make room (:648-659,:615).",
  },
  {
    name: "id",
    type: "string",
    default: "required",
    description:
      "The value `onChange` reports and the suffix of both ids this bar generates: `tab-{id}` on the button, `{panelIdPrefix}-{id}` on the panel (:609,:584,:835).",
  },
  {
    name: "label",
    type: "ReactNode",
    default: "required",
    description:
      "The tab’s text, truncated (:634). Nothing sets `aria-label` on a tab, so the accessible name is what the button contains: label, then description, then badge (:633-643).",
  },
  {
    name: "textValue",
    type: "string",
    description: "Plain-text label for the overflow menu when label is rich content.",
  },
  {
    name: "overflowAction",
    type: "{ label: string; onClick: () => void }",
    description: "An action for a hidden tab, such as closing an open file.",
  },
  {
    name: "icon",
    type: "string | ReactElement",
    description:
      "A registry name rendered through the kit’s renderer, or your own element — which has the size classes merged into its own rather than replaced (:562-578).",
  },
  {
    name: "description",
    type: "ReactNode",
    description:
      "A smaller, faded second line inside the same button (:635-639), so it joins the tab’s accessible name.",
  },
  {
    name: "badge",
    type: "string | number",
    description:
      "A kit `Badge` mounted inside the button (:641-643). Digits survive translation; a word does not — and it is read out as part of the tab’s name.",
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description:
      "A native `disabled` button (:612): no click, no tab stop, and the arrows step over it (:454). The styling is per variant (:207-361).",
  },
  {
    name: "panel",
    type: "ReactNode",
    description:
      "Content for the panel below the bar. With no panel the tab prints no `aria-controls` (:611) and no panel element is mounted at all (:831-834) — an honest link, not a dangling one.",
  },
  {
    name: "badgeColor",
    type: "TrueColor",
    description:
      "The `Badge`’s tone, separate from the bar’s `color` (:642).",
  },
  {
    name: "actions",
    type: "TabItemAction[]",
    description:
      "Contextual controls for this tab. Only the *selected* tab’s actions are rendered (:559), in a lane that is a second `ScrollArea` beside the tabs (:709-758).",
  },
];

/** `TabItemAction` (:49-58) — every member optional. */
export const TAB_ITEM_ACTION_PROPS: PropDoc[] = [
  {
    name: "id",
    type: "string",
    description:
      "The React key; without one the index stands in (`tab-action-{i}`) (:724,:729).",
  },
  {
    name: "label",
    type: "ReactNode",
    description:
      "A string label becomes both the tooltip and the `aria-label` (:732-744). A node does neither, so an unnamed action is announced as “Action 2” (:743) — pass a string, or bring your own `node` with its own name.",
  },
  {
    name: "node",
    type: "ReactNode",
    description:
      "Anything, rendered verbatim in the lane; when it is set, `icon` and `onClick` are ignored (:52,:723-726). It is your markup, so it is your semantics and your focus stop.",
  },
  {
    name: "icon",
    type: "string | ReactElement",
    description:
      "Without `node`, an action with an icon becomes a ghost `IconButton` at the bar’s size (:728-738).",
  },
  {
    name: "onClick",
    type: "() => void",
    description:
      "The button’s handler; missing becomes a no-op rather than an uncontrolled button (:745,:815).",
  },
  {
    name: "color",
    type: "TrueColor",
    description:
      "Per-action override of `actionsColor` (:730,:800).",
  },
  {
    name: "active",
    type: "boolean",
    default: "false",
    description:
      "`aria-pressed` on the button plus the kit’s ghost-active fill (:739,:746-753).",
  },
];

/**
 * Only the keys the component compares (:432-480) plus what the markup gets
 * from being a `<button>`; Tabs installs no other handler — no `onKeyDown` on
 * the tabs themselves, no type-ahead, no Escape.
 */
export const KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action: (
      <>
        Reaches the bar. The tablist is a tab stop of its own (:697,:772) and the
        selected tab holds <C>tabIndex=&quot;0&quot;</C> while every other tab
        holds <code>-1</code> (:618), so one stop carries the selection. From
        there <Kbd>Tab</Kbd> leaves the selected tab and reaches the action
        buttons.
      </>
    ),
  },
  {
    keys: ["Enter", "Space"],
    action: (
      <>
        Activates the focused tab. Tabs adds no handler for these: each tab is a
        native <code>&lt;button type=&quot;button&quot;&gt;</code> whose click
        calls <C>selectTab</C> (:607,:617), so the browser’s own activation is
        what fires.
      </>
    ),
  },
  {
    keys: ["→", "↓"],
    action: (
      <>
        Selects the next enabled tab, skipping disabled ones and wrapping at the
        end (:436,:454,:469); in a vertical bar these two are the forward keys
        (:435). The arrows <em>select</em> — the APG’s automatic activation — and
        focus follows the selection after the paint, which is why a controlled
        bar only moves when its owner does (:397-403,:420-430).
      </>
    ),
  },
  {
    keys: ["←", "↑"],
    action: (
      <>
        Selects the previous enabled tab, wrapping at the start (:440,:439,:469).
        A single enabled tab does not “move” at all: it is re-focused and nothing
        is reported (:471-477).
      </>
    ),
  },
  {
    keys: ["Home"],
    action: (
      <>
        Jumps to the first enabled tab (:445,:461). The key is consumed, so the
        page does not scroll out from under the reader (:453).
      </>
    ),
  },
  {
    keys: ["End"],
    action: <>Jumps to the last enabled tab (:447,:463).</>,
  },
];

/** The labelling patterns that work, as source. */
const SR_SAMPLE = `import { Tabs } from "@cjlapao/ui-kit";

// Nothing sets aria-label on a tab: the name is what the button contains.
export const ReleaseBar = () => (
  <Tabs
    items={[
      {
        id: "deployments",
        // label + description + badge are all inside the button, so a reader
        // hears "Deployments Active release rings Live".
        label: "Deployments",
        description: "Active release rings",
        badge: "Live",
        // With a panel, aria-controls and the tabpanel are wired for you.
        panel: <Deployments />,
      },
      {
        // No panel: the tab prints no aria-controls at all (:611).
        id: "docs",
        label: "Docs",
      },
    ]}
    actionsColor="auto"
  />
);

// Name your actions — an action with no string label is announced as "Action 2".
const actions = [
  { id: "create", icon: "Add", label: "Create release" },
  { id: "sync", icon: "Reset", label: "Sync status", active: true },
];`;

export const TabsPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Tabs"
      description="Switch between panes with icons, descriptions, badges and contextual actions pinned to the selected tab. Seven variants — including glass and liquid glass — plus the shared control scale, tone, orientation and justify; a crowded bar and tall panels scroll on the kit's own ScrollArea, and the arrow keys select rather than merely moving focus."
    />

    <TabsPlayground />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Every variant"
        description="All seven variants at one tone and size, on a backdrop so the glass fills have something to blur."
        code={everyVariantCode}
        filename="EveryVariant.tsx"
      >
        <EveryVariant />
      </ExampleCard>
      <ExampleCard
        title="Size ladder"
        description="The shared sm / md / lg scale with icons, underline variant."
        code={sizeLadderCode}
        filename="SizeLadder.tsx"
      >
        <SizeLadder />
      </ExampleCard>
      <ExampleCard
        title="Every tone"
        description="All 21 true colours, underline at sm."
        code={everyToneCode}
        filename="EveryTone.tsx"
      >
        <EveryTone />
      </ExampleCard>
      <ExampleCard
        title="Orientation"
        description="The same soft bar running horizontally and vertically — the vertical column moves the actions below the tabs and ignores justify."
        code={orientationCode}
        filename="Orientation.tsx"
      >
        <Orientation />
      </ExampleCard>
      <ExampleCard
        title="States"
        description="Icon, description, badge, a disabled tab and contextual actions on the selected tab."
        code={statesCode}
        filename="States.tsx"
      >
        <States />
      </ExampleCard>
      <ExampleCard
        title="Glass"
        description="Glass with a classic highlight and liquid glass with a halo — the selected tab carries a tone ring, every tab inherits the control's own tone."
        code={glassCode}
        filename="Glass.tsx"
      >
        <Glass />
      </ExampleCard>
      <ExampleCard
        title="Keyboard"
        description="Automatic activation, counted: the arrows move the selection, the disabled tab is stepped over, and a wrap onto the tab you are on only reports when allowReselect is on."
        code={keyboardCode}
        filename="Keyboard.tsx"
      >
        <Keyboard />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The bar is a real <code>role=&quot;tablist&quot;</code> carrying{" "}
          <C>aria-orientation</C> (:696-698,:771-773) over{" "}
          <code>role=&quot;tab&quot;</code> buttons that each report{" "}
          <C>aria-selected</C> (:610) and hold <code>tabIndex</code> 0 only while
          selected — the rest sit at <code>-1</code> so the selection is one tab
          stop, not a queue (:618). A tab with a <C>panel</C> wires{" "}
          <C>aria-controls</C> to <code>{`{panelIdPrefix}-{id}`}</code>; the panel
          answers with <code>role=&quot;tabpanel&quot;</code>, that{" "}
          <C>id</C> and <code>aria-labelledby=&quot;tab-&#123;id&#125;&quot;</code>{" "}
          (:840-842). A tab <em>without</em> a panel prints no{" "}
          <C>aria-controls</C> at all (:611,:831-834) — the link is absent rather
          than dangling.
        </p>
        <p>
          Inactive panels stay mounted with the <C>hidden</C> attribute,{" "}
          <C>aria-hidden=&quot;true&quot;</C> <em>and</em> the Tailwind{" "}
          <code>hidden</code> class (:843-844,:854): their content leaves the
          accessibility tree, but its effects and subscriptions keep running, so a
          panel that polls keeps polling. Decorative layers stay out of the way:
          the glass specular (:623-631) and the dividers (:665) are{" "}
          <C>aria-hidden</C>.
        </p>
        <p>
          No tab gets an <C>aria-label</C>, so its name is everything inside it:
          label, description and badge text run together (:633-643). That is fine
          — it is also why a <C>badge</C> holding a word is a word in every tab
          name, and why an <em>action</em> with no string label is announced as{" "}
          <code>Action 2</code> (:740-744,:810-814). Actions are ghost{" "}
          <C>IconButton</C>s, and only carry <C>aria-pressed</C> when you mark
          them <C>active</C> (:739,:809).
        </p>
        <p>
          One honest wrinkle: the tablist container is itself focusable —{" "}
          <C>tabIndex=&quot;0&quot;</C> at :697 and :772 — so a reader tabbing
          into the bar lands on the container as well as on the selected tab.
        </p>
        <A11yCode code={SR_SAMPLE} filename="Tabs.a11y.tsx" />
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <KeyboardSupportTable bindings={KEYBOARD} />
        <p>
          Those are all the keys the component compares (:432-480). Any other key
          returns untouched, with no <C>preventDefault</C> (:450-452) — except
          that the arrows and <Kbd>Home</Kbd>/<Kbd>End</Kbd> are consumed{" "}
          <em>before</em> the all-disabled check (:453 vs :455-457), so a bar
          whose tabs are every one of them disabled still swallows them. There is
          no type-ahead, no <Kbd>Escape</Kbd> and no <C>onKeyDown</C> on the tabs
          themselves; the only handler is the one on the tablist (:699,:774).
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          <C>Tabs</C> speaks no strings of its own: <C>label</C>,{" "}
          <C>description</C>, <C>badge</C>, <C>panel</C> and an action&apos;s{" "}
          <C>node</C> are all yours, and there is no <C>t()</C> lookup and no
          built-in copy anywhere in the file. The one line the component writes is
          the fallback <C>aria-label</C> for an action with no string label —{" "}
          <code>{"Action ${idx + 1}"}</code> (:743,:813), English and an ordinal.
          Give every action a string <C>label</C> and it never appears.
        </p>
        <p>
          Numbers are locale-safe in the sense that they are yours: a numeric{" "}
          <C>badge</C> is passed to <C>Badge</C> as a number (:641-643), so
          grouping and digit style are the <C>Badge</C>&apos;s question, not the
          bar&apos;s.
        </p>
        <p>
          RTL has two halves. The layout follows the writing direction where it
          uses flexbox: <C>justify</C> is <code>justify-center</code>,{" "}
          <code>justify-end</code> and <code>justify-between</code> on the main axis
          (:532-536), so <em>end</em> really is the end of the line. The keyboard
          and the chip are not: <code>ArrowRight</code> means &ldquo;next&rdquo;
          in both directions (:436,:440) with no <C>dir</C> check anywhere, so in
          a right-to-left bar the forward key is the arrow pointing backwards;
          and the trailing chip is offset with the physical{" "}
          <code>pr-10</code> / <code>right-1</code> pair (:615,:656), so it stays
          on the physical right. A localized bar is a well-named bar; nothing here
          needs transliterating, because nothing here is text.
        </p>
      </A11yTopic>
    </A11ySection>

    <PropsTable props={TABS_PROPS} title="Tabs" />
    <PropsTable props={TAB_ITEM_PROPS} title="TabItem — the entries of items" />
    <PropsTable props={TAB_ITEM_ACTION_PROPS} title="TabItemAction — the entries of an item's actions" />

    <p className="text-xs opacity-70">
      Disabled tabs are natively <code>disabled</code> — inert to clicks, absent
      from the tab order, stepped over by the arrows (:454,:612). Actions belong
      to the <em>selected</em> tab only (:559), and an action with a{" "}
      <C>node</C> bypasses <C>icon</C> and <C>onClick</C> entirely (:52). Crowded
      bars scroll: without actions the whole bar is one <C>ScrollArea</C> lane,
      with them the tabs take the free space and the actions a lane of their own
      (:690-758) — though the cap that lane is given, <code>max-w-tab-actions</code>{" "}
      (:713), is a class no stylesheet defines; the utility the kit actually
      ships is <code>tab-actions-cap</code> (<code>styles.css:1073-1078</code>),
      so the actions lane is uncapped today. The lane also carries a fixed{" "}
      <code>id=&quot;tab-item-actions-end&quot;</code> (:716,:786) — harmless,
      since nothing points at it, but two bars on one page repeat it.
    </p>
  </div>
);

export default TabsPage;
