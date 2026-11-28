import {
  A11yCode,
  A11ySection,
  A11yTopic,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { KnowledgeExplorerPlayground } from "./KnowledgeExplorerPlayground";
import { EXPLORER_PROPS, LIBRARY_PROPS, MAP_PROPS } from "./knowledgeExplorerFixture";
import Workspace from "./examples/Workspace";
import workspaceCode from "./examples/Workspace.tsx?raw";
import Standalone from "./examples/Standalone";
import standaloneCode from "./examples/Standalone.tsx?raw";
import Actions from "./examples/Actions";
import actionsCode from "./examples/Actions.tsx?raw";
import Unprojected from "./examples/Unprojected";
import unprojectedCode from "./examples/Unprojected.tsx?raw";
import DockAndStack from "./examples/DockAndStack";
import dockAndStackCode from "./examples/DockAndStack.tsx?raw";

export default function KnowledgeExplorerPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Knowledge Explorer"
        description="One array of memories in, and a workspace out: a library that groups the records under their topics, a canvas that places them, and a detail column that reads whichever one is selected. All three are the same data seen three ways, so the selection is shared and the two views hand each other over in place — the library&rsquo;s Show map button and the map&rsquo;s Show library pill, never a third switch. The inspector column is a second grid track rather than an overlay: it exists only while a memory is chosen, docks beside the view while there is width for it, and moves under the view when there is not."
      />

      <KnowledgeExplorerPlayground />

      <PropsTable props={EXPLORER_PROPS} />
      <PropsTable title="What library={{…}} holds" props={LIBRARY_PROPS} />
      <PropsTable title="What map={{…}} holds" props={MAP_PROPS} />

      <ExampleCard
        title="A workspace nobody controls"
        description="The uncontrolled path the playground is not showing: defaultView names the opening view, defaultSelectedId names the opening memory, and the component keeps both from there. Every button in the two views works without a line of page state."
        filename="Workspace.tsx"
        code={workspaceCode}
      >
        <Workspace />
      </ExampleCard>

      <ExampleCard
        title="The parts the aggregator is made of"
        description="MemoryFilterBar, MemoryToolbar, MemoryGrid and MemoryDetail are exported because they are what MemoryLibrary renders. Here each part&rsquo;s state is plainly the page&rsquo;s own, and the kit&rsquo;s filterMemories does the matching."
        filename="Standalone.tsx"
        code={standaloneCode}
      >
        <Standalone />
      </ExampleCard>

      <ExampleCard
        title="One action row, read per record"
        description="actions is your own array of kit buttons. label, pressed and hidden may be functions of the record, so one shared array still says Pin or Unpin, keeps the press state, and drops Archive for a record already archived — and pressing one never moves the selection."
        filename="Actions.tsx"
        code={actionsCode}
      >
        <Actions />
      </ExampleCard>

      <ExampleCard
        title="With a projection, and without one"
        description="The same four records with and without points. Omit them and the kit&rsquo;s topic hash places the canvas, which the screen-reader description then says is illustrative; supply them and it says distances approximate similarity instead. onDiagnostics reports anything the scene dropped."
        filename="Unprojected.tsx"
        code={unprojectedCode}
      >
        <Unprojected />
      </ExampleCard>

      <ExampleCard
        title="The inspector&rsquo;s switch, on a ruler you set"
        description="Four host widths against one floor. The column docks while the measured width reaches the main column&rsquo;s floor plus its own width, and stacks under the view below it — and inspectorWidth never moves that comparison, only inspectorMinMainWidth does."
        filename="DockAndStack.tsx"
        code={dockAndStackCode}
      >
        <DockAndStack />
      </ExampleCard>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            Nothing in this family is a div with a click handler. Each card&rsquo;s select button
            is a real <code>&lt;button&gt;</code> carrying <code>aria-pressed</code>, so the
            chosen record reads as pressed rather than coloured (MemoryCard.tsx:33); the
            results count is an <code>aria-live</code> line above the grid rather than a count
            the reader has to hunt for (MemoryToolbar.tsx:39); the loading treatments are{" "}
            <code>role="status"</code> regions whose accessible name is the loading copy itself,
            in the library and on the canvas alike (MemoryLibrary.tsx:70-76,
            KnowledgeMap.tsx:338); and each empty state is a <code>status</code> region with
            its own sentence, so &ldquo;nothing yet&rdquo; and &ldquo;nothing matches&rdquo; are
            different announcements (MemoryLibrary.tsx:77, KnowledgeMap.tsx:362). The topic legend
            is a real <code>fieldset</code> whose <code>&lt;legend&gt;</code> is the topic copy,
            holding a tri-state Select all and one checkbox per cluster with its name
            (KnowledgeMap.tsx:316-325). The canvas is <code>role="img"</code> named by the map
            copy and described by a paragraph that spells out the gestures, including whether the
            distances mean anything at all (KnowledgeMap.tsx:339, 389).
          </p>
          <p>
            The explorer&rsquo;s own regions are named <code>section</code>s — each carries an
            <code>aria-label</code> read from the copy table, and the detail&rsquo;s scroll area repeats
            it as its own label — so moving between the two views is something a reader can hear
            rather than infer from a layout (KnowledgeExplorer.tsx:131, 137, MemoryDetail.tsx:25).
            The unopened inspector is not merely invisible: the whole column is <code>inert</code>,
            which keeps its buttons out of the tab order instead of leaving them to be stumbled
            into (KnowledgeExplorer.tsx:137). Selection
            is carried by the panel&rsquo;s own active rim, not by an outline anyone has to see
            (knowledge.css:53).
          </p>
          <A11yCode
            code={
              '<KnowledgeExplorer\n  memories={memories}\n  labels={{ empty: "Nothing recorded yet.", selectMemory: "Pick a memory." }}\n/>'
            }
          />
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <p>
            Everything except the canvas is a native control, so it is already in the tab order:
            the search field, the facet menus, the cards&rsquo; select buttons, the legend
            checkboxes, the view buttons and the camera pill. The canvas is the one element the
            component has to take the keys for itself, and it does — it is{" "}
            <code>tabIndex={0}</code> unless the workspace is loading or disabled, and these are
            its bindings, quoted from the handler (KnowledgeMap.tsx:339-349).
          </p>
          <KeyboardSupportTable
            bindings={[
              {
                keys: ["Tab"],
                action: (
                  <>
                    Moves through the filter bar, the view row, the cards, the legend checkboxes
                    and the camera pill; reaches the canvas between the map title and its pill
                    (KnowledgeMap.tsx:339).
                  </>
                ),
              },
              {
                keys: ["Enter", "Space"],
                action: (
                  <>
                    Activates any of those native controls — a card&rsquo;s select button, a
                    legend checkbox including the tri-state Select all, a camera pill button
                    (MemoryCard.tsx:33, KnowledgeMap.tsx:316-325, 375-385).
                  </>
                ),
              },
              {
                keys: ["←", "→", "↑", "↓"],
                action: (
                  <>
                    With the canvas focused: pans 32px in that direction, clamped so the scene
                    moves the camera the same 32px a drag step moves it (KnowledgeMap.tsx:348).
                  </>
                ),
              },
              {
                keys: ["+", "="],
                action: (
                  <>
                    With the canvas focused: zooms in by a factor of 1.3, the same step as the
                    pill&rsquo;s zoom button (KnowledgeMap.tsx:203-215, 344).
                  </>
                ),
              },
              {
                keys: ["-"],
                action: (
                  <>
                    With the canvas focused: zooms out by the same factor (KnowledgeMap.tsx:345).
                  </>
                ),
              },
              {
                keys: ["Home"],
                action: (
                  <>
                    With the canvas focused: returns the camera to its initial pose — the fit view
                    you started with, committed the same way a pill button commits it
                    (KnowledgeMap.tsx:346, 376).
                  </>
                ),
              },
              {
                keys: ["Escape"],
                action: (
                  <>
                    With the canvas focused: clears the selection, which takes the inspector
                    column collapsed and inert again (KnowledgeMap.tsx:347,
                    KnowledgeExplorer.tsx:76-77, 137).
                  </>
                ),
              },
            ]}
          />
          <p>
            Those nine keys are the whole keyboard surface: the handler runs only for them and
            calls <code>preventDefault</code> so the page does not scroll under the reader&rsquo;s
            arrows, and every other key arrives unhandled (KnowledgeMap.tsx:341-343). Pointer
            drags pan too, but they are not the only way — the map&rsquo;s own help paragraph says
            so, in the description a screen reader hears (KnowledgeMap.tsx:389). Focus is never
            hidden: the family&rsquo;s single focus rule draws a 2px ring with a 3px offset on
            buttons, inputs, selects, summaries and the canvas alike (knowledge.css:11).
          </p>
        </A11yTopic>

        <A11yTopic title="Contrast and motion">
          <p>
            Tint is decoration and never the only carrier of state: a selected card is a pressed
            button as well as a panel with an active rim (MemoryCard.tsx:33), a filtered-out
            cluster is unchecked in the legend as well as dimmed on the canvas
            (KnowledgeMap.tsx:125, 139, 316-325), and the lattice behind the canvas is decoration only —
            it is skipped entirely when the reader has asked for reduced motion, along with the
            the camera's easing too (KnowledgeMap.tsx:211, 268-272, 337-338). An untinted
            card does not fall to a colourless control: the action row, the legend, the camera
            pill and the lattice all floor on the kit&rsquo;s default blue through the shared
            control chain (shared.tsx:91-100).
          </p>
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            This family has no hard-coded English: every string the library, the map, the cards
            and the detail render goes through one copy hook, keyed by name and read from the{" "}
            <code>kit.knowledge.*</code> namespace of the active locale — including the per-kind
            and per-status labels, so a record of kind <code>lesson</code> reads Lesson in English
            and the catalog&rsquo;s own word in the other four locales
            (shared.tsx:10-58, 72-74, common/i18n/builtIn/en.ts:52-114). The catalog is the
            source, not a paraphrase: <code>kit.knowledge.map</code> is &ldquo;Knowledge map&rdquo;
            in English and &ldquo;Wissenskarte&rdquo; in German
            (common/i18n/builtIn/de.ts:19-20), and the strings the playground quotes — the
            inspector&rsquo;s &ldquo;Inspector&rdquo; eyebrow, &ldquo;Select a memory to read its
            details.&rdquo;, &ldquo;Retrieval counts measure access, not usefulness.&rdquo;,
            &ldquo;Other&rdquo; for an untitled group — are that catalog&rsquo;s values
            (common/i18n/builtIn/en.ts:56, 69, 80, 92).
          </p>
          <p>
            <code>labels</code> overrides any key for one instance, which is how you rename the
            whole family&rsquo;s vocabulary without touching a locale file. The one line you can name
            on its own is the inspector&rsquo;s eyebrow, through <code>inspectorTitle</code> — while the
            column&rsquo;s accessible name stays the catalog&rsquo;s <code>details</code> word, so a renamed
            heading never silently renames the region for a screen reader
            (KnowledgeExplorer.tsx:125, 137). Two of those strings
            carry claims the component must keep honouring: <code>limitReached</code> interpolates{" "}
            <code>{"{count}"}</code> and says <em>at most</em> how many are shown, because{" "}
            <code>limit</code> bounds presentation and not the data
            (MemoryLibrary.tsx:42-43, 79), and the two map notes — the illustrative topic
            layout, and the projected-distance sentence — are chosen by whether you supplied{" "}
            <code>points</code> at all, so they cannot flatter an unprojected canvas
            (KnowledgeMap.tsx:389).
          </p>
          <p>
            Record content is yours: it renders as plain text through the card&rsquo;s summary and
            the detail&rsquo;s body unless you replace it with <code>renderMemory</code>,{" "}
            <code>renderContent</code> or <code>renderBody</code>, and your own content is then
            your own to translate. Source labels are your strings too, and an unsafe{" "}
            <code>href</code> stays plain text rather than becoming a link (MemoryDetail.tsx:32-35,
            common/knowledge/model.ts:49-56). Controls follow document direction the way the
            primitives they are built from do; the canvas does not mirror — arrow keys pan in
            screen directions, and coordinates are the ones you supplied.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}
