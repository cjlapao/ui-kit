import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  type KeyboardBinding,
  type PropDoc,
  PropsTable,
} from "../../shared/A11ySections";
import { FileUploadPlayground } from "./FileUploadPlayground";
import CompactRow from "./examples/CompactRow";
import compactRowSource from "./examples/CompactRow.tsx?raw";
import Guardrails from "./examples/Guardrails";
import guardrailsSource from "./examples/Guardrails.tsx?raw";
import LocalisedCopy from "./examples/LocalisedCopy";
import localisedCopySource from "./examples/LocalisedCopy.tsx?raw";
import LocalSelection from "./examples/LocalSelection";
import localSelectionSource from "./examples/LocalSelection.tsx?raw";

/**
 * File Upload.
 *
 * One drop zone, one action, one list — and nothing that leaves the browser: the
 * component selects files, it never uploads them. Every citation below was read off
 * `react/src/components/FileUpload/FileUpload.tsx` and its siblings
 * `fileSelection.ts`, `ImagePreview.tsx` and `sizeTokens.ts`.
 */

/** Every prop the component accepts, in the order it reads them. */
export const FILE_UPLOAD_PROPS: PropDoc[] = [
  {
    name: "embedded",
    type: "boolean",
    default: "false",
    description:
      "Drops the surrounding Panel and renders the whole thing inside a plain `div` that carries `className` instead (:108). This is how IdentityPicker nests it; the drop zone, the list and the alert are unaffected (:85-107).",
  },
  {
    name: "compact",
    type: "boolean",
    default: "false",
    description:
      "One row instead of a column: glyph, prompt and action sit side by side, the prompt is left-aligned, and the “No files selected” caption is dropped because the row is already telling you (:88,:105). Selected files and the alert stay visible either way.",
  },
  {
    name: "value",
    type: "File[]",
    description:
      "The controlled list. While it is passed, the card keeps no list of its own — `change()` only writes internal state when `value` is `undefined` (:72,:76). Writing to it is how an app seeds, replaces or clears the list from outside.",
  },
  {
    name: "defaultValue",
    type: "File[]",
    default: "[]",
    description:
      "The uncontrolled seed, read once by `useState` (:66). Changing it later does nothing: the card is already holding its own list, which is why an app that needs to write the list needs `value`.",
  },
  {
    name: "onChange",
    type: "(files: File[]) => void",
    description:
      "Fires for an accepted selection and for a removal, never for an app’s own write and never for a rejected file (:76,:83,:104). Single mode hands back a one-item array that replaces what was there; multiple mode hands back the appended list (:83).",
  },
  {
    name: "onReject",
    type: "(rejections: FileRejection[]) => void",
    description:
      "The last batch that was turned away, each with `file`, `code` (`\"type\"`, `\"size\"`, `\"count\"`) and the kit’s `message` (:82). It is the last batch, not a running total: each selection replaces it (:81) and any removal clears it (:104).",
  },
  {
    name: "accept",
    type: "string",
    default: "any file",
    description:
      "Comma-separated MIME types, `image/*`-style wildcards or `.ext` rules, matched case-insensitively against the extension and `file.type` — with a small map of image extensions standing in when a `File` reports no type (fileSelection.ts:6-18). It is also passed to the `<input>` so the platform picker filters too (:97). A file whose type only the extension gives away is accepted on the extension alone.",
  },
  {
    name: "maxSize",
    type: "number",
    default: "unlimited",
    description:
      "Bytes, per file, compared with `file.size > maxSize` (:24,:80). The size column below each name is `Math.ceil(size / 1024)` kilobytes, so a 1.2 MB file reads “1240 KB” and the ceiling is written in bytes — the two are the same bytes, not the same units (:103).",
  },
  {
    name: "multiple",
    type: "boolean",
    default: "false",
    description:
      "Reflected on the `<input>`, and it decides everything about the count: single mode caps at one and replaces the list, multiple mode appends and obeys `maxFiles` (:79-83,:97).",
  },
  {
    name: "maxFiles",
    type: "number",
    default: "20",
    description:
      "Only consulted in multiple mode, where the capacity for a new selection is `maxFiles − files.length`, floored and clamped at zero (:79-80). Anything past the capacity comes back as a `count` rejection, so the limit you see is the limit minus what is already in the list.",
  },
  {
    name: "size",
    type: '"xs" | "sm" | "md" | "lg" | "xl"',
    default: '"md"',
    description:
      "One ladder drives the drop zone’s padding and gap, the glyph, the row height, the name and byte line, the preview box and the remove action’s own size, all from `uploadSizeTokens` (:65,:88,:95-104, sizeTokens.ts:2-10). It is also the browse Button’s `size`, which is not overridable (:99).",
  },
  {
    name: "browseButton",
    type: "FileUploadButtonSettings",
    default: '{ variant: "soft", color: from `tone` }',
    description:
      "The Button allowlist — `variant`, `color`, `weight`, `fullWidth`, `leadingIcon`, `trailingIcon`, `accent`, `accentColor`, `iconColor`, `glass`, `vibrancy`, `glassOpacity`, `specularMode`, the four tooltip props, `className` and `onClick` (:29-34). It is spread first, so what the component owns wins: `size`, `disabled`, `loading` and the click that opens the picker (:99). `className` is merged rather than replaced, which keeps the compact row’s `shrink-0` (:98-99). Omit `color` and the action keeps following the card’s tone (:75,:99).",
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description:
      "With `loading` it forms `locked`, which stops a selection from being taken at all, and disables the input, the action and every remove action; the drop zone also drops to `opacity-50` (:73,:78,:88,:97,:99,:104).",
  },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description:
      "The same lock, plus two announcements: `aria-busy` on the zone and the prompt’s own words swapped for `labels.loading` (:87,:96). The app owns it — nothing here knows about a request (:73).",
  },
  {
    name: "error",
    type: "ReactNode",
    description:
      "Rendered in the `role=\"alert\"` box below the list, where it takes precedence over any rejection list (:106). It is a node, so a link or a sentence with markup in it is fine; and it sets `aria-invalid` on the input (:97).",
  },
  {
    name: "preview",
    type: "boolean",
    default: "true",
    description:
      "Off, and every row carries the file glyph (:102). On, `ImagePreview` makes an object URL for images — sanitising SVG first and refusing anything that will not sanitise — and falls back to the glyph for everything else, including a load that fails and a runtime with no `URL.createObjectURL` (ImagePreview.tsx:16-32).",
  },
  {
    name: "labels",
    type: "Partial<FileUploadLabels>",
    default: "the kit’s seven English strings",
    description:
      "Merged key by key over `defaultLabels`, so one override does not lose the rest (:74,:17-20). See the table under this one.",
  },
  {
    name: "rejectionMessage",
    type: "(rejection: FileRejection) => string",
    default: "the kit’s three sentences",
    description:
      "Asked per rejected file, inside the alert list (:106). The `code` is structured, so this is the only way to localise or re-word the three sentences the kit writes in fileSelection.ts:23-25.",
  },
  {
    name: "className",
    type: "string",
    description:
      "Applied to the Panel, or to the plain wrapper when `embedded` (:108). It is *not* applied to the drop zone, which carries its own dashed border and corner classes (:88).",
  },
  {
    name: "aria-label",
    type: "string",
    description:
      "Names the `role=\"group\"` drop zone; left alone it takes `labels.title` (:87). Worth setting when the prompt is marketing copy rather than a field name — the group is the first thing a reader hears.",
  },
  {
    name: "…surface props",
    type: "variant · tone · padding · corner · glassOpacity · transparency · vibrancy · specularMode · raisedSurface",
    default: 'variant "outlined", tone "none", padding "sm"',
    description:
      "Passed straight to the Panel, with those three defaults filled in (:109). `tone` does double duty: it is also the accent the browse action follows and the tint the drop zone wears while a drag is over it (:75,:88,:99). `corner` is applied twice — to the Panel and to the dashed zone itself (:88).",
  },
];

/** The seven strings an app may take over. */
export const FILE_UPLOAD_LABEL_PROPS: PropDoc[] = [
  { name: "title", type: "string", default: '"Drop files here"', description: "The prompt inside the zone — and, unless `aria-label` is given, the accessible name of the whole zone (:87,:96)." },
  { name: "description", type: "string", default: '"Drag and drop, or browse your device."', description: "The line under the prompt, and the text the hidden input is described by through `aria-describedby` (:96-97)." },
  { name: "browse", type: "string", default: '"Choose files"', description: "The action’s words, and the accessible name of the file input beside it (:97,:99)." },
  { name: "remove", type: "string", default: '"Remove"', description: "The first word of each row’s remove name, which is completed with the file’s own name (:104)." },
  { name: "loading", type: "string", default: '"Processing files…"', description: "Replaces the prompt while `loading` — a typographic ellipsis, and the only visible sign a reader gets that the card is busy (:19,:96)." },
  { name: "empty", type: "string", default: '"No files selected"', description: "The `role=\"status\"` caption shown when the list is empty — and not shown at all in a compact row (:105)." },
  { name: "selectedFiles", type: "string", default: '"Selected files"', description: "The accessible name of the `aria-label`ed `ul` that holds the rows (:101)." },
];

/**
 * What the card itself responds to. There is one interactive element with a key
 * binding of its own — a real `<button>` — and one platform dialog; everything else
 * below is named as the browser’s, because that is what the source leaves it.
 */
export const KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action: (
      <>
        Reaches the browse action, then one remove action per row, in the order the list
        is drawn (:99,:101-104). The <C>input</C> itself is <C>className=&quot;hidden&quot;</C>{" "}
        (:97), so it is never a stop of its own — the Button beside it is what a reader
        presses.
      </>
    ),
  },
  {
    keys: ["Enter", "Space"],
    action: (
      <>
        On the browse action, opens the platform’s picker through{" "}
        <C>input.current?.click()</C> and then runs the app’s own <C>onClick</C>, so a
        tooltip or an analytics ping still fires (:99). On a remove action, drops that
        file and clears the rejections (:104).
      </>
    ),
  },
  {
    keys: ["Esc"],
    action: (
      <>
        Belongs to the platform’s picker, not to this card: the picker is the operating
        system’s, and cancelling it chooses nothing and fires nothing (:97,:99). Nothing
        here can close it, and nothing here knows it was open.
      </>
    ),
  },
  {
    keys: ["Any other key"],
    action: (
      <>
        Nothing is claimed. The file has no <C>onKeyDown</C>, no <C>preventDefault</C> on
        a key and no hand-written <C>tabIndex</C> anywhere; the drag handlers are pointer
        events only (:89-94). Everything a drop can do, the action beside it can do too,
        which is why the zone itself does not need to be focusable.
      </>
    ),
  },
];

/** What a reader actually hears, in the order the DOM hands it over. */
export const SR_SAMPLE = `// The same card, as a screen reader meets it.
// Nothing here is the component's own vocabulary: every quoted string is a label
// the app supplied, or the kit's English fallback for it.
group  "Attach the plans for this job"   // aria-label, else labels.title
  "Déposez vos fichiers ici"             // the prompt; the busy line replaces it while loading
  "Glissez-déposez, ou parcourez votre appareil."   // the hint, named by aria-describedby
  button "Choisir des fichiers"          // the action, and the hidden input's name
list "Fichiers sélectionnés"             // labels.selectedFiles
  "cover.png"  "240 KB"  button "Retirer cover.png"   // row, bytes, remove action
status "Aucun fichier sélectionné"       // only with an empty list and a roomy card
alert  "spec.pdf : ce fichier dépasse la taille autorisée."  // error wins over rejections`;

export function FileUploadPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8">
      <PageHeader
        name="File Upload"
        description="A drop zone, a browse action and a list of what was chosen. It validates against the accept list, a per-file ceiling and a quota, previews what it can, and hands back File[] — the request is the app's, always."
      />

      <FileUploadPlayground />

      <ExampleCard
        title="The list, held by the app"
        description="value and onChange, with the summary computed from the same bytes the rows show. Pushing files in is as legitimate as pulling them out — onChange stays quiet for an app's own write."
        filename="LocalSelection.tsx"
        code={localSelectionSource}
      >
        <LocalSelection />
      </ExampleCard>

      <ExampleCard
        title="Three guardrails, three codes"
        description="An accept list, a ceiling and a quota, each with its own rejection code. The app keeps its own list of what was refused, because only the sentence is English."
        filename="Guardrails.tsx"
        code={guardrailsSource}
      >
        <Guardrails />
      </ExampleCard>

      <ExampleCard
        title="A row, and a surface the app drew"
        description="compact puts the glyph, prompt and action on one line and drops the empty caption; embedded leaves the Panel out and puts className on the wrapper instead. The browse action may wear what the card does not."
        filename="CompactRow.tsx"
        code={compactRowSource}
      >
        <CompactRow />
      </ExampleCard>

      <ExampleCard
        title="Every string the app can take over"
        description="All seven labels, the three rejection sentences in the app's own words, and the drop zone's name. lang goes on the wrapper — the card accepts no HTML attributes."
        filename="LocalisedCopy.tsx"
        code={localisedCopySource}
      >
        <LocalisedCopy />
      </ExampleCard>

      <A11ySection>
        <A11yTopic title="Screen reader">
          <p>
            The drop zone is a <C>role=&quot;group&quot;</C> named by <C>aria-label</C>{" "}
            or, failing that, by <C>labels.title</C> (:87). While the app is busy it
            carries <C>aria-busy</C>, and the prompt itself changes to{" "}
            <C>labels.loading</C>, so the announcement and the pixels agree (:87,:96).
            The <C>input</C> behind it is <C>hidden</C> — not <C>sr-only</C> — so a
            reader never hears a second control: its name and description are carried by{" "}
            <C>aria-label=&#123;labels.browse&#125;</C> and{" "}
            <C>aria-describedby=&#123;id&#125;-hint</C>, and it is the only place{" "}
            <C>aria-invalid</C> is set (:97).
          </p>
          <p>
            Below the zone, the list is a <C>ul</C> named by{" "}
            <C>labels.selectedFiles</C>; each row says the name, then the bytes, then a
            remove action named <C>Remove cover.png</C> rather than a bare{" "}
            <C>Remove</C>, because a page with ten of them needs the file in the name
            (:101-104). An empty roomy card announces <C>role=&quot;status&quot;</C> with{" "}
            <C>labels.empty</C>; a compact one says nothing, which is the one place a
            layout prop changes what is announced (:105). Anything wrong goes into one{" "}
            <C>role=&quot;alert&quot;</C> box that shows the app’s <C>error</C> if there
            is one and the rejection list otherwise — never both, so a page with an error
            and three refusals announces the error alone (:106).
          </p>
          <A11yCode code={SR_SAMPLE} filename="FileUpload.a11y.tsx" />
        </A11yTopic>

        <A11yTopic title="Keyboard support">
          <p>
            There is one key-bearing control here: a real <C>button</C> from{" "}
            <C>Button</C>, which the browser already knows how to press (:99), and one
            remove <C>IconButton</C> per row (:104). The card adds nothing on top — no key
            handler, no focus management, no roving anything — and the drag-and-drop
            handlers are pointer events, which is why the zone is not in the tab order and
            does not need to be: the action beside it opens the same picker (:89-94,:99).
          </p>
          <KeyboardSupportTable bindings={KEYBOARD} />
        </A11yTopic>

        <A11yTopic title="Internationalization">
          <p>
            The card imports nothing from the kit’s <C>i18n</C> module and calls no{" "}
            <C>useKitT</C>: all seven strings — the prompt, the hint, the action, the word
            that opens each remove name, the busy line, the empty caption and the list’s
            name — are the app’s to supply through <C>labels</C>, merged key by key over
            the English fallbacks (:17-20,:74). The zone’s accessible name is one of them,
            which is why <C>aria-label</C> exists as its own prop: a translated{" "}
            <C>labels.title</C> renames the group whether or not the app meant it to (:87).
          </p>
          <p>
            One piece of copy the kit does keep is the three rejection sentences —{" "}
            <C>file type is not accepted.</C>, <C>file is too large.</C>,{" "}
            <C>file limit reached.</C> — written in fileSelection.ts:23-25 and rendered
            straight into the alert (:106). <C>rejectionMessage</C> is the escape hatch,
            and the only one: it is asked per file, and the structured <C>code</C> beside
            it is what a translation should switch on (:60,:106).
          </p>
          <p>
            Three things are locale-sensitive without being translatable. The byte column
            is <C>Math.ceil(size / 1024)</C> followed by a hard-coded{" "}
            <C>&quot; KB&quot;</C> — no locale-aware number formatting, no ever-larger
            unit, so a 1.2 MB file says <C>1240 KB</C> in every locale (:103). The accept
            matcher lower-cases with <C>toLocaleLowerCase()</C>, so in a Turkish locale an{" "}
            <C>I</C> in an extension or a MIME type never meets its lower-case partner
            (fileSelection.ts:12-16). And the layout needs nothing: every spacing token in
            the file is vertical (<C>mt-3</C>, <C>space-y-2</C>) and the row is a flex row,
            which follows <C>dir</C> on its own (:88,:101).
          </p>
        </A11yTopic>
      </A11ySection>

      <PropsTable props={FILE_UPLOAD_PROPS} title="FileUploadProps" />
      <PropsTable
        props={FILE_UPLOAD_LABEL_PROPS}
        title="FileUploadLabels — the seven strings an app may take over"
      />

      <p className="max-w-3xl text-sm leading-6 text-neutral-500 dark:text-neutral-400">
        Four things worth knowing before the first uploader ships. The count limit is a
        subtraction, not a constant: a new selection may have{" "}
        <C>maxFiles − files.length</C> entries, and everything past that comes back as a{" "}
        <C>count</C> rejection (:80), which is why a full list silently accepts nothing
        rather than rejecting the batch. <C>maxFiles</C> is never consulted in single mode
        (:79), where a selection replaces the list instead of appending to it (:83).{" "}
        <C>onReject</C> and the alert box hold the <em>last</em> batch only — the state is
        replaced on every selection and cleared by any removal (:81,:104) — so an app that
        wants a running ledger has to keep its own from the callback. And{" "}
        <C>defaultValue</C> is read once, by <C>useState</C> (:66): an app that needs to
        write the list from outside has to use <C>value</C>, and a card that has{" "}
        <C>value</C> will never keep a list of its own (:72,:76).
      </p>

      <p className="max-w-3xl text-sm leading-6 text-neutral-500 dark:text-neutral-400">
        Two details that are easy to mistake for a bug. Previews are best-effort by
        design: only images and SVG get an object URL, SVG goes through{" "}
        <C>sanitizeSvg</C> and a file that will not sanitise is refused a preview rather
        than shown, the URL is revoked when the file is replaced or the card unmounts, and{" "}
        <C>URL.createObjectURL</C> missing at all — a server render, a test runtime —
        falls back to the glyph like any other failure (ImagePreview.tsx:16-32). And the
        dragging highlight is <C>getSideMenuItemTokens</C> of the accent derived from{" "}
        <C>tone</C> (:75,:88), so a card with no tone fills with neutral and a tinted one
        fills with its own hue — the same value that colours the browse action when the app
        has not said otherwise (:99).
      </p>
    </div>
  );
}

export default FileUploadPage;
