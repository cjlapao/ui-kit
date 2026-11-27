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
import { IdentityPickerPlayground } from "./IdentityPickerPlayground";
import BareLogo from "./examples/BareLogo";
import bareLogoSource from "./examples/BareLogo.tsx?raw";
import LocalisedCopy from "./examples/LocalisedCopy";
import localisedCopySource from "./examples/LocalisedCopy.tsx?raw";
import OfferedModes from "./examples/OfferedModes";
import offeredModesSource from "./examples/OfferedModes.tsx?raw";
import ProjectIdentity from "./examples/ProjectIdentity";
import projectIdentitySource from "./examples/ProjectIdentity.tsx?raw";

/**
 * Identity Picker.
 *
 * The card is one union — `{type:"emoji"}`, `{type:"image"}`, `{type:"monogram"}`
 * or `null` — drawn inside a Panel, with the kit's own Tabs, SearchBar, Select,
 * Input, Button and FileUpload nested in it. Every citation below was read off
 * `react/src/components/IdentityPicker/IdentityPicker.tsx`, its two siblings
 * `emojis.ts` and `sizeTokens.ts`, and `FileUpload/fileSelection.ts`.
 */

/** Every prop the component accepts, in the order it reads them. */
export const IDENTITY_PICKER_PROPS: PropDoc[] = [
  {
    name: "value",
    type: "IdentityValue",
    description:
      "The controlled identity: `{ type: \"emoji\", emoji }`, `{ type: \"image\", file }`, `{ type: \"image\", src }`, `{ type: \"monogram\", text }`, or `null`. While it is passed the card keeps no identity of its own — Reset calls `onChange` with `null` and the card shows whatever the app gives back (:142,:151,:228).",
  },
  {
    name: "defaultValue",
    type: "IdentityValue",
    default: "null",
    description:
      "The identity a fresh card starts on, for an app that keeps its own copy instead (:127,:139). `null` is a starting point too: the avatar then shows the automatic initials as a placeholder and the tiles are all unpressed (:169,:226).",
  },
  {
    name: "onChange",
    type: "(value: IdentityValue) => void",
    description:
      "Called with the whole member of the union, or with `null` when Reset is pressed or the upload is cleared. Never reached while the card is locked — `disabled` and `loading` both short-circuit it (:51,:151,:208,:228).",
  },
  {
    name: "onReject",
    type: "(rejections: FileRejection[]) => void",
    description:
      "The upload's own refusals, forwarded straight from FileUpload (:10,:52,:207). Each carries the `file`, a `file`-level `code` of `\"type\"`, `\"size\"` or `\"count\"`, and a message — the card adds no validation of its own (fileSelection.ts:3,:23-25).",
  },
  {
    name: "name",
    type: "string",
    default: "\"\"",
    description:
      "The source for automatic initials: the first letter of the first two words, joined and upper-cased with `toLocaleUpperCase()`, and `\"?\"` when there is no word to take a letter from (:54,:120-122,:150). It is what an app usually saves alongside the identity; the component reads it for nothing else.",
  },
  {
    name: "emojis",
    type: "IdentityEmoji[]",
    default: "IDENTITY_EMOJIS — 128 entries",
    description:
      "The catalogue the grid, the search and the categories are built from; each entry is `{ emoji, label, category, keywords?, recommended? }` (emojis.ts:9-138 — five categories, sixteen of them flagged recommended). Categories are derived from whatever you pass, in first-appearance order, and the Recommended filter only appears if something carries the flag (:55,:127,:152-157).",
  },
  {
    name: "fontFamily",
    type: "string",
    default: "IDENTITY_EMOJI_FONT_FAMILY",
    description:
      "The stack the glyphs and the monogram are drawn in, applied to the avatar's inner span and to every tile. Emoji fonts are the app's or the platform's to supply; the default only names the common ones (:57,:125,:169,:188).",
  },
  {
    name: "size",
    type: "ControlSize",
    default: "\"md\"",
    description:
      "The card's own rung. It scales the preview box and its glyph, the emoji tiles, the tab bar, the fields, the typography and every gap, from `xs` (an `h-8 w-8` avatar with a `text-lg` glyph) to `xl` (`h-24 w-24`, `text-5xl`) (:59,:130-131; sizeTokens.ts:8-12).",
  },
  {
    name: "iconSize",
    type: "ControlSize",
    default: "the component size",
    description:
      "The header avatar on a rung of its own, so a compact card can wear a large mark. Box and glyph move together as one step on the same ladder, because the preview token bundles them; the tiles, the tabs, the fields and the type are the card's furniture and keep following `size` (:60-68,:167).",
  },
  {
    name: "bareImagePreview",
    type: "boolean",
    default: "false",
    description:
      "While the identity is an image, the header avatar sheds its `tone` fill and its neutral hairline, so a logo with transparent margins sits as drawn rather than on a wash and inside a frame. An emoji or a monogram keeps both — that chrome is what seats a glyph against the card — and the corner class and the clipping stay either way. Gated on the value's kind, not on the tab the reader happens to be on: a persisted `src` is bare before anyone opens the Upload tab, and an emoji never goes bare (:69-77,:166-167).",
  },
  {
    name: "compact",
    type: "boolean",
    default: "true",
    description:
      "Category chooser beside the search field instead of a chip row under it, the monogram's field and button on one line, and the tighter of the two padding and gap ladders; `false` gives the roomier arrangement (:78-79,:131-134,:173,:204,:209,:224).",
  },
  {
    name: "inputFillTone",
    type: "TrueColor",
    default: "\"none\" — whatever the variant paints",
    description:
      "The hue the three fields inside the card are filled with — search, category chooser, initials — as one decision, so a card tinted `blue` can hold fields filled `amber` (:80-93,:174-175,:180,:210).",
  },
  {
    name: "inputTone",
    type: "TrueColor",
    default: "\"auto\" — the card's accent",
    description:
      "What the nested fields take their accent from — focus border, ring, caret — so they can answer a different hue than the card around them (:94-104,:148,:174-175,:180,:210). The tiles, the chips, the tabs and the avatar are the card's furniture and answer `tone` only (:145,:182,:187,:231).",
  },
  {
    name: "modes",
    type: "IdentityMode[]",
    default: "[\"emoji\", \"image\", \"monogram\"]",
    description:
      "The allowlist of kinds the app supports, shown in the order given: names are deduplicated and anything that is not a kind dropped, so `[]` is legal (:105-111,:217). One kind drops the tab bar and renders that panel on its own; none leaves the header, the avatar and Reset (:230,:237). The tab the card opens on is the one matching the identity's kind, falling back to the first offered (:222-223). The default subtitle advertises only what is offered (:29-36,:220).",
  },
  {
    name: "disabled",
    type: "boolean",
    default: "false",
    description:
      "Locks every control the card renders — tiles, chips, tabs, search, chooser, dropzone, initials, Reset — and makes `onChange` unreachable (:112,:144,:151,:172,:174-175,:182,:186,:204,:209-212,:228).",
  },
  {
    name: "loading",
    type: "boolean",
    default: "false",
    description:
      "The same lock, plus `aria-busy` on the card so assistive technology says the wait out loud, and the upload's own loading state (:113,:144,:207,:224).",
  },
  {
    name: "error",
    type: "ReactNode",
    description:
      "A message below the controls in a `role=\"alert\"` region — the one part of the card that is not a control, so it stays visible while everything else is locked (:114,:238).",
  },
  {
    name: "maxImageSize",
    type: "number",
    default: "5 * 1024 * 1024",
    description:
      "Bytes, handed to the upload as its size ceiling — the only validation the card contributes, on top of the two image types it fixes for you (:115,:129,:205).",
  },
  {
    name: "labels",
    type: "Partial<IdentityPickerLabels>",
    default: "the fourteen English strings",
    description:
      "Every string the card draws — heading, tab labels, placeholder, empty message, the name the avatar announces itself as — merged over the built-in English (:116,:143). The component holds no translated copy of its own; see the Internationalization topic (:37-47).",
  },
  {
    name: "uploadLabels",
    type: "FileUpload's `labels`, partial",
    default: "“Drop an image here” / “SVG or PNG · …”",
    description:
      "The dropzone's own copy, spread after the two lines the card composes for it, so an app overrides just those (:117,:206).",
  },
  {
    name: "className",
    type: "string",
    description:
      "Passed to the Panel the card wears, which merges it after the card's own classes (:118,:224).",
  },
  {
    name: "…surface props",
    type:
      "variant · tone · padding · corner · glassOpacity · transparency · vibrancy · specularMode · raisedSurface",
    default: "outlined · none · xs when compact, sm otherwise · rounded-md",
    description:
      "The Panel the card is, taken from the shared surface scales (:48,:224). `tone` reaches further than the card: it paints the tiles, the chips, the tab bar, the avatar and Reset, with the three fields left to their own two props (:145,:167,:182,:187,:212,:231). The card takes no other HTML attributes — no `id`, no `lang`, no rest spread, no ARIA overrides — so mark the language on the element around it (:48,:129).",
  },
];

/** The fourteen strings the app owns, with the English the component starts from. */
export const IDENTITY_PICKER_LABEL_PROPS: PropDoc[] = [
  {
    name: "title",
    type: "string",
    default: "“Project identity”",
    description: "The card's heading, drawn as an `<h3>` (:43,:227).",
  },
  {
    name: "description",
    type: "string",
    default: "composed from the offered kinds",
    description:
      "The subtitle. Left out, the card writes it itself from whichever kinds it offers — “Choose an emoji, upload an image, or use monogram initials.” — with `or` between two and no sentence at all for none (:29-36,:220,:227).",
  },
  {
    name: "reset",
    type: "string",
    default: "“Reset”",
    description: "The ghost button that emits `null` (:44,:228).",
  },
  {
    name: "emoji",
    type: "string",
    default: "“Emoji picker”",
    description:
      "The tab's label, and the `aria-label` the card puts on the grid around the tiles (:44,:172,:185).",
  },
  {
    name: "upload",
    type: "string",
    default: "“Upload image”",
    description: "The upload tab's label (:44,:204).",
  },
  {
    name: "monogram",
    type: "string",
    default: "“Monogram”",
    description: "The monogram tab's label (:44,:209).",
  },
  {
    name: "search",
    type: "string",
    default: "“Search emoji (e.g. rocket, fire, code)”",
    description:
      "The search field's placeholder, which in both arrangements is the only name the field has (:45,:174,:180).",
  },
  {
    name: "recommended",
    type: "string",
    default: "“Recommended”",
    description:
      "The first chooser, filtering on `recommended`; it is an `<option>` in a compact card and a chip outside one (:45,:176,:182).",
  },
  {
    name: "all",
    type: "string",
    default: "“All”",
    description: "The chooser that clears the category filter (:45,:176,:182).",
  },
  {
    name: "empty",
    type: "string",
    default: "“No emoji match your search.”",
    description:
      "The sentence in the `role=\"status\"` region when a search or a category leaves the grid empty (:46,:202).",
  },
  {
    name: "initials",
    type: "string",
    default: "“Initials”",
    description:
      "The initials field's visible label and its `aria-label` (:46,:210).",
  },
  {
    name: "automatic",
    type: "string",
    default: "“Use automatic initials”",
    description:
      "The button that puts the letters derived from `name` back into the field (:46,:212).",
  },
  {
    name: "preview",
    type: "string",
    default: "“Identity preview”",
    description:
      "The first half of the name the header avatar announces itself as — “Identity preview: 🚀” — and the `alt` of an image (:46,:168,:226).",
  },
  {
    name: "categories",
    type: "string",
    default: "“Emoji categories”",
    description:
      "The `aria-label` of the `Select` a compact card puts beside the search field, and of the chip row outside one — where it lands on a plain `<div>` and so is read by no one (:46,:175,:181).",
  },
];

/**
 * Only what the source does. The emoji grid has a real key handler
 * (:190-200), the file's only one; everything else on this list is what a
 * `type="button"` element, a text field and the browser's own tab order already
 * do. The tab bar is the kit's `Tabs`, and its arrow keys are documented there.
 */
export const KEYBOARD: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Reaches the card's controls in DOM order: Reset in the header, then the tab bar, then whatever panel is open below it — search, the category chooser, the first emoji tile, the dropzone, the initials field, Use automatic initials (:172-212,:228,:231). The tab bar's own stops are `Tabs'` business, not this card's. With `disabled` or `loading` on, every control the card renders is a disabled control and `onChange` is unreachable (:144,:151,:172,:174-175,:182,:186,:204,:209-212,:228).",
  },
  {
    keys: ["Enter"],
    action:
      "Presses the focused tile, chip, tab, dropzone, Reset or automatic-initials button. The tiles are `type=\"button\"` elements (:186); the rest are `Button`s (:182,:212,:228) and FileUpload's own browse action (:204). The card adds nothing to the press.",
  },
  {
    keys: ["Space"],
    action:
      "The same press, by the browser's own button behaviour. Nothing in this file listens for it — the only key handler in the component is the grid's, and it takes six arrow keys and nothing else (:190-192).",
  },
  {
    keys: ["ArrowRight"],
    action:
      "In the emoji grid, moves focus to the next tile, which at the end of a row means the first tile of the row below. Index is found against the tiles in the grid's own parent, and the run clamps at the last tile rather than wrapping (:190-199).",
  },
  {
    keys: ["ArrowLeft"],
    action:
      "The same walk backwards, so a row's first tile steps back to the previous row's last, clamped at the first tile (:190-199).",
  },
  {
    keys: ["ArrowDown"],
    action:
      "Moves down by however many columns the grid is laying out at that moment — the count is read from the container's computed `grid-template-columns`, with `4` only as the fallback if the read comes up empty — clamped at the last tile (:194-198).",
  },
  {
    keys: ["ArrowUp"],
    action:
      "One row up by the same measured column count, clamped at the first tile (:194-198).",
  },
  {
    keys: ["Home"],
    action: "Sends focus to the first tile in the grid (:198-199).",
  },
  {
    keys: ["End"],
    action: "Sends focus to the last tile in the grid (:198-199).",
  },
  {
    keys: ["Any other key"],
    action:
      "Falls through in the grid. The handler takes its six keys from a list and returns before `preventDefault` for anything else, so typing in the initials field or scrolling with the grid focused is the browser's own (:191-193).",
  },
];

/** What a screen reader makes of the card, in the order it meets it. */
export const SR_SAMPLE = `Project identity,  heading level 3
  The card's own title — a real <h3>, named by labels.title (:227).
Choose an emoji, upload an image, or use monogram initials.
  The subtitle the card wrote for itself from the kinds it offers, in a <p>
  (:29-36,:220,:227).
Identity preview: 🚀,  image
  The avatar in the header: a <div> carrying role="img" and an aria-label assembled
  from labels.preview and the identity itself (:226). Its contents are aria-hidden,
  so the glyph inside is not announced a second time (:169). An image identity is
  not a div at all — role and aria-label are dropped and FileUpload's ImagePreview
  renders an <img alt={labels.preview}>, which falls back to a file icon when the
  link cannot load (:168,:226).
Reset,  button
  A ghost button whose name is labels.reset; it emits null (:228).
Emoji picker, Upload image, Monogram  tab list
  Tabs' segmented bar, only when more than one kind is offered. Its roving focus,
  tab stops and arrow keys are Tabs' own (:230-235).
Search emoji (e.g. rocket, fire, code)  edit text
  The SearchBar. Its only name is labels.search, which arrives as the field's
  placeholder (:174,:180) — blank that string and the field has no name.
Emoji categories,  combo box
  Only in a compact card, where the chooser is a real Select with an aria-label
  (:175). Outside compact the chooser is a row of aria-pressed buttons inside a
  plain <div> that carries aria-label with no role, so the group has no name a
  reader will say (:181).
Rocket,  toggle button,  not pressed
  Each tile is a <button type="button"> whose accessible name is the entry's label
  — never the character — with title mirroring it, and aria-pressed marking the
  chosen one (:186-188).
No emoji match your search.  status
  A role="status" region, so a search that empties the grid is announced without
  moving focus (:202).
That identity is already taken.  alert
  role="alert" on the error below the controls (:238).`;

const A11Y_SPECIMEN = `import { IdentityPicker } from "@cjlapao/ui-kit";

export default function IdentityPickerA11y() {
  return (
    <IdentityPicker
      name="Grace Hopper"
      modes={["emoji", "image", "monogram"]}
      defaultValue={{ type: "emoji", emoji: "🚀" }}
      loading={false}
      error={undefined}
    />
  );
}`;

export function IdentityPickerPage() {
  return (
    <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8">
      <PageHeader
        name="Identity Picker"
        description="Choose a font-rendered emoji, upload an SVG or PNG image, or set monogram initials. A Panel around the kit's own Tabs, SearchBar, Select, Input, Button and FileUpload, driven by one discriminated value."
      />

      <IdentityPickerPlayground />

      <ExampleCard
        title="A card an app keeps the value of"
        description="Controlled, so Reset, a tile and the initials field all arrive at the same place. The live region says what the card handed back, because `null` is one of the values an app has to handle."
        code={projectIdentitySource}
        filename="ProjectIdentity.tsx"
      >
        <ProjectIdentity />
      </ExampleCard>

      <ExampleCard
        title="Only the kinds the app supports"
        description="One kind drops the tab bar and renders that panel on its own, and the subtitle stops advertising what is not offered. None leaves the header, the avatar and Reset, with no subtitle at all."
        code={offeredModesSource}
        filename="OfferedModes.tsx"
      >
        <OfferedModes />
      </ExampleCard>

      <ExampleCard
        title="Let an image identity sit bare"
        description="The same persisted mark, twice. The first card wears the tone wash and the neutral hairline — the chrome that seats an emoji or a monogram against the card. The second sheds both, so a logo with transparent margins sits as drawn. The corner and the clipping stay either way."
        code={bareLogoSource}
        filename="BareLogo.tsx"
      >
        <BareLogo />
      </ExampleCard>

      <ExampleCard
        title="Copy the app owns"
        description="Every string this card draws comes from the app, including the name the header avatar announces itself as. Supplying `description` also replaces the sentence the card would otherwise compose from the kinds it offers."
        code={localisedCopySource}
        filename="LocalisedCopy.tsx"
      >
        <LocalisedCopy />
      </ExampleCard>

      <A11ySection>
        <A11yTopic title="Screen reader">
              <p>
                The header avatar is the only named thing the card invents for
                itself. An emoji or a monogram identity renders a{" "}
                <C>&lt;div&gt;</C> with <C>role=&quot;img&quot;</C> and an{" "}
                <C>aria-label</C> assembled from <C>labels.preview</C>{" "}
                and the identity, so a reader hears <em>“Identity preview: 🚀”</em>{" "}
                and never the bare character (:226); the contents are{" "}
                <C>aria-hidden</C>, so nothing inside the box is said twice{" "}
                (:169). An image identity does not get that treatment at all —{" "}
                <C>role</C> and <C>aria-label</C> are both dropped and{" "}
                <C>ImagePreview</C> renders an <C>img</C> with{" "}
                <C>{"alt={labels.preview}"}</C>, which is also what swaps in a file
                icon when the link cannot load (:168).
              </p>
              <p>
                Each emoji tile is a{" "}
                <C>&lt;button type=&quot;button&quot;&gt;</C> whose accessible
                name is the entry's <C>label</C> — “Rocket”, never the picture —
                with <C>title</C> mirroring it and <C>aria-pressed</C>{" "}
                marking the chosen one (:186-188). The category chips outside a compact
                card use the same pattern (:182). The empty message is a{" "}
                <C>role=&quot;status&quot;</C> region, so a search that empties
                the grid is announced without moving focus (:202), and{" "}
                <C>error</C> is a <C>role=&quot;alert&quot;</C> below the
                controls, which is why the card needs no live region of its own (:238).{" "}
                <C>loading</C> puts <C>aria-busy</C> on the Panel itself,
                the one thing that changes while the card is locked (:224).
              </p>
              <p>
                Two names do not survive contact with assistive technology, and both
                are the card's own doing. The grid and the non-compact category row are
                plain <C>&lt;div&gt;</C>s carrying <C>aria-label</C> with no
                role (:181,:185), and a <C>div</C> is not a valid target for it: a
                reader hears the tiles inside — each properly named — but no group
                around them. The compact card's chooser is a real <C>Select</C>{" "}
                and keeps its name (:175). And the search field's only name is{" "}
                <C>labels.search</C>, which arrives as the field's{" "}
                <C>placeholder</C> (:174,:180): blank that string in a{" "}
                <C>labels</C> override and the field is announced as an unnamed
                edit box.
              </p>
              <p>
                One more, for apps that localise: with no <C>name</C> and no
                chosen identity, the avatar announces <em>“Identity preview: ?”</em>,
                because that question mark is what <C>initials()</C> falls back to
                when there is no word to take a letter from (:121,:169,:226).
              </p>
            <A11yCode code={A11Y_SPECIMEN} filename="IdentityPicker.a11y.tsx" />
        </A11yTopic>

        <A11yTopic title="Keyboard support">
            <p>
              The card has exactly one key handler: the emoji grid's, which{" "}
              <em>is</em> a roving focus — <C>focus()</C> is called on a tile
              found by index in the grid's own parent, after <C>preventDefault</C>{" "}
              stops the page from scrolling (:190-200). Everything else below is what a{" "}
              <C>type=&quot;button&quot;</C> element, a text field and the
              browser's own tab order already do, which is why it is listed as native
              and not as a binding this card adds. There is no other{" "}
              <C>onKeyDown</C> in the file, no <C>preventDefault</C> on a
              press, and no hand-written <C>tabIndex</C>. The tab bar is the
              kit's <C>Tabs</C>, which owns its own arrow keys and tab stops —
              this card only hands it the items (:230-235).
            </p>
          <KeyboardSupportTable bindings={KEYBOARD} />
        </A11yTopic>

        <A11yTopic title="Internationalization">
              <p>
                Identity Picker owns no copy. It imports nothing from the kit's{" "}
                <C>i18n</C> module, calls no <C>useKitT</C>, and has no
                entry in any built-in catalog: all fourteen strings on the card —
                heading, tab labels, placeholder, empty message, initials button, and
                the name the avatar announces itself as — are the app's to supply
                through <C>labels</C>, merged over the English fallbacks at{" "}
                :42-47, with the dropzone's two lines coming from{" "}
                <C>uploadLabels</C> (:37-47,:143,:206). The card takes no{" "}
                <C>lang</C> either — it accepts no HTML attributes beyond the nine
                Panel surface props — so mark the language on the element around it
                (:48).
              </p>
              <p>
                One string is <em>written</em> rather than listed. Left alone, the
                subtitle is composed from whichever kinds the card offers, joined as
                English sentences — “Choose an emoji, upload an image, or use monogram
                initials.”, with <C>or</C> between two and no sentence at all for
                none (:29-36). A translated <C>labels</C> object that does not set{" "}
                <C>description</C> therefore still shows English under a French
                heading, which is the one place a partial override leaks (:220).
              </p>
              <p>
                Three things are locale-sensitive without being translatable. Automatic
                initials are upper-cased with <C>toLocaleUpperCase()</C> (:121)
                and the search filter lower-cases with <C>toLocaleLowerCase()</C>{" "}
                (:156), so in a Turkish locale an <C>I</C> in <C>name</C>{" "}
                and an <C>i</C> in a keyword never meet. The bundled 128-entry
                catalogue's labels, categories and keywords are English, and{" "}
                <C>emojis</C> is the escape hatch for a localised collection —
                categories and the Recommended filter are derived from whatever you
                pass, so a translated list needs its own <C>recommended</C> flags
                or the first chooser offers an empty grid (:152-157). And the glyphs
                themselves depend on a font: <C>IDENTITY_EMOJI_FONT_FAMILY</C>{" "}
                names the common emoji stacks and <C>fontFamily</C> replaces the
                whole thing, since the kit ships no font (:125,:169,:188).
              </p>
              <p>
                What the card does not own, it does not translate either: the controls it
                nests keep their own kit copy where they have any — the search field’s
                clear button is named from the kit’s catalog (SearchBar.tsx:283) — so a
                fully localised card means answering those strings as well, and the
                upload’s caption is the app’s the moment <C>uploadLabels</C> says so.
              </p>
        </A11yTopic>
      </A11ySection>

      <PropsTable props={IDENTITY_PICKER_PROPS} title="IdentityPickerProps" />

      <PropsTable
        props={IDENTITY_PICKER_LABEL_PROPS}
        title="IdentityPickerLabels — the copy the app owns"
      />

      <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-400">
        Four things the props do not say on their own. <code>modes</code> is an
        allowlist the card canonicalises — unknown names and duplicates are dropped, so{" "}
        <code>{`["emoji", "nope", "emoji"]`}</code> offers one kind and no tab bar, and
        an identity whose kind is not offered is still drawn in the header while the tab
        it would have opened on quietly falls back to the first one (:217,:222-223,:230,:237).{" "}
        <code>iconSize</code> moves <em>only</em> the header avatar: an <code>xs</code>{" "}
        card wearing an <code>xl</code> mark is a deliberate, visually loud combination,
        because the preview token bundles box and glyph into one step and the furniture
        stays on the card's rung (:60-68,:167; sizeTokens.ts:8-12). The upload is
        single-file by use, not by constraint — FileUpload is given no file limit, but
        only <code>files[0]</code> survives into the value, so a dropped batch keeps its
        first image and says nothing about the rest (:207-208). And an image identity has
        two shapes for a reason: <code>{`{ type: "image", file }`}</code> is what the
        reader just picked and nothing has been uploaded yet, while{" "}
        <code>{`{ type: "image", src }`}</code> is what an app hands back once it has
        persisted the mark — which is also the shape <code>bareImagePreview</code> reads,
        before anyone opens the Upload tab (:166-167,:168).
      </p>

      <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-400">
        The card persists nothing. It selects, previews and refuses locally;{" "}
        <code>onReject</code> says why, and the request that carries the file away is the
        app's. The mark it is choosing an identity for is the subject of the{" "}
        <em>Avatar</em> and <em>Avatar Group</em> pages — this component decides what a
        person or a project is represented by; those two decide how it is drawn once it
        is.
      </p>
    </div>
  );
}

export default IdentityPickerPage;
