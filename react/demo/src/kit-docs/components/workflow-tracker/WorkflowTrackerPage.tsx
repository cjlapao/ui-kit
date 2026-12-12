import {
  A11ySection,
  A11yTopic,
  C,
  Kbd,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { WorkflowTrackerPlayground } from "./WorkflowTrackerPlayground";
import {
  WORKFLOW_ACTION_PROPS,
  WORKFLOW_DATA_PROPS,
  WORKFLOW_LABEL_PROPS,
  WORKFLOW_PART_PROPS,
  WORKFLOW_PROPS_TITLE,
  WORKFLOW_STEP_PROPS,
  WORKFLOW_SUBSTEP_PROPS,
  WORKFLOW_TRACKER_PROPS,
} from "./workflowTrackerFixture";
import VendorOnboarding from "./examples/VendorOnboarding";
import vendorOnboardingCode from "./examples/VendorOnboarding.tsx?raw";
import ReleasePipeline from "./examples/ReleasePipeline";
import releasePipelineCode from "./examples/ReleasePipeline.tsx?raw";
import DetailsCard from "./examples/DetailsCard";
import detailsCardCode from "./examples/DetailsCard.tsx?raw";
import ComposableParts from "./examples/ComposableParts";
import composablePartsCode from "./examples/ComposableParts.tsx?raw";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";
import CollapsibleRail from "./examples/CollapsibleRail";
import collapsibleRailCode from "./examples/CollapsibleRail.tsx?raw";
import ClampedRail from "./examples/ClampedRail";
import clampedRailCode from "./examples/ClampedRail.tsx?raw";
import LockedStages from "./examples/LockedStages";
import lockedStagesCode from "./examples/LockedStages.tsx?raw";
import SubStepCap from "./examples/SubStepCap";
import subStepCapCode from "./examples/SubStepCap.tsx?raw";
import ScrollToActive from "./examples/ScrollToActive";
import scrollToActiveCode from "./examples/ScrollToActive.tsx?raw";

export const WorkflowTrackerPage = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Workflow Tracker"
      description="A pipeline in one object. Hand it an array of steps and it derives everything else — the percentage, the four tallies, the sub-step counters, the flagged and skipped roll-ups — so there is no second copy of the truth to keep in sync. What it draws is a status timeline rail, the active step&rsquo;s card with its sub-step table, a card beneath for whatever the caller attaches as details, and quiet buttons for the steps that gate something. Three props decide how much of that is real: rows are only buttons when the page says what selecting one does, sub-steps are only buttons when it says what selecting one of those does, and an action is only ever a button once it knows what pressing it would achieve. Without them the tracker is a read-only view of a pipeline, which is what most of them are."
    />

    <WorkflowTrackerPlayground />

    <PropsTable title={WORKFLOW_PROPS_TITLE} props={WORKFLOW_TRACKER_PROPS} />
    <PropsTable title="The one object the whole family reads" props={WORKFLOW_DATA_PROPS} />
    <PropsTable title="One step" props={WORKFLOW_STEP_PROPS} />
    <PropsTable title="One sub-step" props={WORKFLOW_SUBSTEP_PROPS} />
    <PropsTable title="One quick action" props={WORKFLOW_ACTION_PROPS} />
    <PropsTable title="Every string the tracker says out loud" props={WORKFLOW_LABEL_PROPS} />
    <PropsTable title="The parts, and the knobs only the standalone rail has" props={WORKFLOW_PART_PROPS} />

    <ExampleCard
      title="Vendor onboarding"
      description="The bundled sampleWorkflow: a live pipeline with a blocked step, an attention flag and an in-progress step whose sub-steps fill the detail panel. Rows are buttons — the parent owns `data.activeStepId`, so selecting a step is a state the page keeps and hands back, not one the tracker grows."
      code={vendorOnboardingCode}
      filename="VendorOnboarding.tsx"
    >
      <VendorOnboarding />
    </ExampleCard>
    <ExampleCard
      title="Release pipeline"
      description="The same data shape in another domain — a CI pipeline with running sub-steps, a skipped stage, an attention flag and a blocked approval. Nothing in the component knows what a release is: `eyebrow`, `title` and every step label are the caller&rsquo;s words, and the layout is the same one the onboarding view uses."
      code={releasePipelineCode}
      filename="ReleasePipeline.tsx"
    >
      <ReleasePipeline />
    </ExampleCard>
    <ExampleCard
      title="Step details card"
      description="A step&rsquo;s `details` node renders in its own card below the step card, framed by the tracker and wrapped in a `ScrollArea` whose accessible name comes from `labels.details`. The tracker supplies the frame and nothing inside it, so the node keeps its own headings, lists and padding — and when a step has no details there is no card at all, not an empty shell. The `approve` gate shows why `actions` need `onStepAction`: without the callback there is no Approve or Decline to click."
      code={detailsCardCode}
      filename="DetailsCard.tsx"
    >
      <DetailsCard />
    </ExampleCard>
    <ExampleCard
      title="Composable parts"
      description="The composite is a layout of parts the kit also exports on its own: `WorkflowTrackerRail`, `WorkflowTrackerStepDetails`, `WorkflowTrackerDetails` and `WorkflowTrackerRollups`. Each derives from the same `data` object and stays stateless, so one parent-owned `activeStepId` keeps them in sync wherever they are drawn — side by side here, or a rail in a sidebar and the rest in the page body."
      code={composablePartsCode}
      filename="ComposableParts.tsx"
    >
      <ComposableParts />
    </ExampleCard>
    <ExampleCard
      title="Collapsible standalone rail"
      description="The rail on its own, in a fixed-height column beside a scrolling step card. `collapsible` gives it an animated toggle to a 56px column of status tiles — `defaultCollapsed` for internal state, `collapsed` plus `onCollapsedChange` for the page&rsquo;s own; `motion` chooses between sweeping the rail&rsquo;s width and sweeping its content, and both are instant under `prefers-reduced-motion`. `side` docks it left or right, `style.width` sets the expanded width, `renderStepPopover` supplies hover and focus content for a tile and `stepPopoverProps` customises the popup. `renderControls` adds a footer with its own scroll area and `renderControlsHeader` a heading that stays fixed above it — here, a list of orchestrated agents that rebuilds itself from the `collapsed` it is handed. `footerResizable` puts a pointer- and keyboard-dragged separator between the two sections, bounded to 10–80 % of their shared height, sized initially by `defaultFooterHeight` and held by `footerHeight` plus `onFooterHeightChange`. `fillHeight` is what makes the two scroll regions real: without it the sections keep their natural document flow."
      code={collapsibleRailCode}
      filename="CollapsibleRail.tsx"
    >
      <CollapsibleRail />
    </ExampleCard>
    <ExampleCard
      title="Clamped rail"
      description="Two axes, both flat props, and the same 260px rail on either side so the only difference between them is the two props. `statusPillPlacement` — `below` by default — gives a row&rsquo;s status badge a line of its own under the label instead of a share of its width, and drops the header&rsquo;s LIVE pill under the title; `side` restores the single row of earlier releases. `rowTextFitting` — `wrap` by default — lets the label and the meta line break as often as the copy asks; `clamp` holds each to one ellipsized line for the dock or the fixed-height column, badge capped rather than dropped. They are independent: all four combinations are legal and nothing branches on the pair. Truncation is only honest when the box cannot be widened, so the label always carries `min-w-0` and the list sizes to its viewport, never to its widest row — an unbreakable string ellipsizes instead of inflating the column, with the full text left in `title`. Only the rail&rsquo;s step rows, the detail card&rsquo;s sub-step rows and that LIVE pill are in scope; a collapsed rail&rsquo;s labels are read by screen readers alone, so it draws nothing these props could arrange. Because the expanded row already trails more padding than the scrollbar lane the overlay bar reserves, the rail&rsquo;s own scroll area declines that lane while expanded and keeps paying it collapsed, where the trailing padding is too thin to be one — a tall dragged footer costs the rows no width either way."
      code={clampedRailCode}
      filename="ClampedRail.tsx"
    >
      <ClampedRail />
    </ExampleCard>
    <ExampleCard
      title="Capped sub-steps"
      description="`maxVisibleSubSteps` caps the rail&rsquo;s nested box; the rest fold away behind `subStepLoadMode`. `scroll` — the default — caps the box at the height of the first page and hands it to a `ScrollArea`, the kit&rsquo;s shared infinite-scroll watch revealing the next rows as the reader nears the fold, so the rail never grows; it degrades to the button where no `IntersectionObserver` exists. `button` reveals one page per click behind a counting `Show {count} more` tail with a `Show less` to fold it back. `subStepOrder` decides which end the first page keeps: `reverse` is the live-tail reading, opening at the bottom and revealing the past, `forward` opens on the oldest head and reveals the future. Labels truncate to one line, and the step card&rsquo;s table is never capped — the rail is the column running out of room."
      code={subStepCapCode}
      filename="SubStepCap.tsx"
    >
      <SubStepCap />
    </ExampleCard>
    <ExampleCard
      title="Following the run"
      description="A rail that opens showing step 1 while step seven is running is a rail the reader has to hunt through. `followActiveStep` — on by default — brings the running step into its own viewport on mount and again whenever `data.activeStepId` moves, then the running sub-step into the nested box inside it, and only where those regions actually scroll and the row is not already wholly visible: advancing the run one step at a time glides instead of jumping. It is the rail&rsquo;s own scroll, never the page&rsquo;s — the walk is bounded by the rail&rsquo;s shell and never calls `scrollIntoView`. Turn it off and the page keeps the call: both the rail and the composite answer `scrollToActive()` through a ref, the routine again a no-op when there is nothing to reveal."
      code={scrollToActiveCode}
      filename="ScrollToActive.tsx"
    >
      <ScrollToActive />
    </ExampleCard>
    <ExampleCard
      title="States"
      description="Two states a pipeline reaches more often than anyone plans for. With no steps the rail shows the kit&rsquo;s own placeholder and the step card shows its separate one, because a workflow that has not started still has to explain itself; `emptyState` replaces the rail&rsquo;s block wholesale. With `loading` the header, the rail and the step card each swap for a skeleton shaped like themselves, the details card and the roll-ups step out entirely, and `aria-busy` says so."
      code={statesCode}
      filename="States.tsx"
    >
      <States />
    </ExampleCard>
    <ExampleCard
      title="Lock future stages"
      description="`disableFutureSteps` prevents `not_started` stages from being selected or previewed, and `step.disabled` locks one named stage whatever its status. Neither responds to hover or keyboard focus — the row keeps its colour, its `data-disabled` and its place in the list, and simply stops answering, which is a different thing from deleting a stage the reader still wants to see coming."
      code={lockedStagesCode}
      filename="LockedStages.tsx"
    >
      <LockedStages />
    </ExampleCard>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The rail is a real list: an <C>ol</C> of <C>li</C> elements, with{" "}
          <C>aria-current=&quot;step&quot;</C> on whichever one the data named active — so
          a reader hears which stage the pipeline is on without having to know that the
          card to its right was rendered for it. A locked stage keeps its place and gets{" "}
          <C>data-disabled</C> plus <C>aria-disabled</C>; it is never{" "}
          <C>aria-hidden</C>, because a stage that has not happened yet is information.
          The status glyph beside each label is an <C>aria-hidden</C> svg: the label and
          the status name carry the meaning, and the shape is decoration.
        </p>
        <p>
          Whether a row is a control is the page&rsquo;s doing, not the kit&rsquo;s. With{" "}
          <C>onStepSelect</C> every row is a <C>button</C>; without it the rows are plain
          elements, and a collapsed rail&rsquo;s tiles are the one exception — they take{" "}
          <C>tabIndex=0</C> so the popover a keyboard reader needs can be summoned, while
          a disabled tile is left out of the order entirely. Quick actions are never
          children of a row: each step&rsquo;s buttons sit in a <C>role=&quot;group&quot;</C>{" "}
          named by <C>labels.quickActions</C>, as a sibling of the row inside the same{" "}
          <C>li</C>, which is what keeps a button out of a button.
        </p>
        <p>
          The percentage is a <C>role=&quot;progressbar&quot;</C> named by{" "}
          <C>labels.progress</C>, with <C>aria-valuemin</C>, <C>aria-valuemax</C>,{" "}
          <C>aria-valuenow</C> and an <C>aria-valuetext</C> of the same number with a
          percent sign. It is withheld while loading and while the workflow is empty — a
          bar reporting 0 % of nothing would be a number a reader could act on. The four
          tallies underneath are text separated by <C>aria-hidden</C> dots, and the whole
          row disappears in those same two states rather than announcing four zeroes.
        </p>
        <p>
          Loading is announced rather than shown: <C>aria-busy</C> goes on the rail and on
          the composite root, and the rail&rsquo;s skeleton root is <C>aria-hidden</C> so
          the pulsing bars are not read as content. In the sub-step tail, the spinner sits
          in a <C>role=&quot;status&quot;</C> slot and a failed page pairs its note with a
          link that retries — the only string in the family no <C>labels</C> key reaches.
          The details card&rsquo;s content is wrapped in <C>role=&quot;region&quot;</C>{" "}
          named by <C>labels.details</C>, and the standalone rail adds a footer{" "}
          <C>role=&quot;region&quot;</C> named by <C>footerLabel</C>, whose separator is a{" "}
          <C>role=&quot;separator&quot;</C> with <C>aria-controls</C> and a percentage in{" "}
          <C>aria-valuenow</C>.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard support">
        <p>
          One keyboard affordance exists in this family, and it belongs to the standalone
          rail rather than the composite: the separator between the steps and a footer the
          composite never draws. Everything else is native behaviour the component leans
          on rather than reimplements, which is worth saying plainly because a tracker that
          looked like a tab list would be a lie.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["ArrowUp", "ArrowDown", "Home", "End"],
              action: (
                <>
                  on the footer separator, and nowhere else: <Kbd>ArrowUp</Kbd> adds 5 %
                  and <Kbd>ArrowDown</Kbd> takes the same 5 % back, <Kbd>Shift</Kbd> turns
                  either step into 10 %, <Kbd>Home</Kbd> jumps to 10 % and <Kbd>End</Kbd>{" "}
                  to 80 %, all of it clamped to that 10–80 band so neither section can be
                  crushed to nothing. The separator is a <C>div</C> with{" "}
                  <C>role=&quot;separator&quot;</C>,{" "}
                  <C>aria-orientation=&quot;horizontal&quot;</C> and{" "}
                  <C>tabIndex=0</C>, so it is reached with <Kbd>Tab</Kbd> like any other
                  control. It exists only on <C>WorkflowTrackerRail</C>, and only once{" "}
                  <C>footerResizable</C> meets <C>fillHeight</C> and a footer worth
                  resizing — the one the rail builds from <C>renderControls</C>. The
                  composite passes none of those, so the composite never shows it.
                </>
              ),
            },
            {
              keys: ["Tab", "Shift+Tab"],
              action: (
                <>
                  the only keys that reach the tracker through the composite. A step row
                  joins the order when <C>onStepSelect</C> makes it a button, a collapsed
                  tile joins it on its own, quick actions and the sub-step rows follow when
                  their handlers exist, and the tail button appears with the folded rows.
                  With none of those props the rail has no tab stop at all, which is the
                  honest shape of a view that cannot be acted on.
                </>
              ),
            },
            {
              keys: ["Enter", "Space"],
              action: (
                <>
                  activate whatever is focused, because the tracker uses real{" "}
                  <C>button</C> elements rather than divs with roles. It binds nothing
                  itself: there is no <C>onKeyDown</C> anywhere in the family outside the
                  footer hook, so a key that works here works because the element under it
                  is a button.
                </>
              ),
            },
            {
              keys: ["—"],
              action: (
                <>
                  nothing else is reserved. There is no <Kbd>Escape</Kbd> binding, no
                  arrow-key roving tabindex down the rail, no <C>role=&quot;tab&quot;</C>{" "}
                  pair to imitate a stepper, and no key that moves the active step — that
                  is <C>onStepSelect</C> and a re-render, a call rather than a shortcut.
                </>
              ),
            },
          ]}
        />
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          Every string this component can produce of its own lives in one object,{" "}
          <C>labels</C>: the progress heading, the four tallies, <C>Step</C> and{" "}
          <C>of</C>, <C>Elapsed</C>, the owner/started/SLA field names, the sub-step
          heading and its three counters, both roll-up titles, the LIVE pill, the empty
          placeholder and its subtitle, the no-step line, the details region&rsquo;s name,
          the quick-actions group&rsquo;s name, and the eight <C>statuses</C> names.{" "}
          <C>resolveLabels</C> merges a passed object key by key over the defaults, and{" "}
          <C>statuses</C> is partial on purpose, so overriding the two words a workflow
          actually uses leaves the other six in English rather than undefined. <C>step</C>{" "}
          and <C>of</C> are separate keys precisely because word order is not universal.
          Everything from <C>data</C> — titles, step labels, badges, meta lines — was
          already the caller&rsquo;s.
        </p>
        <p>
          Two honest exceptions. The retry link in a failed sub-step tail reads{" "}
          <C>Try again</C>, hard-coded, sitting beside the localised <C>loadMoreError</C>{" "}
          line it belongs to — a page that must translate it has to render its own tail.
          And the standalone rail&rsquo;s four names — <C>footerLabel</C>,{" "}
          <C>footerResizeLabel</C>, <C>expandLabel</C>, <C>collapseLabel</C> — are props
          with English defaults rather than <C>labels</C> keys, so the composite, which
          draws neither footer nor toggle, has no way to rename them either. Separators and
          joins are component-owned too: <C>&nbsp;·&nbsp;</C> between the LIVE pill&rsquo;s
          word and its qualifier, <C>&nbsp;·&nbsp;</C> between tally items,{" "}
          <C>&nbsp;—&nbsp;</C> between a sub-step&rsquo;s note and its label, and a bare{" "}
          <C>—</C> where a duration is missing. <C>showMore</C> carries a{" "}
          <C>&#123;count&#125;</C> placeholder the component replaces with a number, so a
          translation may move it anywhere in the sentence but must keep it.
        </p>
        <p>
          There is no <C>Intl</C> call and no <C>dir</C> or <C>rtl:</C> variant anywhere in
          the family, which is consistent rather than careless: every date, time and
          duration arrives from the caller as a finished string — <C>startedAt</C>,{" "}
          <C>elapsed</C>, <C>duration</C>, <C>meta</C> — so the locale was decided upstream
          and the kit would only corrupt it by re-formatting. What the kit does own is
          room. The layout hangs on container queries, so copy that doubles in length
          rewraps inside the card rather than bursting the grid; step labels and sub-step
          labels truncate, the tallies hold one line with tabular figures, and the quick
          actions wrap instead of overflowing. The playground&rsquo;s German and Japanese
          presets hand over a complete <C>labels</C> object at once, which is the fastest
          way to see what a translation costs this layout before a user does.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default WorkflowTrackerPage;
