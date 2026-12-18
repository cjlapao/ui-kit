import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  Kbd,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import TaskBoardPlayground from "./TaskBoardPlayground";
import ProductRoadmap from "./examples/ProductRoadmap";
import productRoadmapCode from "./examples/ProductRoadmap.tsx?raw";
import FieldOperations from "./examples/FieldOperations";
import fieldOperationsCode from "./examples/FieldOperations.tsx?raw";
import Rules from "./examples/Rules";
import rulesCode from "./examples/Rules.tsx?raw";
import Subtasks from "./examples/Subtasks";
import subtasksCode from "./examples/Subtasks.tsx?raw";
import CardPicker from "./examples/CardPicker";
import cardPickerCode from "./examples/CardPicker.tsx?raw";
import CustomCards from "./examples/CustomCards";
import customCardsCode from "./examples/CustomCards.tsx?raw";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";
import EditMode from "./examples/EditMode";
import editModeCode from "./examples/EditMode.tsx?raw";
import CardTones from "./examples/CardTones";
import cardTonesCode from "./examples/CardTones.tsx?raw";
import LiveCollaboration from "./examples/LiveCollaboration";
import liveCollaborationCode from "./examples/LiveCollaboration.tsx?raw";
import {
  TASKBOARD_ACTION_PROPS,
  TASKBOARD_CARD_KEYS,
  TASKBOARD_CARD_PROPS,
  TASKBOARD_COLUMN_PROPS,
  TASKBOARD_GRIP_KEYS,
  TASKBOARD_HELD_KEYS,
  TASKBOARD_LABEL_PROPS,
  TASKBOARD_LANE_PROPS,
  TASKBOARD_NO_MORE_KEYS,
  TASKBOARD_POINTER_KEYS,
  TASKBOARD_PROPS,
  TASKBOARD_SUBTASK_PROPS,
} from "./taskBoardFixture";

const TRANSPORT_CODE = `import type { TaskBoardTransport } from "@cjlapao/ui-kit";

// Any pub/sub room fits. A WebSocket room, for example:
function socketTransport(socket: WebSocket): TaskBoardTransport {
  return {
    publish: (event) => socket.send(JSON.stringify(event)),
    subscribe(handler) {
      const onMessage = (e: MessageEvent) => handler(JSON.parse(e.data));
      socket.addEventListener("message", onMessage);
      return () => socket.removeEventListener("message", onMessage);
    },
  };
}

<TaskBoard
  cards={cards}                 // your data — saved through your backend
  columns={columns}
  onCardsChange={save}
  transport={socketTransport(socket)}
  currentUser={{ id: me.id, name: me.name }}
/>`;

export default function TaskBoardPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Task Board"
        description="A kanban board in two layouts — columns, or columns crossed with swimlanes — with drag and drop by pointer, touch and keyboard. Locks, WIP limits and transition rules are checked before a card moves, a guarded move can wait on your server, and a collaboration channel shows teammates' drags live: the card they hold is locked on your screen and a ghost shows where it is going. The ordering, the rules and the presence reducer all live in common/taskboard, framework-free; the React layer draws them. The keyboard layer is deliberately small — one keydown on a card, one on a column grip, and one window-level Escape per live pointer drag — because everything else about moving a card is a pointer."
      />

      <TaskBoardPlayground />

      <PropsTable title="The board" props={TASKBOARD_PROPS} />
      <PropsTable title="What one card holds" props={TASKBOARD_CARD_PROPS} />
      <PropsTable title="What one column holds" props={TASKBOARD_COLUMN_PROPS} />
      <PropsTable title="What one lane holds" props={TASKBOARD_LANE_PROPS} />
      <PropsTable title="What one sub task holds" props={TASKBOARD_SUBTASK_PROPS} />
      <PropsTable title="What one card action holds" props={TASKBOARD_ACTION_PROPS} />
      <PropsTable title="What labels can replace" props={TASKBOARD_LABEL_PROPS} />

      <section className="flex flex-col gap-5">
        <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Examples
        </h2>
        <ExampleCard
          title="Product roadmap"
          description="The columns view with detailed cards. Click or press Enter to open the editor (a SidePanel the app owns); right-click or Shift+F10 for a menu anchored at the payload's x / y. Summary pills and the add-card buttons are plain props."
          code={productRoadmapCode}
          filename="ProductRoadmap.tsx"
        >
          <ProductRoadmap />
        </ExampleCard>
        <ExampleCard
          title="Field operations (swimlanes)"
          description={'`layout="lanes"` crosses the columns with `lanes`. Cards move across lanes as freely as across columns, each lane collapses on its own, and the column header and lane labels stay put while the grid scrolls.'}
          code={fieldOperationsCode}
          filename="FieldOperations.tsx"
        >
          <FieldOperations />
        </ExampleCard>
        <ExampleCard
          title="Sub tasks"
          description="`subtasks` ride on the card and read as a read-only DotStepper row: one dot per sub task (done · active · pending · error), a `done/total` fraction beside them, and `subtaskMaxVisible` (3 by default) dots at most — the rest stack into a tooltip, one per hidden sub task. A plain `done: true` list is enough to drive it; explicit `status` overrides the inference. The dots never take focus — the card stays the only control, and `onCardOpen` still opens the editor that owns them."
          code={subtasksCode}
          filename="Subtasks.tsx"
        >
          <Subtasks />
        </ExampleCard>
        <ExampleCard
          title="Priority picker and card links"
          description={'`priorities` is the chip\'s vocabulary and the picker\'s rank at once: array order, index 0 the highest, entries optionally wearing an icon. The chip opens a Menu and picking writes the card through `onCardsChange` — a read-only board still opens the picker, nothing can change. Say nothing and the built-in six arrive: P0 through P5. `renderCardLinks` is the body behind the card\'s link button: kit shell, your copy; `undefined` for a card and the button itself is absent.'}
          code={cardPickerCode}
          filename="CardPicker.tsx"
        >
          <CardPicker />
        </ExampleCard>
        <ExampleCard
          title="Rules and guarded moves"
          description="`accepts`, `wipLimit` and `locked` are checked by the engine, so a refused bucket turns red and never previews the card. `onBeforeMove` adds your own check — sync or async — and a refusal puts the card back with no rollback code."
          code={rulesCode}
          filename="Rules.tsx"
        >
          <Rules />
        </ExampleCard>
        <ExampleCard
          title="Edit the board"
          description="`editMode` unlocks the layout: every column header gets a grip to drag it to a new position (or Space, arrows, Space from the keyboard) and an edit button for its properties — name, colour, WIP limit, max items, lock, and which columns it accepts cards from — and an Add column slot follows the last column. Both report through `onColumnsChange`. Outside edit mode the layout is fixed — cards still move as usual."
          code={editModeCode}
          filename="EditMode.tsx"
        >
          <EditMode />
        </ExampleCard>
        <ExampleCard
          title="Card tones and corners"
          description="`tone` on a card tints its surface, so every card can carry its own colour — status, type, owner. It survives glass (a translucent tint) and the drag clone. The board's own `tone` is the parent: cards with no tone of their own lift one step lighter than the board's fill in the same hue, and the lanes' fixed column and sticky headers step a shade deeper; with no board tone, every untoned surface stays the plain neutral it has always been. `cardTone` overrides what that parent gives — set it to a colour and untoned cards wear it as their own default tone, set it to `none` and they stay plain even on a toned board. `columnCorner` rounds the column wells on the same container scale as the board's `corner`; both default to md."
          code={cardTonesCode}
          filename="CardTones.tsx"
        >
          <CardTones />
        </ExampleCard>
        <ExampleCard
          title="Custom cards"
          description="`renderCard` swaps a card's body; the shell (drag, focus, selection, teammate ring) stays the board's, and the state argument tells the body what is happening to it."
          code={customCardsCode}
          filename="CustomCards.tsx"
        >
          <CustomCards />
        </ExampleCard>
        <ExampleCard
          title="Loading, empty and error"
          description="Loading draws a skeleton shaped like the board. Error replaces the columns with the message and a Retry. An empty board keeps its columns, so Add card is still there."
          code={statesCode}
          filename="States.tsx"
        >
          <States />
        </ExampleCard>
        <ExampleCard
          title="Live collaboration"
          description="Open this page in a second tab and drag a card. The other tab locks it, shows your name on it, and moves a ghost to wherever you are pointing; drop, and the card lands there. Whoever grabbed first wins, on every screen, and a tab that closes mid-drag lets go after eight seconds."
          code={liveCollaborationCode}
          filename="LiveCollaboration.tsx"
        >
          <LiveCollaboration />
        </ExampleCard>
      </section>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The board is a <C>role="application"</C> region named by <C>kit.taskboard.root</C> — not by your{" "}
            <C>title</C> prop, which is header decoration — with <C>aria-roledescription="task board"</C>. Each
            column, or each column × lane cell, is a <C>role="group"</C> named by its title and card count, and each
            card is a <C>role="button"</C> with <C>aria-roledescription="card"</C>, named by its title.
          </p>
          <p>
            Moves are spoken through one polite live region (<C>aria-atomic</C>, visually hidden): picking a card
            up, every step ("Moved to Discovery, position 1 of 4"), the drop and a cancel. A card a teammate holds
            gets <C>aria-disabled</C> and a <C>title</C> that reads <C>{"{name}"} is moving this</C>; a move waiting on{" "}
            <C>onBeforeMove</C> sets <C>aria-busy</C> on the card, and <C>loading</C> sets it on the root.
          </p>
          <p>
            Sub task dots are read-only: each is a <C>role="img"</C> named "
            {"{title}, step i of n, {status}"}" inside a <C>role="group"</C> named by <C>kit.taskboard.subtasks</C>{" "}
            ("2 of 7 subtasks"), never a button — so a click on a dot still opens the card. Within a card's outline
            sit its two own controls — the priority chip (a <C>Menu</C> trigger) and the links popover's icon button —
            the deliberate exceptions: they swallow their own pointer, click and key events, so opening either never
            opens the card, arms a drag or changes selection, and they join the tab order only while their card holds
            the board's roving tab stop. The <C>cardActions</C> buttons need none of that: they render <C>beside</C>{" "}
            the <C>role="button"</C> body, never inside it, and they join the tab order the same way.
            {" "}An action with an <C>icon</C> is the kit's <C>ExpandableButton</C>: quiet at rest, its label springs
            out on hover or focus, and the row prices its widest reveal up front so nothing under the pointer ever
            moves.
            <C>cardActionsAlign</C> decides which reading edge that row hugs.
          </p>
          <p>
            What is left out is as deliberate as what is in: selection is a <C>data-selected</C> attribute and a
            ring class, with no <C>aria-selected</C> and no <C>aria-activedescendant</C> anywhere in the family; a
            collapsed column's body is <C>aria-hidden</C> and <C>inert</C> while it animates away; and the drag
            clone, the column clone, a teammate's ghost and the skeleton all carry <C>aria-hidden="true"</C> — the
            live region is the only thing that speaks a pointer drop.
          </p>
          <A11yCode code={TRANSPORT_CODE} filename="transport.tsx" />
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <p>
            Three kinds of host carry the whole layer: a keydown on the card, a keydown on the column grip (edit
            mode only), and a window-level keydown that reads one key — <Kbd>Escape</Kbd> — while a pointer drag is
            live. There is no listener on the board root. The card's <Kbd>Enter</Kbd> is the one exception to the
            hook: the card itself opens the editor, and the hook's <Kbd>Enter</Kbd> branch exists only to swallow
            the key while a card is held.
          </p>
          <KeyboardSupportTable bindings={TASKBOARD_CARD_KEYS} />
          <p className="pt-2">
            With a card picked up, the same keys mean something else entirely. Movement is offered only where{" "}
            <C>validateMove</C> allows it, so a full, locked, collapsed or refused column is never a stop on the
            way — and when nothing legal is reachable, the key is still swallowed and nothing is announced.
          </p>
          <KeyboardSupportTable bindings={TASKBOARD_HELD_KEYS} />
          <p className="pt-2">
            In <C>editMode</C>, and only while <C>onColumnsChange</C> is set, each column header grows a grip button
            with its own keydown:
          </p>
          <KeyboardSupportTable bindings={TASKBOARD_GRIP_KEYS} />
          <KeyboardSupportTable bindings={TASKBOARD_POINTER_KEYS} />
          <p className="pt-2">
            Two things have no key of their own. The auto-scroll that chases a dragged card toward the edge of the
            scroller is pointer position, not a keystroke; and a selection can be made and extended from the
            keyboard but never cleared by one. There is no <Kbd>Home</Kbd> or <Kbd>End</Kbd> to jump to the first
            or last card and no <Kbd>PageUp</Kbd>/<Kbd>PageDown</Kbd> — the arrows step a single card at a time.
            Adding a card or a column, by contrast, is ordinary focus work: both are real buttons, so{" "}
            <Kbd>Tab</Kbd> and <Kbd>Enter</Kbd> reach them — the same is true of a card's action buttons, one card
            at a time.
          </p>
          <KeyboardSupportTable bindings={[TASKBOARD_NO_MORE_KEYS]} />
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            Every built-in string is a <C>kit.taskboard.*</C> key — 41 of them — in the kit's five catalogs, so the
            board arrives named "Task board", "Aufgabenboard", "Tableau des tâches", "Tablero de tareas" or
            "Quadro de tarefas" without an app writing a word. "Add card" is "Karte hinzufügen", "Ajouter une
            carte", "Añadir tarjeta" and "Adicionar cartão"; the announcements are full sentences in each language,
            not transliterations.
          </p>
          <p>
            <C>labels</C> overrides any of them per board, with one catch worth knowing before you localise a
            deployment: an override is interpolated for <C>{"{token}"}</C> placeholders only, while a catalog value
            goes through the engine's ICU parser. Override <C>cardCount</C> with{" "}
            <C>"&#123;count, plural, one &#123;# card&#125; other &#123;# cards&#125;&#125;"</C> and you get that
            text literally; from the catalog it pluralises.
          </p>
          <p>
            Two of the 41 keys have no reader at all. <C>loading</C> and <C>pending</C> are in the catalogs and in{" "}
            <C>TaskBoardLabels</C>, but the skeleton draws blocks and a pending card pulses — overriding either
            changes no pixel. <C>DEFAULT_TASKBOARD_LABELS</C> is exported and called by nothing, and its own{" "}
            <C>cardCount</C> ("{`{count} cards`}") disagrees with the pluralised catalog string.
          </p>
          <p>
            There is no <C>locale</C> prop. The only place a locale is consulted is a card's due date, which formats
            through <C>Intl.DateTimeFormat</C> with the engine's locale; chrome strings translate because the
            provider resolves the catalogs, which is the difference between wrapping the board in an{" "}
            <C>I18nProvider</C> and passing a locale-shaped string nobody reads. Card titles, column titles, lane
            titles, tags and priority labels are your data and your translation. Inside a <C>dir="rtl"</C>{" "}
            container the columns run right to left and <Kbd>←</Kbd>/<Kbd>→</Kbd> follow — including while a column
            is being reordered by its grip; <Kbd>Alt</Kbd>+<Kbd>↑</Kbd>/<Kbd>↓</Kbd> is deliberately not mirrored,
            because it walks lanes and not columns.
          </p>
          <p>
            What stays hard-coded, catalog or not: the <C>aria-roledescription</C> values "task board" and "card",
            the <C>#</C> before a tag, the <C>p</C> after a card's points, the compact <C>{"{done}/{total}"}</C>{" "}
            fractions beside their named counterparts, the <C>{"{count} / {limit}"}</C> column chip, the composed
            bucket names ("Discovery, 3 cards") and the lane cell's "Add card — Ideas, North" with its em dash.
            None of them is a key you can override.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}
