import React from "react";
import { Link } from "react-router-dom";
import { GridBackground } from "@cjlapao/ui-kit";
import {
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { AgentMapPlayground } from "./AgentMapPlayground";
import Fleet from "./examples/Fleet";
import fleetCode from "./examples/Fleet.tsx?raw";
import Selection from "./examples/Selection";
import selectionCode from "./examples/Selection.tsx?raw";
import LoadingAndEmpty from "./examples/LoadingAndEmpty";
import loadingAndEmptyCode from "./examples/LoadingAndEmpty.tsx?raw";
import Lattice from "./examples/Lattice";
import latticeCode from "./examples/Lattice.tsx?raw";
import ZoomAndDock from "./examples/ZoomAndDock";
import zoomAndDockCode from "./examples/ZoomAndDock.tsx?raw";

export const AgentMapPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Agent Map"
      description="One array of projects in, a monitoring card out: each project is a hub, each agent an orb on the ring around it, and the inspector, the tally line and the status legend all read from the same array. The card decides for itself how to fit what it is given — a focused layer past thirteen agents, a roster past twenty, a compact list when the column runs out of width — and every one of those parts is a real button, so the whole map is walkable without the component ever handling a key."
    />
    <AgentMapPlayground />
    <PropsTable
      props={[
        {
          name: "projects",
          type: "readonly AgentMapProject[]",
          description:
            "Required, and the only thing the card truly needs. A project is `{ id, name, agents }` and an agent is `{ id, name, status, activity, identity?, icon? }` — `status` is one of working, attention, blocked, idle or completed, and `activity` is the one-line sentence the orb and the inspector both print (AgentMap.tsx:21-29). Both ids must be unique across the fleet, because selection is keyed by agent id alone.",
        },
        {
          name: "singleProjectId",
          type: "string",
          description: "Show only the matching project, permanently expanded, even in a narrow container. Counts and agent selection are scoped to that project. An unknown ID shows the empty state; expansion controls are ignored while this mode is active.",
        },
        {
          name: "projects[].agents[].identity",
          type: "AiRobotIdentity",
          default: '"bop"',
          description:
            "Which robot character stands for this agent, in the orb, in the roster row and in the inspector avatar (AgentMap.tsx:26-27, 329). Ignored while `agentIcon` is set, and while the agent carries its own `icon`.",
        },
        {
          name: "projects[].agents[].icon",
          type: "IconName | ReactElement",
          description:
            "Which icon stands for this agent, making it a special agent: it draws this icon even in robot mode, at the same sizes, while its neighbours keep their robots (AgentMap.tsx:33-34, 383-387). In map-wide icon mode it overrides the `agentIcon` the rest of the fleet draws.",
        },
        {
          name: "expandedProjectId / defaultExpandedProjectId / onExpandedProjectChange",
          type: "string | null / string | null / (id: string | null) => void",
          description:
            "Which project is open. Controlled by default with `defaultExpandedProjectId` as the seed; pass `expandedProjectId` to hold it yourself and the map will only ever ask, through `onExpandedProjectChange` (AgentMap.tsx:32-34, 326). Opening is what turns a project into a ring — and past the ring&rsquo;s ceiling, into something else entirely (AgentMap.tsx:131-132).",
        },
        {
          name: "selectedAgentId / defaultSelectedAgentId / onAgentSelect",
          type: "string | null / string | null / (agent, project) => void",
          description:
            "Whose inspector is showing. The callback is handed the agent *and* its project, so a page can act on the pair rather than hunting for it (AgentMap.tsx:35-37, 327).",
        },
        {
          name: "onSelectionClear",
          type: "() => void",
          description:
            "The map&rsquo;s way of asking to shut the inspector: fired on a press that lands anywhere in the card but off a hub, an orb or a row, and on a hub toggle that closes an open project (AgentMap.tsx:38-39, 248-259, 326). A controlled `selectedAgentId` that nobody clears leaves the inspector open forever.",
        },
        {
          name: "renderAgentDetails",
          type: "(agent: AgentMapAgent, project: AgentMapProject) => ReactNode",
          description:
            "Your own rows, appended under the inspector&rsquo;s built-in name, status and current activity — a project-chat link, a retry button (AgentMap.tsx:40-41). The card never has to know what they are.",
        },
        {
          name: "ariaLabel",
          type: "string",
          default: '"Agent activity"',
          description:
            "The card&rsquo;s heading text, printed in the header&rsquo;s `strong` element (AgentMap.tsx:42, 162, 333). It is a visible title, not an `aria-label`: the card&rsquo;s landmark names come from the scroll areas, which are covered under Screen reader.",
        },
        {
          name: "live",
          type: "boolean",
          default: "false",
          description:
            "Adds the `● Live` chip to the header (AgentMap.tsx:43-44, 333). It is a claim the page makes about its data, so nothing infers it from how recently the fleet changed.",
        },
        {
          name: "scattered",
          type: "boolean",
          default: "false",
          description:
            "Deterministically scatters the hubs to fill the available area, shrinking them as one group when crowded (AgentMap.tsx:45-46). Same inputs, same layout — nothing jitters between renders.",
        },
        {
          name: "grid",
          type:
            "boolean | Pick<GridBackgroundProps, \"pattern\" | \"size\" | \"lineColor\" | \"dotSize\" | \"shimmer\" | \"opacity\" | \"fade\" | \"fadeStart\">",
          default: "dots on a 32px step",
          description:
            "The lattice behind the map, or `false` for none (AgentMap.tsx:47-48, 335). It is the standalone <Link to=\"/grid-background\">Grid Background</Link> component with its props passed straight through, so dots land on the crossings of the same lattice and switching pattern keeps the map aligned. `shimmer` animates dots only.",
        },
        {
          name: "gridTone",
          type: 'TrueColor | "auto"',
          default: '"auto"',
          description:
            'The lattice hue. `"auto"` follows `panelTone`, and an untinted card keeps the kit&rsquo;s blue (AgentMap.tsx:59-60); the resolved hue is written once as `--cj-agent-map-grid-color` on the viewport and the lattice reads it as a `var()` (AgentMap.tsx:334-335). `grid.lineColor` overrides it outright.',
        },
        {
          name: "glowTone",
          type: 'TrueColor | "none"',
          default: '"blue"',
          description:
            'The halo the card throws behind itself; `"none"` removes it entirely. Otherwise the hue is written as `--cj-agent-map-glow-color` (AgentMap.tsx:61, 334). A violet card can keep a blue lattice, and the other way round.',
        },
        {
          name: "panelVariant / detailsVariant / listVariant",
          type: "PanelVariant",
          default: "elevated / elevated / subtle",
          description:
            "The three surfaces independently: the card holding header, map and legend; the inspector; the roster and compact-list panels (AgentMap.tsx:49-52, 328-331).",
        },
        {
          name: "panelTone / detailsTone / listTone",
          type: "PanelTone",
          default: '"none"',
          description: "The hue of each of those three surfaces, set independently (AgentMap.tsx:53-56).",
        },
        {
          name: "raisedSurface",
          type: "boolean",
          default: "false",
          description:
            "Forwarded to the map&rsquo;s body Panel, forcing at least the first nested-panels depth step — the tinted-card-on-a-matching-background fix (AgentMap.tsx:57-58, 331).",
        },
        {
          name: "loading",
          type: "boolean",
          default: "false",
          description:
            "Marks the viewport `aria-busy` and puts a loading treatment over the map (AgentMap.tsx:67-68, 334). The header&rsquo;s counts become a pulsing placeholder rather than going stale, and the inspector is not drawn at all while the fleet is out (AgentMap.tsx:331-333, 358).",
        },
        {
          name: "loaderType",
          type: '"spinner" | "progress" | "skeleton"',
          default: '"spinner"',
          description:
            "`spinner` and `progress` pin a Loader overlay over the map while the content stays behind it; `skeleton` replaces the map with pulsing hub-shaped placeholders and draws no overlay (AgentMap.tsx:69-77, 336, 338). It is one treatment or the other, never both.",
        },
        {
          name: "loadingMessage",
          type: "string",
          description:
            "Names the overlay for assistive technology — the Loader&rsquo;s own label (AgentMap.tsx:78-79, 336). Worth setting: without it the region announces only the spinner&rsquo;s built-in name.",
        },
        {
          name: "loaderProgress",
          type: "number",
          description:
            "The 0–100 value of the bar under `loaderType=\"progress\"` and of nothing else (AgentMap.tsx:80-81, 336).",
        },
        {
          name: "skeletonProjects",
          type: "number",
          default: "3",
          description:
            "How many hub-shaped placeholders `loaderType=\"skeleton\"` draws (AgentMap.tsx:82-86). The plate itself is `aria-hidden`, so a screen reader waits on the `aria-busy` region instead of reading shapes.",
        },
        {
          name: "emptyProjects",
          type: "ReactNode",
          default: "built-in EmptyState",
          description:
            "Replaces the whole empty view when `projects` is empty — an `EmptyState` of your own, or anything else (AgentMap.tsx:62-64, 338). This is the card&rsquo;s only slot for copy at that size, so it is also where a translated empty view goes.",
        },
        {
          name: "noActiveAgentsMessage",
          type: "ReactNode",
          description:
            "Replaces the sentence shown when projects exist but nobody is working. The built-in one is chosen by whether the fleets have agents at all: &ldquo;No agents are assigned to these projects yet.&rdquo; or &ldquo;No agents are currently working.&rdquo; (AgentMap.tsx:62-64, 330). The region carries `role=\"status\"`, so it is announced when it appears (AgentMap.tsx:332).",
        },
        {
          name: "robotVariant",
          type: '"outline" | "solid"',
          default: '"solid"',
          description:
            "The robot style for every robot in the map — orbs, roster avatars, inspector avatar and the built-in empty state (AgentMap.tsx:65-66, 329, 338). Robots idle and pause themselves when the agent is not working, so movement means work rather than decoration. Ignored while `agentIcon` is set, and moot for agents drawing their own `icon`.",
        },
        {
          name: "agentIcon",
          type: "IconName | ReactElement",
          description:
            "Set to draw every agent as an icon instead of a robot — orbs, roster avatars, inspector avatar and the built-in empty state, each at the very same pixel size the robot uses (AgentMap.tsx:88-96, 383-387). Each agent may override with its own `icon` field in the fleet data; agents without one draw `agentIcon`. Unset keeps the AiRobots — except for special agents carrying their own `icon`, which always draw it. In map-wide icon mode `robotVariant` and `identity` are ignored.",
        },
        {
          name: "inspectorTitle",
          type: "ReactNode",
          default: '"Inspector"',
          description: "The heading above the selected agent&rsquo;s details. Its header includes actions to center the agent and close the inspector.",
        },
        {
          name: "inspectorWidth / inspectorResizable / inspectorMinWidth / inspectorMaxWidth / onInspectorWidthChange",
          type: "number / boolean / number / number / (width: number) => void",
          default: "280 / false / 180 / 900 / —",
          description: "Set the initial dock width, enable its SidePanel-style resize handle, configure the bounds and observe user changes. The handle supports arrow keys, Home and End while docked.",
        },
        {
          name: "inspectorMinMainWidth",
          type: "number",
          default: "360",
          description:
            "The map column&rsquo;s floor behind the dock/stack decision. The host reserves the default inspector width and its 16px gap when deciding whether to stack; resizing the inspector does not change that decision.",
        },
        {
          name: "inspectorStackBelow",
          type: "number",
          default: "fit-derived",
          description:
            "Replaces that comparison outright: stack while the map column&rsquo;s docked width falls below this many CSS pixels. `0` always docks beside the map, a large value always stacks below it (AgentMap.tsx:98-105, 197-204).",
        },
        {
          name: "narrowBelow",
          type: "number",
          default: "400",
          description:
            "The component width below which the map breaks into the compact project list (AgentMap.tsx:106-112, 136, 180). Only width triggers that break — a short container keeps the map and scrolls vertically. Raise it for wide sidebars, lower it for dense pages.",
        },
        {
          name: "zoomable",
          type: "boolean",
          default: "true",
          description:
            "Shows the zoom pill — fit, out, percentage, in — over the map and honours ctrl / ⌘ with the wheel (AgentMap.tsx:113-119, 322, 355). Zoom scales the canvas inside a fixed-size frame between 0.25 and 3, so the map keeps its horizontal scroll and gains vertical panning while zoomed (AgentMap.tsx:138-139).",
        },
        {
          name: "fullHeight",
          type: "boolean",
          default: "false",
          description:
            "Fills the height of a parent that has a defined one, sizing the canvas from what the viewport measures minus the notice above it (AgentMap.tsx:120-121, 184).",
        },
        {
          name: "minHeight",
          type: "number | string",
          description:
            "Floor for the map viewport (AgentMap.tsx:254-261). A number raises the 420px resting height and floors a smaller full-height parent; a CSS length like `40vh` rides on the viewport&rsquo;s own min-height, so percent and viewport floors work without anyone measuring them. Unset — or a value that is not a usable length — is no floor.",
        },
        {
          name: "fullWidth",
          type: "boolean",
          default: "true",
          description:
            "Fills the available width; `false` leaves the card at its intrinsic width (AgentMap.tsx:122-123, 329). It also decides whether the docked inspector&rsquo;s width is subtracted before the stacking comparison (AgentMap.tsx:197).",
        },
        {
          name: "className / style",
          type: "string / CSSProperties",
          description:
            "Added to the outermost `cj-agent-map` element, which is where `--stacked`, `--inspector-open`, `--full-height` and `--full-width` also live (AgentMap.tsx:124-125, 329).",
        },
      ]}
    />
    <section>
      <h2 className="mb-3 text-xl font-semibold">Examples</h2>
      <div className="flex flex-col gap-4">
        <ExampleCard
          title="A fleet, straight from the array"
          description="The whole map from one array: two projects, eleven agents, and a header that counts them. Nothing is controlled, so a hub opens on a click and an orb chooses an agent."
          code={fleetCode}
        >
          <Fleet />
        </ExampleCard>
        <ExampleCard
          title="Holding the map, and adding your own rows"
          description="Both halves controlled by the page — which project is open and whose inspector is showing — with the consumer's own link under the inspector's built-in rows."
          code={selectionCode}
        >
          <Selection />
        </ExampleCard>
        <ExampleCard
          title="Loading, nobody working, and nothing to show"
          description="Three states the card answers from props alone: an overlay or a skeleton while the fleet is out, a status region when nobody is working, and an empty view when there are no projects at all."
          code={loadingAndEmptyCode}
        >
          <LoadingAndEmpty />
        </ExampleCard>
        <ExampleCard
          title="The lattice behind the map"
          description="One prop configures the lattice — pattern, step, dot size, opacity, fade — while `gridTone` and `glowTone` decide the colour of its marks and of the halo behind the card."
          code={latticeCode}
        >
          <Lattice />
        </ExampleCard>
        <ExampleCard
          title="Drag the width and watch it decide"
          description="The dock and the compact break are measured, not guessed. Drag the card's width past `narrowBelow` and `inspectorMinMainWidth` and watch the inspector move under the map, then the map become a list."
          code={zoomAndDockCode}
        >
          <ZoomAndDock />
        </ExampleCard>
      </div>
    </section>
    <section>
      <h2 className="mb-3 text-xl font-semibold">The lattice is a component of its own</h2>
      <p className="mb-3 max-w-3xl text-sm leading-relaxed text-neutral-500 dark:text-neutral-400">
        What sits behind the map is the standalone{" "}
        <Link
          to="/grid-background"
          className="font-medium text-blue-600 hover:underline dark:text-blue-400"
        >
          Grid Background
        </Link>{" "}
        component, drawn with the settings <C>grid</C> hands it — dots on a 32px step at 0.35
        opacity, faded in from the centre, unless you say otherwise (AgentMap.tsx:335). It is a
        card of its own, so the same lattice can sit behind a hero or a legend without the map
        being involved.
      </p>
      <div className="relative flex h-40 items-center justify-center overflow-hidden rounded-xl border border-neutral-300 dark:border-neutral-700">
        <GridBackground
          pattern="dots"
          size={32}
          dotSize={1.5}
          opacity={0.35}
          fade="radial"
          fadeStart={15}
        />
        <span className="relative">The same settings, used independently.</span>
      </div>
    </section>
    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The card is a stack of named regions rather than one canvas to guess at. The map itself
          is a scroll area named <C>{"Project map"}</C>, the compact list one named{" "}
          <C>{"Projects"}</C>, and a roster one named after its project —{" "}
          <C>{"Atlas agents"}</C> — each carrying the count beside the heading so a reader hears
          &ldquo;8 total&rdquo; before it hears a single row (AgentMap.tsx:328, 338). Everything
          the reader can operate is a real <C>button</C>: a hub announces its project, its agent
          count and what is wrong with it — <C>{"Atlas, 8 agents, 1 blocked"}</C> — and an orb
          announces the agent, the project, the status and the current activity in one breath,
          <C>{"Builder, Atlas, Working: Implementing checkout"}</C> (AgentMap.tsx:347, 349). A
          roster row carries the same three facts as text, name and activity as{" "}
          <C>strong</C> and <C>small</C> and the status as a word, with <C>aria-pressed</C>{" "}
          marking the chosen one (AgentMap.tsx:329). While one project holds the focus, the hubs
          behind it are <C>aria-hidden</C> rather than merely dimmed, so they are not read at all,
          and a real button named <C>{"← All projects"}</C> takes the reader back out
          (AgentMap.tsx:345, 353). The inspector keeps its own column in the document while shut
          and puts <C>aria-hidden</C> and <C>inert</C> on it together, so nothing inside it can be
          read or tabbed to; the moment an agent is chosen it reads the agent&rsquo;s name,
          project, status and activity (AgentMap.tsx:331, 341-343). While the fleet is out,{" "}
          <C>aria-busy</C> marks the viewport and the overlay is a <C>role=&quot;status&quot;</C>{" "}
          region (AgentMap.tsx:334, 336); while nobody is working, the notice that says so is a{" "}
          <C>role=&quot;status&quot;</C> region too, so it is announced rather than silently
          painted (AgentMap.tsx:332). A skeleton is the opposite: placeholders with{" "}
          <C>aria-hidden</C> on the plate, because a screen reader should wait rather than read
          shapes (AgentMap.tsx:150-160, 338).
        </p>
      </A11yTopic>
      <A11yTopic title="Keyboard support">
        <p>
          There is nothing here to memorise, and that is deliberate: <C>AgentMap.tsx</C> has no{" "}
          <C>onKeyDown</C> anywhere in it. Every hub, orb, roster row, list row, the exit-focus
          button and the three buttons of the zoom pill is a <C>type=&quot;button&quot;</C>{" "}
          element, so Tab and Enter are the whole interface and the component cannot get them
          wrong (AgentMap.tsx:329, 347, 349, 353, 355). The one exception is a wheel gesture
          rather than a key: zoom answers ctrl / ⌘ with the wheel, and only while the map can
          zoom, is not loading and is not already a list (AgentMap.tsx:321-322).
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["Tab", "Shift+Tab"],
              action:
                "Walks the hubs, then the orbs on the open ring, then the roster rows, the “← All projects” button and the zoom pill, in document order. No key is intercepted, and focus rings come from the stylesheet rather than from a JS-managed cursor (agent-map.css:40, 99).",
            },
            {
              keys: ["Enter", "Space"],
              action:
                "Activates whatever is focused, by the browser: a hub opens or closes its project, an orb or a roster row chooses that agent and opens the inspector, the exit button leaves the focused layer, a pill button scales the canvas.",
            },
            {
              keys: ["Ctrl", "⌘", "+ wheel"],
              action:
                "Not a key binding but the map's only modifier gesture: ctrl or ⌘ with the wheel scales the canvas by 12% a notch, clamped to 0.25–3, and the handler cancels the browser's own page zoom (AgentMap.tsx:138-139, 322). A keyboard reader uses the pill buttons instead.",
            },
          ]}
        />
        <p>
          Because nothing is trapped, a press anywhere in the card but off a hub, an orb or a row
          closes the inspector and hands the page <C>onSelectionClear</C> — the same courtesy a
          pointer user gets, and the reason the shut inspector is <C>inert</C> rather than merely
          empty: a hidden column whose buttons were still in the Tab order would strand a
          keyboard reader in an invisible panel (AgentMap.tsx:248-259, 341-343).
        </p>
      </A11yTopic>
      <A11yTopic title="Contrast">
        <p>
          Status is never only a colour, because it is never only a dot. A roster row carries the
          status as a word beside its swatch — <C>Working</C>, <C>Needs attention</C>,{" "}
          <C>Blocked</C>, <C>Idle</C>, <C>Completed</C> — and the same five words run across the
          legend under the map, so a reader never has to remember a hue (AgentMap.tsx:130, 329,
          358). A collapsed hub says <C>{"1 blocked"}</C> rather than painting a red ring, a
          compact row says <C>{"3 need attention"}</C> in its status cell, and the header&rsquo;s
          tally is a sentence: <C>{"4 active · 2 projects · 1 need attention · 1 blocked"}</C>{" "}
          (AgentMap.tsx:333, 338, 348). Robots that are not working are <C>paused</C> rather than
          greyed out, so motion carries the working state as well as hue (AgentMap.tsx:329). The
          five status colours are the kit&rsquo;s own and land as <C>--agent-color</C> on the orb
          or avatar, with an attention ring added separately for the two statuses that need one
          (AgentMap.tsx:128-129, 329, 347). Focus is drawn by the stylesheet at 2px, offset 4px
          from the mark itself, in near-black on light and white on dark, so the ring survives a
          tinted card and a coloured orb alike (agent-map.css:40, 99). A tinted card that
          disappears into a matching background is <C>raisedSurface</C>&rsquo;s job, and the
          lattice sits at 0.35 opacity behind a radial fade by default so it never competes with
          a mark on top of it (AgentMap.tsx:335).
        </p>
      </A11yTopic>
      <A11yTopic title="Internationalization">
        <p>
          The map has no translated strings of its own — there is not one <C>t()</C> call in{" "}
          <C>AgentMap.tsx</C> — so its copy is English in the source: the tally sentence and the
          five status labels, &ldquo;Projects&rdquo; and <C>{"{n} total"}</C>, &ldquo;No agents
          assigned to this project.&rdquo;, &ldquo;No agents are currently working.&rdquo;,
          &ldquo;No projects to display&rdquo;, &ldquo;Select to expand&rdquo;, &ldquo;See agents
          below&rdquo;, &ldquo;← All projects&rdquo; and the zoom pill&rsquo;s{" "}
          <C>{"Zoom in"}</C> family (AgentMap.tsx:130, 328-330, 333, 338, 348, 353, 355). The one
          translated string that reaches inside the card belongs to the spinner the loading overlay
          embeds — <C>kit.spinner.loading</C>, which the built-in catalog answers in German with{" "}
          <C>{"Wird geladen"}</C> (Spinner.tsx:136, i18n/builtIn.test.ts:60). Everything else is a
          prop&rsquo;s job, and that is the honest shape of it here: <C>ariaLabel</C> for the
          heading, <C>inspectorTitle</C> for the eyebrow, <C>loadingMessage</C> for the overlay,
          <C>noActiveAgentsMessage</C> for the notice, <C>emptyProjects</C> for the whole empty
          view and <C>renderAgentDetails</C> for anything the page adds underneath
          (AgentMap.tsx:40-42, 62-64, 78-79, 87-88). The three scroll-area names —{" "}
          <C>{"Project map"}</C>, <C>{"Projects"}</C> and <C>{"{project} agents"}</C> — are
          hard-coded and are not exposed as props, so a localised page needs the kit catalog for
          those and should plan for it (AgentMap.tsx:328, 338). Numbers are plain counts in a
          sentence with no formatter, so units, thousands separators and plural forms are the
          page&rsquo;s to decide, not the map&rsquo;s (AgentMap.tsx:333).
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default AgentMapPage;
