import React from "react";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
  type KeyboardBinding,
  type PropDoc,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { FormPlayground } from "./FormPlayground";
import AccountForm from "./examples/AccountForm";
import accountFormCode from "./examples/AccountForm.tsx?raw";
import Sections from "./examples/Sections";
import sectionsCode from "./examples/Sections.tsx?raw";
import Layouts from "./examples/Layouts";
import layoutsCode from "./examples/Layouts.tsx?raw";
import InlineFields from "./examples/InlineFields";
import inlineFieldsCode from "./examples/InlineFields.tsx?raw";
import FieldStates from "./examples/FieldStates";
import fieldStatesCode from "./examples/FieldStates.tsx?raw";
import WrapperChild from "./examples/WrapperChild";
import wrapperChildCode from "./examples/WrapperChild.tsx?raw";

/* -------------------------------------------------------------------------- *
 * Every line below is read off the three source files — `FormField.tsx`,
 * `FormLayout.tsx`, `FormSection.tsx` — and where the JSDoc and the code
 * disagree the code is what the table says, because that is what the reader's
 * build does. `FormField` is the only one of the three that touches the
 * control, so it is also the only one whose props can be wrong in a way the
 * eye cannot see.
 * -------------------------------------------------------------------------- */

export const FORM_FIELD_PROPS: PropDoc[] = [
  {
    name: "children",
    type: "ReactNode",
    description:
      "The control. FormField clones id, aria-describedby (merged with whatever the child already had), aria-invalid and aria-required onto it — onto the direct child, which is why a wrapper div absorbs all of it and leaves the input underneath unlabelled (:93–135). A non-element child is passed through with nothing cloned at all (:135).",
  },
  {
    name: "label",
    type: "ReactNode",
    description:
      "Rendered inside a real <label htmlFor>, which is the whole point of the component. The row above the control is drawn only when there is a label, an optional mark, or an action in stacked layout (:177–210).",
  },
  {
    name: "labelFor",
    type: "string",
    description:
      "The id the label points at. Left unset, FormField takes the child's own id, and failing that generates field-… and clones it onto the child — the clone is always applied, because a label pointing at an id that exists nowhere is worse than no label element (:97, :118–120).",
  },
  {
    name: "description",
    type: "ReactNode",
    description:
      "A <p> under the label, carrying the id …-description, first in the control's aria-describedby (:104, :211–218).",
  },
  {
    name: "hint",
    type: "ReactNode",
    description:
      "Muted note under the control. An error takes its place on screen while its id stays in aria-describedby, so the announcement keeps pointing at an element that is no longer rendered (:105, :109–112, :249–253). Its colour follows validationStatus — rose on error, emerald on success (:167–172).",
  },
  {
    name: "helpText",
    type: "ReactNode",
    description:
      "The muted note that is never replaced: it renders above the error rather than instead of it, and it keeps its muted colour even under success (:237–244).",
  },
  {
    name: "error",
    type: "ReactNode",
    description:
      "Takes the note slot in rose and is the invalid state on its own — aria-invalid follows error without any validationStatus written (:101–102, :129, :245–248).",
  },
  {
    name: "validationStatus",
    type: '"none" | "error" | "success"',
    default: 'error ? "error" : "none"',
    description:
      "Derived, so setting only error is correct rather than incomplete. Only error reaches the control; success is colour and prose, and the notes being plain paragraphs means a status that changes after the field was focused is never announced (:101–102, :167–172, :235–255).",
  },
  {
    name: "required",
    type: "boolean",
    default: "false",
    description:
      "Sets aria-required on the control and paints a rose asterisk that is aria-hidden decoration — the announcement is the attribute, not the star (:130–133, :190–197).",
  },
  {
    name: "optionalLabel",
    type: "ReactNode",
    description:
      "Muted copy beside the label, drawn only while required is off — a field cannot be both, and the star and this mark are mutually exclusive by construction (:200–204).",
  },
  {
    name: "labelAction",
    type: "ReactNode",
    description:
      "A slot, not a button: opposite the label in stacked layout, under the description in inline. In DOM order it comes before the control it acts on, which is what Tab hands the reader (:206–208, :219–221).",
  },
  {
    name: "layout",
    type: '"stacked" | "inline"',
    default: '"stacked"',
    description:
      "Inline becomes sm:grid sm:grid-cols-3 — label one column of three, control two. Stacked is a column with an aria-hidden spacer between label block and control, which is what keeps controls on one line in a stretched row; inside a FieldRow that spacer is dropped and the three blocks place onto the row's subgrid instead (:137–165, :224–226).",
  },
  {
    name: "size",
    type: "ControlSize",
    default: '"md"',
    description:
      "Type scale for the label and the notes only — xs text-xs/text-xs, sm text-sm/text-xs, md text-sm/text-sm, lg text-base/text-sm, xl text-lg/text-base (:46–52). The control's own size is the child's business; FormField never resizes it.",
  },
  {
    name: "width",
    type: '"auto" | "full"',
    default: '"auto"',
    description:
      "w-auto or w-full on the field's root; inside a FormLayout cell the grid is what actually decides the measure (:147, :175).",
  },
  {
    name: "className",
    type: "string",
    description:
      "Appended after the layout and width classes on the field root, so it wins the tie (:175).",
  },
];

export const FORM_LAYOUT_PROPS: PropDoc[] = [
  {
    name: "columns",
    type: "1 | 2 | 3 | 4",
    default: "1",
    description:
      "Responsive counts, not fixed ones: 2 is grid-cols-1 sm:grid-cols-2 and 4 is grid-cols-1 sm:grid-cols-2 lg:grid-cols-4, so every count ends up one column on a narrow screen (:8–13, :72).",
  },
  {
    name: "gap",
    type: "ControlSize",
    default: '"md"',
    description:
      "Both axes from one value — md is gap-x-6 gap-y-6, xl is gap-x-10 gap-y-10 (:16–22, :73).",
  },
  {
    name: "verticalPadding",
    type: "ControlSize",
    default: '"sm"',
    description:
      "py-2 at sm up to py-8 at xl, and nothing horizontally on purpose: a layout primitive that insets itself pulls its fields out of line with the section heading above them (:24–30, :67–70).",
  },
  {
    name: "align",
    type: '"start" | "center" | "stretch"',
    default: '"stretch"',
    description:
      "items-stretch, and FormField spends the row's height on a spacer, so controls start on one line however much label, description or hint each field carries. start top-aligns the labels and lets the controls drift by exactly that much top matter; center centres whole fields (:41–45, :71).",
  },
  {
    name: "children",
    type: "ReactNode",
    description:
      "Anything. The grid does not know what a field is — it is a div with grid classes, which is also why nothing in it submits, validates or announces (:57–79).",
  },
  {
    name: "className",
    type: "string",
    description: "Appended to the grid root (:65–75).",
  },
];

export const FORM_SECTION_PROPS: PropDoc[] = [
  {
    name: "children",
    type: "ReactNode",
    description:
      "The body: space-y-6 inside the padded body div, with Panel's own body spacing switched off so this is the only rhythm in the card (:108, :79–89).",
  },
  {
    name: "title",
    type: "ReactNode",
    description:
      "An <h2 className=\"text-base font-semibold leading-6\"> in the header. The level is fixed whatever your document's outline is, and the colour comes from the surface so a glass section darkens its heading instead of losing it (:93–100, :76).",
  },
  {
    name: "description",
    type: "ReactNode",
    description:
      "A <p> under the heading. The header — and its border-b — exists only when a title or a description is present, so a section with neither is just a box (:92, :101–105).",
  },
  {
    name: "footer",
    type: "ReactNode",
    description:
      "A row above a border-t, rendered only when supplied. The kit contributes no buttons, no submit and no disabled state here: the actions are entirely the page's own (:110–115).",
  },
  {
    name: "padding",
    type: "ControlSize",
    default: '"md"',
    description:
      "Header, body and footer as one set — md is px-6 py-5 / px-6 py-6 / px-6 py-4, so the footer is deliberately tighter than the body it sits under (:15–24, :72).",
  },
  {
    name: "variant",
    type: "PanelVariant",
    default: '"elevated"',
    description:
      "A FormSection is a Panel, not a copy of one: the variant goes straight through, and the heading, description and dividers are taken from that surface's text tokens (:76, :79–89).",
  },
  {
    name: "tone",
    type: "SurfaceTone",
    default: '"none"',
    description:
      "An optional tint. The code default is none — these docs once said \"neutral\", which is a colour and not what an untinted section renders (:35, :64, :80).",
  },
  {
    name: "corner",
    type: "PanelCorner",
    default: '"rounded-md"',
    description:
      "Forwarded to Panel (:44, :81). These are tokens, not Tailwind classes, and they land one step above their name: rounded-md produces rounded-2xl (1rem), rounded-xl produces rounded-4xl (2rem), none produces rounded-none and auto inherits the theme's container corner (Theme.ts:1511–1526).",
  },
  {
    name: "vibrancy",
    type: "GlassVibrancy",
    description: "For the liquid-glass variant; otherwise Panel ignores it (:46, :84).",
  },
  {
    name: "glassOpacity",
    type: "GlassOpacity",
    description: "How sheer the glass is, forwarded to Panel (:47, :85).",
  },
  {
    name: "transparency",
    type: "SurfaceTransparency",
    description: "Forwarded to Panel (:48, :86).",
  },
  {
    name: "specularMode",
    type: "PanelSpecularMode",
    description: "The sheen across the surface, forwarded to Panel (:49, :87).",
  },
  {
    name: "raisedSurface",
    type: "boolean",
    default: "false",
    description:
      "Forces at least the first nested-panels depth step — the tinted-card-on-a-matching-background fix, so an untinted-looking section can be given its edge back without changing its colour (:50–51, :89).",
  },
  {
    name: "className",
    type: "string",
    description: "Goes to Panel's root, not to the body (:88).",
  },
];

const KEYBOARD_BINDINGS: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Visits the fields in DOM order. Native: none of the three components attaches a key handler of its own.",
  },
  {
    keys: ["Space"],
    action:
      "Activates a real button you put in the footer or in labelAction. Native button behaviour, not the kit's.",
  },
  {
    keys: ["Enter"],
    action:
      "Activates the same buttons. Nothing here submits anything, because nothing here is a form element.",
  },
];

const ASSOCIATION_CODE = `// Both fields ask for the same thing. Only the first gets it.
<FormField label="Nickname" hint="The element below is the control.">
  <Input />
</FormField>

<FormField label="Team" hint="The element below is a div.">
  <div>
    {/* The id, the descriptions, aria-invalid and aria-required stop at the
        div; the input is announced as an unlabelled box. */}
    <Input />
  </div>
</FormField>`;

const VALIDATION_CODE = `// error is the invalid state on its own — no validationStatus needed.
<FormField
  label="Password"
  error="Password must be at least 8 characters."
  helpText="Eight characters is the minimum; a passphrase is easier."
>
  <Input type="password" />
</FormField>

// The notes are plain paragraphs, so a validation attempt that lands after
// the field was focused is not announced. Move the reason into a live region
// of your own if the field is supposed to speak when validation runs.
<FormField label="Email" hint="We only use this for account notices.">
  <Input type="email" />
</FormField>`;

export const FormPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Form"
      description="FormSection, FormLayout and FormField — a panel with header and footer, a responsive grid, and label/a11y wiring for each control."
    />
    <FormPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Account form"
        description="All three together: a section with a header and an action footer, a two-column layout for the short fields, and the long one full width beneath them."
        code={accountFormCode}
        filename="AccountForm.tsx"
      >
        <AccountForm />
      </ExampleCard>
      <ExampleCard
        title="Section surfaces"
        description="A FormSection is a Panel, so a form can be a card, a tonal block or glass — the heading, the notes and both dividers follow the surface rather than the page."
        code={sectionsCode}
        filename="Sections.tsx"
      >
        <Sections />
      </ExampleCard>
      <ExampleCard
        title="Column counts"
        description="One value from 1 to 4, and every count collapses to a single column on narrow screens. Rows stretch, so the field with no description still starts its control on the same line as the one with three lines of help."
        code={layoutsCode}
        filename="Layouts.tsx"
      >
        <Layouts />
      </ExampleCard>
      <ExampleCard
        title="Inline fields"
        description={`layout="inline" makes the field a three-column grid on wide screens: the label takes one, the control two, and the action moves under the description where there is room for it.`}
        code={inlineFieldsCode}
        filename="InlineFields.tsx"
      >
        <InlineFields />
      </ExampleCard>
      <ExampleCard
        title="Field states"
        description={`An error implies the invalid state and takes the hint's place; validationStatus="success" colours the notes without saying anything; required adds aria-required while optionalLabel marks the inverse — and disappears the moment required is set.`}
        code={fieldStatesCode}
        filename="FieldStates.tsx"
      >
        <FieldStates />
      </ExampleCard>
      <ExampleCard
        title="The wrapper that swallows the label"
        description="Two identical fields, one with a div between FormField and the input. The clone lands on the direct child, so the second label points at a div and the input underneath is never named. Click either label to feel the difference."
        code={wrapperChildCode}
        filename="WrapperChild.tsx"
      >
        <WrapperChild />
      </ExampleCard>
    </section>

    <PropsTable title="FormField" props={FORM_FIELD_PROPS} />
    <PropsTable title="FormLayout" props={FORM_LAYOUT_PROPS} />
    <PropsTable title="FormSection" props={FORM_SECTION_PROPS} />

    <A11ySection>
      <A11yTopic title="What a screen reader actually gets">
        <p>
          One of these three components touches the control, and it does it by{" "}
          <em>cloning</em>. <C>FormField</C> computes an id — <C>labelFor</C>,
          else the child's own <C>id</C>, else one it generates — and clones{" "}
          <C>id</C>, <C>aria-describedby</C>, <C>aria-invalid</C> and{" "}
          <C>aria-required</C> onto the element you handed it{" "}
          <C>children</C>. It is always applied, because a{" "}
          <C>&lt;label htmlFor&gt;</C> pointing at an id that exists nowhere is
          worse than no label element at all (:97, :114–135). That is also the
          whole failure mode: put a <C>&lt;div&gt;</C> between the field and the
          input and every one of those attributes stops at the div, while the
          input underneath stays an unlabelled box that Tab still walks into.
          The clone also merges with a description id the child already carried,
          so your own <C>aria-describedby</C> is not lost (:121–127).
        </p>
        <A11yCode code={ASSOCIATION_CODE} filename="field-association.tsx" />
      </A11yTopic>
      <A11yTopic title="Notes, and who reads them">
        <p>
          <C>description</C> goes under the label; <C>hint</C>, <C>helpText</C>{" "}
          and <C>error</C> go under the control, and all four are listed on the
          control's <C>aria-describedby</C> in that order (:104–112). Two
          consequences are worth knowing before you ship a form. An{" "}
          <C>error</C> replaces the <C>hint</C> on screen but the hint's id stays
          in the list, so the announcement still refers to a paragraph that is
          not rendered (:245–253). And the notes are ordinary paragraphs — there
          is no live region anywhere in these three files — so a validation
          result that appears <em>after</em> the reader has left the field is
          never announced: they hear it only by tabbing back. If a failed submit
          is meant to speak, that is a <C>role="status"</C> you add, not one the
          kit adds.
        </p>
        <A11yCode code={VALIDATION_CODE} filename="field-validation.tsx" />
      </A11yTopic>
      <A11yTopic title="Keyboard support">
        <p>
          Grep the three files for <C>onKeyDown</C>, <C>onKeyPress</C> or{" "}
          <C>tabIndex</C>: there is nothing. What the reader can do with a
          keyboard is what a browser does with labels, inputs and the buttons you
          supply — plus one ordering fact that is the kit's doing, since the{" "}
          <C>labelAction</C> slot lives in the label row and is therefore reached
          <em> before</em> the field it acts on (:206–208).
        </p>
        <KeyboardSupportTable bindings={KEYBOARD_BINDINGS} />
      </A11yTopic>
      <A11yTopic title="Internationalization">
        <p>
          There is nothing to translate because there is nothing to translate
          <em>from</em>: no catalog key, no provider, no built-in string appears
          in any of the three components. Label, description, hint, help text,
          error and optional label are all <C>ReactNode</C>s you pass in, so your
          own i18n layer feeds them untouched — and the required asterisk is
          typography, not text (:190–197). Direction is the document's business
          too: the layout is grids and flex columns with symmetric gutters, so it
          flips with the page. The one directional class in the set is{" "}
          <C>ml-1</C> on that asterisk (:192), so in a right-to-left language the
          star hugs the wrong edge of the word — cosmetic, and yours to override
          with <C>className</C> or a logical-property utility.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default FormPage;
