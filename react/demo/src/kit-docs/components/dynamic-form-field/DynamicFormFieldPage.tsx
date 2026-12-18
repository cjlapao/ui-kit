import React from "react";
import {
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { DynamicFormFieldPlayground } from "./DynamicFormFieldPlayground";
import ValueTypes from "./examples/ValueTypes";
import valueTypesCode from "./examples/ValueTypes.tsx?raw";
import PlainForm from "./examples/PlainForm";
import plainFormCode from "./examples/PlainForm.tsx?raw";
import Validation from "./examples/Validation";
import validationCode from "./examples/Validation.tsx?raw";

export const DynamicFormFieldPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Dynamic Form Field"
      description="One blueprint parameter, rendered as the control its value type calls for — text, secret, number, checkbox, select, list or key/value map. Nothing here is a dropdown of field kinds: the parameter says what it is and the component draws the one control that can hold it. The label, the required marker, the hint and the error are the parameter&rsquo;s own words routed through FormField, the card is a Panel, and the entry inside it follows the card."
    />

    <DynamicFormFieldPlayground />

    <PropsTable
      props={[
        {
          name: "parameter / value / onChange",
          type: "CapsuleBlueprintParameter / DynamicFormFieldValue / (service, key, value, trigger?) => void",
          description:
            "The three a page has to supply. The control is picked by the parameter&rsquo;s value_type (DynamicFormField.tsx:291); the value is fully controlled, so what the entry shows is exactly what was last handed up; and onChange&rsquo;s first argument is &quot;parameter.service_name || global&quot; (DynamicFormField.tsx:246), which is what lets one handler route a whole blueprint instead of one handler per field.",
        },
        {
          name: "parameter.value_type",
          type: "CapsuleBlueprintValueType",
          description:
            "string, int, boolean, select, list and map. A parameter with no value_type, or one the kit has no branch for, draws nothing at all (DynamicFormField.tsx:379) — the earlier version wrapped an unrecognised type in a bordered card, so a form filled up with empty boxes.",
        },
        {
          name: "parameter.is_required / required",
          type: "boolean",
          default: "false",
          description:
            "Both spellings are read (DynamicFormField.tsx:235). Either one puts the asterisk on the label and puts aria-required plus the required attribute on the control; before this, a parameter written with &quot;required&quot; got neither marker nor attribute.",
        },
        {
          name: "parameter.is_secret",
          type: "boolean",
          default: "false",
          description:
            "The string branch, entered as a password (DynamicFormField.tsx:294). The value still travels up through onChange as a plain string — nothing here encrypts anything, it only stops the shoulder-glance.",
        },
        {
          name: "parameter.options",
          type: "string[] | { key, label }[] | Record<string, string>",
          description:
            "A blueprint hands over options in three shapes and all three are read (DynamicFormField.tsx:153-175): a list of bare strings, a list of objects keyed by key or by value, or a plain object mapping value to label. The label falls back to the value and then to the key, which is what keeps older blueprints resolving the way they used to.",
        },
        {
          name: "parameter.depends_on",
          type: "string[]",
          description:
            "Naming a dependency makes blur count: leaving the field reports its value again with trigger=true (DynamicFormField.tsx:253-261). It is read for String and Int only — and Int had to be added, because a numeric field other fields depended on used to strand them: only strings re-evaluated.",
        },
        {
          name: "parameter.help",
          type: "string",
          description:
            "A parameter carrying help gets the expanding block (DynamicFormField.tsx:402-410), cut to 180 characters until the reader opens it, with its icon. The heading and the disclosure&rsquo;s label are kit strings, not app strings.",
        },
        {
          name: "helpTitle / helpTone",
          type: "ReactNode / TrueColor",
          default: 'localized &quot;What is this?&quot; / the field&rsquo;s tone',
          description:
            "The heading a reader sees above the help text and the hue that block wears. The heading resolves through the kit catalogs at render time (DynamicFormField.tsx:231), so a page that never passes it still gets a translated one.",
        },
        {
          name: "error",
          type: "string",
          description:
            "Drawn through FormField like everything else, which is why a failed checkbox now shows its error: the old boolean branch rendered none at all and validated silently (DynamicFormField.tsx:389-400). The message is named to the control by id, and a checkbox marks itself aria-invalid.",
        },
        {
          name: "isVisible",
          type: "boolean",
          default: "true",
          description:
            "false takes the field out of the document entirely (DynamicFormField.tsx:379) rather than hiding it — nothing rendered, no card, no label, nothing left for a reader to trip over.",
        },
        {
          name: "variant",
          type: "SurfaceVariant | &quot;plain&quot;",
          default: '&quot;elevated&quot;',
          description:
            "Every container surface the kit has, plus plain (DynamicFormField.tsx:34-39). A card is a Panel around the field; plain draws a `div` instead (DynamicFormField.tsx:414-419) so a whole parameter set can read as one surface rather than a stack of boxes — the option that used to not exist.",
        },
        {
          name: "tone",
          type: "SurfaceTone",
          default: '&quot;none&quot;',
          description:
            "The card&rsquo;s tint, and the accent everything else answers to by default. An untinted card resolves to the neutral accent, not to blue (Theme.ts:69), so out of the box a focus ring is grey until a hue is asked for. The labels, the help block, the validation border and the card all answer this prop.",
        },
        {
          name: "inputTone",
          type: "TrueColor",
          default: "the field&rsquo;s tone",
          description:
            "The accent the controls answer for their states — focus border, ring, caret — when that should disagree with the card&rsquo;s tint (DynamicFormField.tsx:222). Every control the field renders shares it, the checkbox and the key/value rows of a Map field included (DynamicFormField.tsx:350), while the card and the labels keep answering tone.",
        },
        {
          name: "inputFillTone",
          type: "TrueColor",
          default: "the entry style&rsquo;s own fill",
          description:
            "The hue the entry&rsquo;s fill wears when it should disagree with everything else — every control in the field takes it, a Map field&rsquo;s rows included, and the card around them does not. It is the fill only: a rose-filled entry still focuses in whichever hue inputTone names.",
        },
        {
          name: "inputVariant",
          type: "InputVariant | &quot;auto&quot;",
          default: '&quot;auto&quot;',
          description:
            "How the entry itself is drawn. auto asks the card, through the theme&rsquo;s surface-to-entry map (DynamicFormField.tsx:227, Theme.ts:1643): a glass card gets a glass entry, a tonal one a borderless entry, so the two never read as different widgets. A named style overrides the card — which is what a page mixing them on purpose needs.",
        },
        {
          name: "size",
          type: "ControlSize",
          default: '&quot;md&quot;',
          description:
            "The shared control scale, passed to whichever control the type calls for and to the label and notes around it (DynamicFormField.tsx:264, 397) — so a blueprint form lines up with the app&rsquo;s own inputs instead of sitting a step larger beside them.",
        },
        {
          name: "corner / padding / raisedSurface",
          type: "SurfaceCorner / SurfacePadding / boolean",
          default: '&quot;rounded-md&quot; / &quot;md&quot; / false',
          description:
            "Card decoration, forwarded to the Panel (DynamicFormField.tsx:422-436). The corner is a token on a scale rather than a Tailwind class, resolved by the theme; raisedSurface forces at least the first nested-panels depth step, which is the fix for a tinted card that disappears into a matching background.",
        },
        {
          name: "listRows",
          type: "number",
          default: "4",
          description:
            "How many lines a List field&rsquo;s textarea shows before it scrolls (DynamicFormField.tsx:358). Each non-empty line is one entry, and an empty line is dropped rather than reported as an empty entry.",
        },
        {
          name: "disabled / readOnly",
          type: "boolean",
          default: "false",
          description:
            "Neither reports anything: the change handler returns before onChange when either is set (DynamicFormField.tsx:244). Read-only also locks the text controls instead of only muting them, and a checkbox or a key/value editor is disabled outright, because those have no read-only state to be in.",
        },
        {
          name: "glassOpacity / transparency / vibrancy / specularMode",
          type: "GlassOpacity / SurfaceTransparency / GlassVibrancy / SpecularMode",
          description:
            "Forwarded to the card&rsquo;s Panel (DynamicFormField.tsx:429-432) and only visible on the see-through variants — on an elevated card they have nothing to act on. Left out, the variant paints its own recipe.",
        },
        {
          name: "className",
          type: "string",
          description:
            "Added to the card — or to the plain wrapper when variant is plain. It is the only place the prop reaches; the label, the notes and the entry keep their own classes.",
        },
      ]}
    />

    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Every value type"
        description="One parameter of each type a blueprint can declare. List renders a line-per-entry textarea and Map renders the kit's key/value editor — the two types that used to fall through to nothing and draw an empty bordered card."
        code={valueTypesCode}
        filename="ValueTypes.tsx"
      >
        <ValueTypes />
      </ExampleCard>
      <ExampleCard
        title="A form, not a stack of boxes"
        description='variant="plain" drops the per-field card so a whole parameter set reads as one surface. Every field used to force its own bordered card, with no way to turn it off.'
        code={plainFormCode}
        filename="PlainForm.tsx"
      >
        <PlainForm />
      </ExampleCard>
      <ExampleCard
        title="Required and errors"
        description="The label, the marker, the hint and the error all come from FormField rather than being hand-rolled per branch — which is why the error now shows for a checkbox, where the old boolean branch rendered none at all."
        code={validationCode}
        filename="Validation.tsx"
      >
        <Validation />
      </ExampleCard>
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The label is a real <C>label</C> wired to the control by <C>htmlFor</C>, and the
          hint, the help text and the error are named to it through <C>aria-describedby</C>{" "}
          rather than left as stray paragraphs beside it (FormField.tsx:123, 182). The
          required asterisk is <C>aria-hidden</C> decoration; what a reader actually hears is{" "}
          <C>aria-required</C> on the control (FormField.tsx:130-133) — which is also why the
          flag has to be read under both spellings.
        </p>
        <p>
          Two branches deliberately skip <C>FormField</C>: a checkbox carries its own label
          and description, so drawing a second one above it would announce the same field
          twice (DynamicFormField.tsx:389-396), and a Map field is the key/value editor, which
          names its own rows <C>{"Key 1"}</C> and <C>{"Value 1"}</C> and calls its remove
          button <C>{"Remove key 1"}</C> — the row&rsquo;s position, not the entry&rsquo;s
          contents, so a reader knows which row they are on their way out of
          (KeyValueArrayField.tsx:281-318). An optional
          select opens on a localized <C>{"Select…"}</C> empty option so that a value nobody
          chose is never reported as one that was (DynamicFormField.tsx:321-323); a required
          one has no such option to land on.
        </p>
        <p>
          The parameter&rsquo;s <C>name</C>, <C>hint</C> and <C>help</C> are the app&rsquo;s
          own words and are read aloud as written — nothing here invents a name for a field the
          blueprint left unnamed.
        </p>
      </A11yTopic>
      <A11yTopic title="Keyboard support">
        <p>
          The component attaches no key handler to anything — there is no <C>onKeyDown</C> in
          it or in any control it renders. Every branch is a native control, so the table below
          is the browser&rsquo;s own behaviour on those controls, which is worth stating
          precisely: it means there is no key this component swallows and none it has to
          remember to pass on.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["Tab"],
              action: (
                <>
                  Reaches the field&rsquo;s controls in DOM order: the entry, then the help
                  disclosure, then the key/value editor&rsquo;s rows and its add button. A{" "}
                  <C>disabled</C> field&rsquo;s control is out of the order entirely; a{" "}
                  <C>readOnly</C> one stays in it — its text simply will not change.
                </>
              ),
            },
            {
              keys: ["Enter", "Space"],
              action: (
                <>
                  On the help block&rsquo;s disclosure button, which is a real{" "}
                  <C>{"button type=button"}</C> carrying <C>aria-expanded</C> and{" "}
                  <C>aria-controls</C> (CollapsibleHelpText.tsx:210-216), and on the key/value
                  editor&rsquo;s add and remove buttons: native button behaviour, not a handler
                  this component wrote.
                </>
              ),
            },
            {
              keys: ["ArrowUp", "ArrowDown"],
              action: (
                <>
                  Inside the select branch, which is a real <C>select</C> element
                  (Select.tsx:296) rather than a listbox the kit built — the option list, the
                  type-ahead and the caret are the browser&rsquo;s, and <C>Home</C> and{" "}
                  <C>End</C> go to the first and last option. A reader&rsquo;s own select keys
                  work on a blueprint form the way they do on any form.
                </>
              ),
            },
            {
              keys: ["Enter"],
              action: (
                <>
                  In a List field&rsquo;s textarea, the one place where a newline is the value:
                  each non-empty line becomes an entry, and an empty line is dropped rather than
                  reported as an empty entry (DynamicFormField.tsx:362-366).
                </>
              ),
            },
          ]}
        />
        <p>
          Blur, not a key, is the other trigger worth knowing about: leaving a text or number
          field that names a <C>depends_on</C> reports its value again with{" "}
          <C>trigger=true</C>, so the fields listening to it re-evaluate
          (DynamicFormField.tsx:253-261).
        </p>
      </A11yTopic>
      <A11yTopic title="Contrast">
        <p>
          The card and the entry are decorated separately, which is what keeps a tinted form
          readable: <C>tone</C> tints the card and the accents around the field, while{" "}
          <C>inputTone</C> and <C>inputFillTone</C> decide the entry&rsquo;s accent and fill, so
          a filled entry can be rose while its focus ring stays a colour that survives on it.
          With <C>tone</C> unset the card is untinted and the accents are the neutral pair, not
          a hue that has to be fought.
        </p>
        <p>
          A tinted card on a matching background is the failure this page can show, and{" "}
          <C>raisedSurface</C> is the lever for it — a depth step the stage can only report as
          the shadow the card itself paints, because that step is taken when a card sits inside
          another one. The hint and the error are set in the same <C>size</C> scale as the
          control, so a small form does not shrink its validation message into unreadability —
          and a required field is marked by more than colour, since the asterisk and{" "}
          <C>aria-required</C> carry it too.
        </p>
      </A11yTopic>
      <A11yTopic title="Internationalization">
        <p>
          Three strings belong to this component and all three are read from the kit catalogs at
          render time, not captured at module load: the help heading{" "}
          <C>&quot;What is this?&quot;</C> (DynamicFormField.tsx:231), the optional
          select&rsquo;s empty option <C>&quot;Select…&quot;</C> (DynamicFormField.tsx:322) and
          the List&rsquo;s one-per-line hint <C>&quot;One entry per line&quot;</C>{" "}
          (DynamicFormField.tsx:361). A German form shows <C>&quot;Was ist das?&quot;</C>,{" "}
          <C>&quot;Auswählen…&quot;</C> and <C>&quot;Ein Eintrag pro Zeile&quot;</C>. The help
          block&rsquo;s own expand and collapse labels come from <C>CollapsibleHelpText</C>,
          which keeps its own strings.
        </p>
        <p>
          Everything else on screen is app data: the parameter&rsquo;s <C>name</C>, <C>hint</C>,{" "}
          <C>help</C> and option labels pass through untouched, because they came out of a
          blueprint, and a translated field label would no longer name the thing it configures.
          One detail is easy to get wrong and is worth copying: those three kit strings are read
          inside the body, since a default evaluated while destructuring props is locale-blind
          (DynamicFormField.tsx:229-231).
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default DynamicFormFieldPage;
