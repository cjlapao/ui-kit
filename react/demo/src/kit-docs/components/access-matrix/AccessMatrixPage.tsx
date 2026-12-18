import {
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { AccessMatrixPlayground } from "./AccessMatrixPlayground";
import {
  ACCESS_MATRIX_PROPS,
  COPY,
  PERMISSION_PROPS,
  showMoreLabel,
} from "./accessMatrixFixture";
import Derived from "./examples/Derived";
import derivedCode from "./examples/Derived.tsx?raw";
import Roles from "./examples/Roles";
import rolesCode from "./examples/Roles.tsx?raw";
import HeldBack from "./examples/HeldBack";
import heldBackCode from "./examples/HeldBack.tsx?raw";
import Surfaces from "./examples/Surfaces";
import surfacesCode from "./examples/Surfaces.tsx?raw";
import StickyAndScroll from "./examples/StickyAndScroll";
import stickyAndScrollCode from "./examples/StickyAndScroll.tsx?raw";
import LoadingAndEmpty from "./examples/LoadingAndEmpty";
import loadingAndEmptyCode from "./examples/LoadingAndEmpty.tsx?raw";

export default function AccessMatrixPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
      <PageHeader
        name="Access Matrix"
        description="A read-only permission grid: one flat list of (group, resource, action, enabled) triples goes in, and the folds, the resource rows and one centred column per action come out, in the order the list happens to mention them. It is a Table with a derived column list — the surface, the density, the pinned header and the loading treatments are the table's, and the only state the matrix keeps for itself is which groups the reader has shut."
      />

      <AccessMatrixPlayground />

      <PropsTable props={ACCESS_MATRIX_PROPS} />
      <PropsTable title="What one entry holds" props={PERMISSION_PROPS} />

      <ExampleCard
        title="The list decides the shape"
        description="Nothing declares columns or rows: unique actions become the centred columns after Resource, unique resources become the rows under their group, and a triple nobody wrote down still gets a cell — a dash, not a gap. The same resource under two roles is two rows, and an action only one role mentions still earns a full column."
        code={derivedCode}
        filename="Derived.tsx"
      >
        <Derived />
      </ExampleCard>

      <ExampleCard
        title="The whole API is one prop"
        description="A role, the resources it touches, and what it may do to each. The group fold carries a chevron, the role's name and a count of its resources; clicking the row shuts those resources away and leaves the fold. Tone tints the header band, the fold, the count and the check marks together."
        code={rolesCode}
        filename="Roles.tsx"
      >
        <Roles />
      </ExampleCard>

      <ExampleCard
        title="Holding the long tail back"
        description="More groups than the limit and a ghost button appears under the card offering the rest in the component's own words; fewer, and there is no button at all. The limit slices groups rather than resources, so a role is either whole above the fold or whole behind the button. Under the limit, the same list is drawn with no button and nothing else to click."
        code={heldBackCode}
        filename="HeldBack.tsx"
      >
        <HeldBack />
      </ExampleCard>

      <ExampleCard
        title="The card it sits on"
        description="The container is the shared panel surface, so the surface family a Panel takes is the family a matrix takes, and the table underneath publishes the one it was handed as its section's data-variant. Tone is a separate dial — a violet tonal grid and a teal glass one differ in both — while density, corner and the inner rules (bordered, noBorders, striped, hoverable) stay orthogonal to the pair. Hoverable is off by default here, unlike a bare table: the folds keep their hover because they are the control."
        code={surfacesCode}
        filename="Surfaces.tsx"
      >
        <Surfaces />
      </ExampleCard>

      <ExampleCard
        title="The pinned column, and what scrolls under it"
        description="The Resource column is sticky, so it needs an opaque fill to hide what slides beneath it; that fill is the table's own default until stickyBackground says otherwise. Ask for bg-transparent and the card behind shows through the column — and so do the rows. fullHeight is what gives the body something to scroll: the wrapper owns the height, the header stays, the resources move."
        code={stickyAndScrollCode}
        filename="StickyAndScroll.tsx"
      >
        <StickyAndScroll />
      </ExampleCard>

      <ExampleCard
        title="Three treatments and an empty list"
        description="The spinner and the progress bar are pinned over the rows the grid already holds — loading means a refresh, and the bar publishes its percentage to the accessibility tree. The skeleton is the treatment that takes the rows away, leaving pulsing placeholders shaped like the matrix. A list with nothing in it is answered by the component's own line until the page writes its own."
        code={loadingAndEmptyCode}
        filename="LoadingAndEmpty.tsx"
      >
        <LoadingAndEmpty />
      </ExampleCard>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            What is on screen is a real <C>table</C> with <C>th scope="col"</C> on every header cell,
            so a cell is read against the action it belongs to rather than as a position. Each cell
            is a <C>span</C> whose <C>aria-label</C> is exactly <C>{COPY.enabled}</C> or{" "}
            <C>{COPY.disabled}</C> — the check and the dash are decoration, and the words arrive
            whether or not the tone's colour does. The count on a fold is a badge, which announces
            its own number rather than leaving it as a shape. Every header carries{" "}
            <C>aria-sort="none"</C>: each column is declared non-sortable where it is built, so the
            grid is announced as a table that is not sorted rather than as one with nothing to say.
            Two things are visual only, and worth knowing before you rely on them: the
            chevron is <C>{"aria-hidden"}</C>, so a shut fold is not announced as shut, and the
            loading overlay is a <C>role="status"</C> region that says <C>loadingMessage</C> if the
            caller passed one and nothing at all if they did not. The pointer lies in the same
            direction: the table is handed a row handler, so every row — the resource rows included
            — is drawn with <C>cursor-pointer</C>, and clicking one of those answers nothing, because
            the handler only ever acts on a group row.
          </p>
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <p>
            The matrix adds no key handling of its own, and inherits none beyond what the browser
            gives a table and a button. That is worth stating plainly, because the thing a reader
            most wants to do here — open and shut a fold — has no key.
          </p>
          <KeyboardSupportTable
            bindings={[
              {
                keys: ["Tab"],
                action: (
                  <>
                    reaches the button under the card and nothing inside the grid: the folds are rows
                    with a click handler, not buttons, the headers are not sortable so they hold no
                    buttons either, and no cell is focusable.
                  </>
                ),
              },
              {
                keys: ["Enter", "Space"],
                action: (
                  <>
                    on that button reveals the groups the limit held back, or takes them back again.
                    The browser supplies this: the button is a real <C>button</C> and the component
                    attaches no key handler to it.
                  </>
                ),
              },
              {
                keys: ["Arrow keys"],
                action: (
                  <>
                    scroll the body when <C>fullHeight</C> has given it something to scroll, and do
                    nothing otherwise. No key is trapped, and no key moves a row, a fold or a cell.
                  </>
                ),
              },
              {
                keys: ["—"],
                action: (
                  <>
                    a fold answers a pointer on its row and no key at all: the row carries{" "}
                    <C>cursor-pointer</C> and a click handler, but no <C>role="button"</C>, no{" "}
                    <C>tabIndex</C> and no key handler, so it cannot be reached or operated from the
                    keyboard. A page that needs a keyboard path to the folds has to supply its own
                    control beside the grid.
                  </>
                ),
              },
            ]}
          />
        </A11yTopic>

        <A11yTopic title="Contrast and motion">
          <p>
            A granted cell and a refused one are not told apart by colour alone: one is a check, the
            other a dash, and each publishes which it is. The check takes the tone&rsquo;s 500 step
            (400 in the dark) inside a disc filled at twelve percent, and the dash sits at a quiet
            slate — so a tinted grid does not flatten the two together. Either mark may disagree with
            the card: <C>checkTone</C> and <C>dashTone</C> give a mark its own hue, and both default
            to the two answers just named. And when a cell answers in a word instead of a mark — the
            entry&rsquo;s <C>value</C> — the word is what gets read aloud and the hue only hints
            which way it leans, so the page has to choose words that say granted and refused in
            themselves. A fold is a
            tone-filled row with a tone border underneath it, and the row handler the matrix hands the
            table makes every row — resources included — wear <C>cursor-pointer</C>, so the pointer
            promises more than the fold alone answers. Banding counts every row of the body, folds
            included, so which resources carry the band shifts when a fold shuts. A fold answers the
            pointer whether or not <C>hoverable</C> is on, because the matrix writes the bold tone-300
            fill into the row&rsquo;s own classes; a resource row&rsquo;s hover is built into its cells
            instead, and that is the thing the switch governs — with it off, a fold still darkens
            while its pinned column stays behind. Motion is three
            things: the chevron&rsquo;s quarter turn over 200 ms, the 150 ms colour transition on the
            rows, and the skeleton&rsquo;s pulse. Only the pulse is guarded — it is the table&rsquo;s
            own <C>motion-reduce:animate-none</C>; the chevron and the colour shifts are not, so a
            page that must hold still supplies its own guard. The button under the card is the only
            element here with a focus ring, because it is the only element here that can be focused.
          </p>
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            Nothing in this component reads the kit dictionary, and that is the honest state of
            things: <C>{COPY.resourceColumn}</C> above the pinned column,{" "}
            <C>{COPY.empty}</C> for an empty list, <C>{showMoreLabel(2)}</C> and{" "}
            <C>{COPY.showLess}</C> on the button, and the <C>{COPY.enabled}</C> /{" "}
            <C>{COPY.disabled}</C> every cell publishes are written into the component. Switching the
            kit&rsquo;s locale changes none of them — the single word inside the matrix that does move
            with the locale is the spinner&rsquo;s screen-reader copy, and that belongs to the
            spinner, not to this component — not even the empty line, which is the one place
            a localized string would have surfaced, because the matrix always hands the table an{" "}
            <C>emptyState</C> and its fallback is its own sentence. The rest of the table&rsquo;s
            vocabulary stays out of sight for the same reason: every column is declared non-sortable,
            non-hideable and non-resizable, so there are no sort tooltips, no column menu and no
            append region to translate. What the page owns is the data, and it is a lot of the grid:
            the role names, the resource names and the action strings — the actions are the column
            headers, so translating the list translates the grid. The one thing a translation cannot
            do is change the order: columns follow the order the list first mentions each action, so
            a translated page that wants a particular order has to reorder the list it passes in.
          </p>
        </A11yTopic>
      </A11ySection>
    </div>
  );
}
