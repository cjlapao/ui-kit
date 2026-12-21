import React from "react";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
  type PropDoc,
} from "../../shared/A11ySections";
import { ContentActionsPlayground } from "./ContentActionsPlayground";
import AgentHeader from "./examples/AgentHeader";
import agentHeaderCode from "./examples/AgentHeader.tsx?raw";
import { NoActions } from "./examples/NoActions";
import noActionsCode from "./examples/NoActions.tsx?raw";
import { ScrollingActions } from "./examples/ScrollingActions";
import scrollingActionsCode from "./examples/ScrollingActions.tsx?raw";
import StableActions from "./examples/StableActions";
import stableActionsCode from "./examples/StableActions.tsx?raw";

export const ContentActionsPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Content Actions"
      description="A neutral two-region layout: content yields width as the actions grow, and the actions stay on one row, scrolling sideways when space runs out. It is deliberately inert — no surface, no padding, no ARIA role and no key handling of its own — so it can sit inside any card, header or row without arguing with it."
    />
    <ContentActionsPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Growing actions"
        description="Adjust the width or drag the preview corner, then hover each action. ExpandableButton grows as its label slides out, and the content gives up exactly that much width. The surrounding border belongs to this example — ContentActions adds no surface or padding."
        code={agentHeaderCode}
        filename="AgentHeader.tsx"
      >
        <AgentHeader />
      </ExampleCard>
      <ExampleCard
        title="Stable actions row"
        description="The same header twice — title, three-line description, three actions — so the only difference on screen is `actionsWidth` on the row. Hover the top row and the title gives up the label's width while the description gains a line, exactly as the component is documented to. Hover the bottom row and nothing reflows: the row is pinned at the actions' resting widths plus the room one reveal needs — the widest of them, since only one label is ever out — and the label springs into space that was already reserved (styles.css:1158-1185, internal/ActionsReserve.tsx). That space is the widest reveal plus ten percent of headroom on it, which `reserveMargin` lets you raise. The room is held once for the row rather than once per action, which is the only way this is affordable: a row holding every label's width at rest would just be the expanded row. And the cluster is packed against the trailing edge of that pin, so the icons sit exactly where an `auto` row puts them while the reveal grows back toward the edge into room that is already there. What it costs is one label's worth of empty row at rest, and one label out at a time: arriving at the second closes the first."
        code={stableActionsCode}
        filename="StableActions.tsx"
      >
        <StableActions />
      </ExampleCard>
      <ExampleCard
        title="Actions omitted"
        description="With no actions prop there is no second region at all: the presence test at :30 rejects undefined, null and false alike, and the row is skipped at :45 rather than rendered empty — so no gap is left behind where it would have been."
        code={noActionsCode}
        filename="NoActions.tsx"
      >
        <NoActions />
      </ExampleCard>
      <ExampleCard
        title="Row that scrolls"
        description="Six actions in a 320 px box. flex-nowrap and [&amp;&gt;*]:shrink-0 (:52) forbid both wrapping and squashing, so the row overflows into a scroll area instead. Tab to the right-hand buttons and the browser scrolls them into view — the row is a scroll container, not a clip."
        code={scrollingActionsCode}
        filename="ScrollingActions.tsx"
      >
        <ScrollingActions />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          There is no <C>role</C>, no <C>aria-*</C> and no <C>tabIndex</C> anywhere in
          the 68 lines of <C>ContentActions.tsx</C>: the root, the content region and
          the actions region are plain <C>div</C>s (<C>:41-62</C>), which is exactly
          what a layout primitive should be. The kit&rsquo;s own test is the guardian of
          that — it asserts <C>queryByRole(&quot;toolbar&quot;)</C> is null after
          rendering its actions (<C>ContentActions.test.tsx:40</C>) and repeats the
          check for every alignment (:57). A <C>toolbar</C> role would be a promise this
          component cannot keep: the ARIA pattern expects arrow keys to move focus
          between the items, and nothing here moves focus at all.
        </p>
        <p>
          So the names have to arrive with the actions. The playground&rsquo;s{" "}
          <C>ExpandableButton</C>s get theirs from the same fallback chain as everyone
          else (<C>aria-label</C> → <C>srLabel</C> → the string label, ExpandableButton.tsx:545-546)
          and an sr-only span keeps that name while the visible label is{" "}
          <C>aria-hidden</C> in its collapsed state (:520-526,:673); a plain{" "}
          <C>&lt;button&gt;Edit&lt;/button&gt;</C> is named by its text and works just as
          well, which is what the kit&rsquo;s test does (ContentActions.test.tsx:38). Order is DOM order and
          nothing else: content first, actions second, with the test pinning{" "}
          <C>firstElementChild.textContent</C> (ContentActions.test.tsx:37). Two absences are load-bearing — an
          omitted <C>actions</C> region is not in the tree at all (:45), so no empty
          group is announced, and the sideways scroll at :52 hides buttons{" "}
          <em>visually</em> only: clipped actions remain in the accessibility tree and
          scroll into view when focused.
        </p>
        <p>
          A <C>stable</C> row adds two controls to the DOM and neither to the tree. The pair
          that prices one reveal is two real <C>&lt;button&gt;</C>s — the same action pinned
          closed and the same action pinned open — inside an <C>aria-hidden</C> span that is
          0×0, clipped and <C>visibility: hidden</C> (<C>ExpandableButton.tsx:698-708</C>,
          <C>styles.css:1204-1222</C>): laid out faithfully enough to be measured, painted
          nothing, unhittable, unfocusable, and invisible to the row&rsquo;s scroll area too,
          so the row&rsquo;s own box stays the only box in the layout and the actions still
          announce exactly one button each, with one name each. The live control is never the
          thing measured: it is the box a reveal resizes, so a pool read from it is a pool
          read from wherever the spring happened to be. That the pair rather than the
          control sets the width is what the kit&rsquo;s tests pin — for the row
          (&ldquo;holds the room one reveal costs and leaves the regions alone&rdquo;,
          ContentActions.test.tsx:81) and for the control (&ldquo;renders the measuring copy
          as geometry, not as a second control&rdquo;, ExpandableButton.test.tsx:760).
        </p>
        <A11yCode filename="NamingActions.tsx" code={NAMING_CODE} />
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          <C>ContentActions.tsx</C> compares no key and installs no listener: no{" "}
          <C>onKeyDown</C>, <C>onKeyUp</C>, <C>onKeyPress</C> or{" "}
          <C>addEventListener</C> appears in the file, and it never moves focus, traps
          it, or restores it. Everything below is the browser doing its ordinary thing
          with two divs — the value the component adds is in what it declines to
          interfere with.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["tab"],
              action: (
                <>
                  Into the actions in DOM order (:57 renders the nodes untouched) and
                  out again. The row is a scroll container (<C>overflow-x-auto</C>, :52),
                  so focusing a button that has scrolled past the edge brings it into
                  view — the reason a clipped row is still reachable.
                </>
              ),
            },
            {
              keys: ["arrow"],
              action: (
                <>
                  Nothing, and that is the point. A real toolbar moves focus between its
                  items with the arrow keys; this component implements none of that,
                  which is precisely why it claims no toolbar role (:36-60, pinned by{" "}
                  <C>ContentActions.test.tsx:40</C>,:66). Arrow keys do whatever the
                  focused control itself does with them.
                </>
              ),
            },
            {
              keys: ["Any"],
              action: (
                <>
                  Nothing at this level. No key is compared between the root (
                  <C>:41</C>) and the actions region (<C>:60-62</C>), so{" "}
                  <C>Enter</C>, <C>Space</C> and <C>Escape</C> reach the buttons
                  unhandled — and <C>&#123;...rest&#125;</C> at :42 means{" "}
                  <C>onKeyDown</C> passed from outside lands on the root div, where the
                  browser&rsquo;s bubbling gives the actions first refusal.
                </>
              ),
            },
          ]}
        />
        <p>
          If a row of actions genuinely needs arrow-key navigation, the role and the
          key handling belong to the consumer — a wrapper that owns both, with a
          documented focus order. Adding the role to this component would advertise a
          behaviour no one implemented.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          The component owns no strings. There is nothing to translate, no{" "}
          <C>useKitT</C> and no key into <C>common/i18n/builtIn/</C>: its entire
          vocabulary is Tailwind classes and the three <C>data-slot</C> markers (
          <C>:43</C>,<C>:46</C>,<C>:52</C>) that let a consumer style the regions
          without depending on internal class names. Text arrives only as{" "}
          <C>children</C> and <C>actions</C> and is rendered untouched (
          <C>:47</C>,<C>:61</C>) — whatever language the application is in, the component
          repeats it faithfully.
        </p>
        <p>
          Direction comes for free because both rows are flex rows (
          <C>flex</C> at <C>:44</C> and <C>:56</C>), and a flex row follows the writing
          mode: with <C>dir=&quot;rtl&quot;</C> the content sits at the right and the
          actions at the left, with no prop to flip and no class to undo. The horizontal
          distribution is direction-agnostic too — <C>flex-1</C> on the content (
          <C>:46</C>) and <C>flex-initial</C> on the actions (<C>:56</C>) are logical,
          and so is <C>gap</C>, which is why the same five classes serve both
          directions. <C>align</C> stays what it always is, the cross axis (
          <C>:44</C>), so it never quietly becomes a start/end knob under RTL. Line
          breaking is left where it belongs: <C>truncate</C> and <C>line-clamp-*</C> are
          classes the caller passes in, so a CJK title breaks as CJK text should and the
          content region&rsquo;s <C>min-w-0</C> (<C>:46</C>) is what makes shrinking
          possible in the first place.
        </p>
        <A11yCode filename="RightToLeft.tsx" code={RTL_CODE} />
      </A11yTopic>

      <A11yTopic title="The flex chain">
        <p>
          Four declarations decide everything here. The root is{" "}
          <C>flex min-w-0 flex-nowrap</C> (<C>:44</C>); the content is{" "}
          <C>min-w-0 flex-1</C> (<C>:46</C>); the actions are{" "}
          <C>flex min-w-0 flex-initial flex-nowrap items-center overflow-x-auto</C>{" "}
          with <C>[&amp;&gt;*]:shrink-0</C> (<C>:56</C>); and <C>gap</C> is applied to
          both rows from one map (<C>:44</C>,<C>:57</C>). The <C>min-w-0</C> appears
          three times because a flex item&rsquo;s default minimum size is its content —
          without it, one long word in the title would widen the whole component instead
          of truncating, and no amount of <C>truncate</C> on the child would help.
        </p>
        <p>
          <C>flex-initial</C> on the actions row (<C>:56</C>) is <C>0 1 auto</C>: it
          takes its content width, never grows past it, and may shrink to fit the
          container. Since its children are <C>shrink-0</C>, shrinking the row can only
          mean one thing — the row scrolls (<C>overflow-x-auto</C>) rather than squashing
          an icon into 12 pixels. That pair is the whole contract: actions keep their
          intrinsic widths, content gives up its width first, and nothing wraps.
          Meanwhile the component adds no padding, no margin and no surface of its own (
          <C>:40-64</C>), so it inherits the rhythm of whatever card holds it, and nothing
          animates from this file: there is no <C>transition</C>, <C>animate</C> or{" "}
          <C>motion-reduce</C> class in it, so the motion in these examples comes from the
          buttons the caller supplies — and, in a stable row, from the label alone. The row
          itself has nothing to animate: its box never changes.
        </p>
        <p>
          <C>actionsWidth=&quot;stable&quot;</C> is the one declaration in this chain that
          is worth nothing at rest and everything during a reveal: <C>flex-basis</C> of{" "}
          <C>--ca-base</C> plus <C>--ca-pool</C> (<C>styles.css:1181-1185</C>). The base is
          what the row costs with nothing revealed — its children side by side, gaps and
          the row&rsquo;s own padding included — and the pool is the widest single reveal
          its actions measured, plus <C>reserveMargin</C> percent of headroom on it —
          ten unless the caller says otherwise, because the room is measured
          once and then trusted (<C>internal/ActionsReserve.tsx:129-149</C>,
          <C>:243-264</C>). The headroom is on the room and never on the label: the
          control still opens to the width it measured, so asking for air around a
          reveal cannot stretch the reveal. The row is pinned at the sum, so nothing a
          label does can move it, and <C>justify-content: safe flex-end</C> spends the
          room that sum parked{" "}
          <em>ahead</em> of the actions rather than leaving it behind them: the icons sit
          exactly where an <C>auto</C> row puts them, and the reveal grows back toward the
          edge into space that is already there. A box that stays flush has to put its room
          somewhere, and the only side free to hold it is the one nothing is aligned to.{" "}
          <C>safe</C> is what keeps the pin honest: overflow past the leading edge of a{" "}
          <C>flex-end</C> row is out of reach of the row&rsquo;s own <C>overflow-x-auto</C>,
          so on overflow the packing falls back to the start instead of hiding content.
        </p>
        <p>
          The pin replaced a <C>padding-inline-start</C> that gave the width back as the
          label track took it. Two transitions cancelling each other hold only while both
          clocks agree, and starting a second reveal while the first label is still closing
          restarts one and not the other — measured in a browser, up to 4px of the
          description, on the hover a reader actually performs. A box that nothing can
          resize cannot fall out of step, which is why the row now carries no{" "}
          <C>transition</C> at all. Three things still hold the stillness, and a browser
          found each of them by breaking it. One action reveals at a time
          (<C>internal/ActionsReserve.tsx:200-210</C>), which is what makes the room one
          label rather than the sum of them: with two able to be out together the room would
          have to be their sum, and this paragraph would be about a permanently wider row
          instead. The label opens to the measured number rather than to <C>1fr</C>, both
          ends of the trip written back onto the control by the row that measured it (
          <C>ExpandableButton.tsx:467-474</C>, styles.css:1134,:1333) — the room is one
          reveal plus its headroom, so a track that runs past its own mark has left
          it, and a reveal that
          has left the room is content overflowing a <C>flex-end</C> row: the whole cluster
          at the other edge for a frame. And the parts that change width ride the
          row&rsquo;s easing rather than the control&rsquo;s spring (
          <C>internal/ActionsReserve.tsx:110</C>, styles.css:1276,:1296-1297) — an
          overshoot past the mark is that same overflow in miniature, and it was 11px at the
          top of the arc, which is a line of the description for a moment. The{" "}
          <C>transform</C> keeps the spring: nothing it does changes a width.
        </p>
      </A11yTopic>
    </A11ySection>

    <PropsTable props={CONTENTACTIONS_PROPS} />
  </div>
);

/**
 * The API as declared at :13-16 and in `ContentActionsLayoutProps` — its own props plus the six from the shared layout type, with the pass-through and the
 * absences named rather than glossed.
 */
export const CONTENTACTIONS_PROPS: PropDoc[] = [
  {
    name: "children",
    type: "ReactNode",
    default: "— renders an empty content region",
    description: (
      <>
        Whatever fills the flexible region (:43). The region adds{" "}
        <C>min-w-0 flex-1</C> and nothing else (:42), so truncation,{" "}
        <C>line-clamp</C> and line breaking stay in the caller&rsquo;s hands.
      </>
    ),
  },
  {
    name: "actions",
    type: "ReactNode",
    default: "— absent (the region is not rendered)",
    description: (
      <>
        The single row of actions (:50). Rendered only when{" "}
        <C>actions != null &amp;&amp; typeof actions !== &quot;boolean&quot;</C> (
        <C>:31</C>,<C>:49</C>) — <C>undefined</C>, <C>null</C> and <C>false</C> all
        remove the region entirely, and each action must bring its own accessible name.
        An <C>ExpandableButton</C> in this row grows as its label slides out, and the
        content region is the flexible one, so the title gives up exactly that much
        width on hover; <C>actionsWidth</C> on the row holds the room the widest of
        those reveals needs instead, paid for once whatever anyone hovers.
      </>
    ),
  },
  {
    name: "actionsScrollArea",
    type: "boolean",
    default: "false",
    description: "Use the kit's horizontal ScrollArea for the actions instead of the native scroll container.",
  },
  {
    name: "onReservedWidthChange",
    type: "(width: number) => void",
    default: "—",
    description: "Receives the measured stable action width in pixels, including reveal headroom, or zero when stable reservation is disabled.",
  },
  {
    name: "gap",
    type: "ControlSize",
    default: "md",
    description: (
      <>
        <C>xs</C> <C>sm</C> <C>md</C> <C>lg</C> <C>xl</C> → <C>gap-1</C>…
        <C>gap-6</C> (<C>common/components/contentActions.ts:59-65</C>). Applied twice:
        between the two regions (<C>:44</C>) and between the actions themselves (
        <C>:57</C>).
      </>
    ),
  },
  {
    name: "align",
    type: '"start" | "center" | "end"',
    default: "start",
    description: (
      <>
        Cross-axis only — <C>items-start</C>, <C>items-center</C> or{" "}
        <C>items-end</C> (<C>:44</C> with the map at{" "}
        <C>contentActions.ts:66-71</C>). The horizontal split is{" "}
        <C>flex-1</C> versus <C>flex-initial</C> (<C>:46</C>,<C>:56</C>), not this prop.
      </>
    ),
  },
  {
    name: "contentClassName",
    type: "string",
    default: "— none added",
    description: (
      <>
        Appended to <C>min-w-0 flex-1</C> on the content region (<C>:46</C>).{" "}
        <C>overflow-hidden</C> is the one that matters: without it a long word widens
        the flex item instead of ellipsizing the title.
      </>
    ),
  },
  {
    name: "actionsClassName",
    type: "string",
    default: "— none added",
    description: (
      <>
        Appended to the actions row&rsquo;s own classes (:58) — the hook for anything
        beyond <C>flex-nowrap</C>, <C>items-center</C> and <C>overflow-x-auto</C> (
        <C>:56</C>).
      </>
    ),
  },
  {
    name: "actionsWidth",
    type: '"auto" | "stable"',
    default: "auto",
    description: (
      <>
        How the row holds its width while an action reveals more of itself (
        <C>components/contentActions.ts:29-43</C>,<C>:53</C>). <C>auto</C> lets the row grow with the reveal, and the
        row is the inflexible one, so that width comes out of the content. <C>stable</C>{" "}
        pins the row instead, at its own resting width plus the room one reveal needs:
        each action measures a pinned closed and a pinned open render of itself, and the
        row reads its resting span off those same pinned renders
        (<C>components/internal/ActionsReserve.tsx</C>), so the box is fixed before any
        label moves and a reveal spends room that is already there rather than buying
        more. The cluster is then packed against the trailing edge of the pin, so the
        icons sit exactly where an <C>auto</C> row puts them and the empty room waits
        ahead of them (<C>styles.css:1181-1185</C>). What it costs is one label&rsquo;s
        worth of empty row at rest, and one label out at a time — which is what makes one
        label&rsquo;s worth enough — and the actions ahead of a reveal sliding along with
        it. Two caveats, both honest: a <C>flexBasis</C> or <C>width</C> from{" "}
        <C>actionsClassName</C> replaces the pin and voids the invariant, a{" "}
        <C>justifyContent</C> moves the room back behind the cluster, and an action whose{" "}
        <C>expandOn</C> is <C>&quot;click&quot;</C> or whose <C>expanded</C> is
        caller-owned is already counted at rest, so it has nothing to reserve.
      </>
    ),
  },
  {
    name: "reserveMargin",
    type: "number",
    default: "10",
    description: (
      <>
        Percentage of headroom on the room a <C>stable</C> row parks (
        <C>components/contentActions.ts:44-56</C>,
        <C>components/internal/ActionsReserve.tsx:243-256</C>): the widest reveal times{" "}
        <C>1 + reserveMargin / 100</C>, rounded up once. The room is a measurement the
        row has to trust for the rest of its life — a font that swaps in after the
        first reading, a zoom, a label that arrives a hair wider — and a room that
        turns out too small is not a quiet failure: the label has left it, and a row
        packed <C>safe flex-end</C> answers overflow by moving the whole cluster to the
        other edge for a frame. So the number is allowed to be generous, and generous
        about empty space only: the label opens to the width it measured, never to the
        room (<C>ExpandableButton.tsx:467-474</C>), which is why{" "}
        <C>reserveMargin=&#123;50&#125;</C> buys a wider row at rest and exactly the
        same reveal. Clamped to 0–100 — past that the row is empty on purpose and
        asking — and <C>0</C> parks precisely the widest reveal, which is what the mode
        cost before the margin existed. Only <C>actionsWidth="stable"</C> reads it;
        beside <C>auto</C> it changes nothing, not even the markup.
      </>
    ),
  },
  {
    name: "className",
    type: "string",
    description: (
      <>
        Merged <em>after</em> the layout classes on the root (:40), so it adds to{" "}
        <C>flex min-w-0 flex-nowrap</C> and the align/gap maps rather than replacing
        them; the kit&rsquo;s test pins that both survive (:40 of the test).
      </>
    ),
  },
  {
    name: "style",
    type: "CSSProperties",
    description: (
      <>
        Part of <C>&#123;...rest&#125;</C> on the root (:38) — the documented way to size
        the box around these regions, since the component never sizes itself.
      </>
    ),
  },
  {
    name: "aria-label",
    type: "string",
    default: "— none applied",
    description: (
      <>
        Passes through to the root div (:9,:38). With no role applied (:36-60) most
        assistive tech will not announce it, so a name on the wrapper is decoration:
        name the actions, not the layout.
      </>
    ),
  },
  {
    name: "role",
    type: "AriaRole",
    default: "— none applied",
    description: (
      <>
        Also just a pass-through (:13,:38). Adding <C>toolbar</C> here would promise
        arrow-key focus movement that nothing implements — the test asserts the role is
        absent (<C>ContentActions.test.tsx:40</C>,:66), so add it only together with the
        key handling that makes it true.
      </>
    ),
  },
  {
    name: "…div props",
    type: "HTMLAttributes<HTMLDivElement>",
    description: (
      <>
        Spread onto the root before the component&rsquo;s own attributes (:38), so{" "}
        <C>id</C>, <C>data-*</C> and event handlers land there (
        <C>ContentActions.test.tsx:47-58</C>) — but{" "}
        <C>data-slot</C> is written after the spread (:43) and always wins.
      </>
    ),
  },
  {
    name: "ref",
    type: "— none",
    description: (
      <>
        A plain function component (:19) with no <C>forwardRef</C> and no imperative
        handle; reach the regions through their <C>data-slot</C> markers (
        <C>:43</C>,<C>:46</C>,<C>:52</C>) if you need a node.
      </>
    ),
  },
];

const NAMING_CODE = `// The regions are unnamed divs. Name the things inside them instead.
<ContentActions
  actions={
    <>
      {/* ExpandableButton's visible label is aria-hidden while collapsed, so the
          name comes from aria-label -> srLabel -> the label string (:476). */}
      <ExpandableButton icon="Trash" label="Delete agent" srLabel="Delete agent" />
      <button onClick={save}>Save</button>
    </>
  }
>
  <h3 className="truncate">Brainstormer</h3>
</ContentActions>;

// Wrong: a role the component cannot honour. It claims arrow-key navigation and
// offers none, and the kit's own test asserts the role is absent.
<ContentActions role="toolbar" actions={row}>
  <h3 className="truncate">Brainstormer</h3>
</ContentActions>;`;

const RTL_CODE = `// Nothing to flip: both rows are flex rows, so they follow the writing mode.
<div dir="rtl">
  <ContentActions gap="sm" align="center" contentClassName="overflow-hidden" actions={row}>
    <h3 className="truncate text-lg font-semibold">المولّد</h3>
  </ContentActions>
</div>;

// The content now sits at the right and the actions at the left; gap, flex-1 and
// flex-initial are all logical, and align still means the vertical axis (:40).`;

export default ContentActionsPage;
