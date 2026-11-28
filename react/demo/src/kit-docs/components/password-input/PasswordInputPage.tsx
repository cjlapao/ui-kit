import React from "react";
import {
  A11yCode,
  A11ySection,
  A11yTopic,
  C,
  KeyboardSupportTable,
  PropsTable,
} from "../../shared/A11ySections";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
import { PasswordInputPlayground } from "./PasswordInputPlayground";
import AsInput from "./examples/AsInput";
import asInputCode from "./examples/AsInput.tsx?raw";
import Sizes from "./examples/Sizes";
import sizesCode from "./examples/Sizes.tsx?raw";
import States from "./examples/States";
import statesCode from "./examples/States.tsx?raw";

/** What the field looks like once the component has finished deciding. */
const RENDERED_FIELD = `<!-- masked, and the toggle offered -->
<div class="…field box…">
  <input type="password" name="password" aria-label="Password" />
  <button type="button" aria-label="Show password">
    <svg aria-hidden="true"><!-- EyeOpen, at the size's icon step --></svg>
  </button>
</div>`;

export const PasswordInputPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Password Input"
      description="An Input that masks its value, with a reveal toggle in the trailing slot. It is the same control: every variant, size, tone, validation state, icon and native attribute behaves identically, and the field markup is asserted to match a bare Input at the same settings."
    />
    <PasswordInputPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="It is an Input"
        description="Each row pairs the two at identical settings. The field markup is byte-identical in the tests — the only differences you should see are the mask and the eye."
        code={asInputCode}
        filename="AsInput.tsx"
      >
        <AsInput />
      </ExampleCard>
      <ExampleCard
        title="Sizes"
        description="The reveal glyph is a registry icon, so it scales with the field. It used to be a raw component with a hardcoded `w-4 h-4` that stayed 16px at every size."
        code={sizesCode}
        filename="Sizes.tsx"
      >
        <Sizes />
      </ExampleCard>
      <ExampleCard
        title="When the toggle is offered"
        description="Not on a disabled or read-only field — it used to stay live there, so a password the user could not edit could still be read back."
        code={statesCode}
        filename="States.tsx"
      >
        <States />
      </ExampleCard>
    </section>
    <PropsTable
      props={[
        {
          name: "revealable",
          type: "boolean",
          default: "true",
          description:
            "Offer the eye at all. Turn it off for a secret that should never read back — a key being re-entered. `disabled` and `readOnly` withdraw it as well, which they did not used to: a field the user could not edit could still have its value shown.",
        },
        {
          name: "revealed",
          type: "boolean",
          default: "unset — the component keeps the flag itself",
          description:
            "Controlled reveal state. Passing it makes the component stop storing the answer, so if `onRevealedChange` is not wired back to state the eye clicks and the mask stays exactly where it was.",
        },
        {
          name: "onRevealedChange",
          type: "(revealed: boolean) => void",
          description:
            "Fires on every flip — the only callback the toggle has. It reports the event and never the value, so it is safe to point at a log.",
        },
        {
          name: "type",
          type: "omitted from the public props",
          description:
            "This component owns it, since masking *is* the component. It is computed as revealed-and-safe, never accepted: a `revealed` field that is `disabled` or `readOnly` still comes out as a password input.",
        },
        {
          name: "trailingIcon, onTrailingIconClick",
          type: "omitted from the public props",
          description:
            "The other two omissions. They are what an `Input`&rsquo;s trailing slot takes, and here the eye is built from them — a glyph from the registry and the flip handler — so there is nothing left for a caller to put there.",
        },
        {
          name: "trailingIconLabel",
          type: "string",
          description:
            "Survives the type check and then does nothing: the component always hands `Input` its own label, read from the kit catalogue, so this prop never reaches the button on a password field. It is the prop that names the eye on a plain `Input`.",
        },
        {
          name: "variant",
          type: "InputVariant",
          default: '&quot;flat&quot;',
          description:
            "The surface, exactly as the Input page describes it. The mask and the eye ride along with all six; `underline` has no box, so the eye sits at the end of the rule like everything else.",
        },
        {
          name: "size",
          type: "ControlSize",
          default: '&quot;md&quot;',
          description:
            "Also sets the eye. The glyph is a registry icon drawn at the size&rsquo;s own icon step and the button takes the size&rsquo;s inline-button box, which is why the eye is no longer 16px at every size.",
        },
        {
          name: "tone",
          type: "TrueColor",
          default: '&quot;blue&quot;',
          description:
            "The hue the focus border, ring, both icons, `ghost`&rsquo;s hover rim and the gradient halo follow. `color` is the alias.",
        },
        {
          name: "fillTone",
          type: "TrueColor",
          default: '&quot;none&quot; — the variant&rsquo;s own fill',
          description:
            "The hue the fill wears when it should disagree with `tone`; focus, the ring and the eye keep following `tone`, so a rose-filled field still focuses blue. `underline` paints no box, so it is a no-op there.",
        },
        {
          name: "glowIntensity, gradientFrom, gradientTo",
          type: "GlowIntensity | string",
          default: '&quot;subtle&quot;, then the tone&rsquo;s 600 and 400',
          description:
            "The halo behind the field, which exists only on `variant=&quot;gradient&quot;`. It is a glow, not a mask: it never changes what the field reports itself to be.",
        },
        {
          name: "validationStatus",
          type: "InputValidationStatus",
          default: '&quot;none&quot;',
          description:
            "The field&rsquo;s own verdict — `error` or `success` replaces the resting edge and tints the status glyph. The mask is indifferent to all of it.",
        },
        {
          name: "leadingIcon",
          type: "string | ReactElement",
          description:
            "A glyph in front of the value: a registry name, drawn at the size&rsquo;s icon step, or your own element. The trailing side is not yours — see above.",
        },
        {
          name: "defaultValue",
          type: "string",
          description:
            "The string to start the field with, which is what an uncontrolled form hands back on submit. Pass `value` with `onChange` instead when the page wants to hold it — the mask is identical either way, and the reveal state has nothing to do with either.",
        },
        {
          name: "placeholder",
          type: "string",
          description:
            "Shown while the field is empty, so it is the one visible word here that is yours to translate rather than the kit&rsquo;s.",
        },
        {
          name: "name",
          type: "string",
          description:
            "The name the value submits under. Without it the string never reaches your server: `FormData` leaves an unnamed control out of the body.",
        },
        {
          name: "aria-label",
          type: "string",
          description:
            "What a reader is told the field is, on top of what the eye says about itself. A visible `label` wired by `FormField` is better; this is for the field that has none.",
        },
        {
          name: "readOnly",
          type: "boolean",
          description:
            "Readable, not editable — and no eye either. Its value still goes out in a submit, which `disabled`&rsquo;s does not.",
        },
        {
          name: "disabled",
          type: "boolean",
          description:
            "Locks the field, dims the box, drops the toggle, and takes the value out of any submit.",
        },
        {
          name: "className",
          type: "string",
          description:
            "Classes for the field box — the wrapper. Not for the text element; see below.",
        },
        {
          name: "inputClassName",
          type: "string",
          description:
            "Classes for the `<input>` itself, which is where typographic tweaks belong. `wrapperClassName` is the older of the two box props and lands on the same box as `className`, applied just before it.",
        },
        {
          name: "ref",
          type: "ForwardedRef<HTMLInputElement>",
          description:
            "Lands on the `<input>`, not the box: focus it, read the selection, measure the caret. The reveal state stays private unless you pass `revealed`.",
        },
      ]}
    />
    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The mask is the browser&rsquo;s job — <C>type=&quot;password&quot;</C>{" "}
          is what makes dots out of characters, and no assistive tech needs to be
          told more than that. What the component adds is one button with a name
          that describes the action it is about to take: &ldquo;Show
          password&rdquo; while masked, &ldquo;Hide password&rdquo; while revealed.
          It is deliberately not an <C>aria-pressed</C> toggle — a pressed state
          pairs with a static label, and swapping the name instead avoids a
          &ldquo;Show password, pressed&rdquo; double message. Because the name
          changes with the state, refocusing the button reports the state without
          the field having to say anything.
        </p>
        <A11yCode code={RENDERED_FIELD} filename="Rendered field" />
        <p>
          The glyph is <C>aria-hidden</C> by the icon renderer, so it never adds a
          second, meaningless name to the button — and when no toggle is offered
          there is no button in the tree at all, rather than a silent one. The
          field&rsquo;s own accessible name is the caller&rsquo;s business: a
          <C>FormField</C> label, or <C>aria-label</C>.
        </p>
      </A11yTopic>
      <A11yTopic title="Keyboard support">
        <p>
          There is nothing custom, which is the point: the component contains no
          key handler and no <C>tabIndex</C>, so both elements answer to the
          browser, and revealing moves focus nowhere — the keyboard user sees the
          text where they left their hands.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["Tab"],
              action:
                "reaches the field, then the eye. Both are ordinary elements — a text input and a button in document order — so the order is the browser&rsquo;s and nothing here overrides it.",
            },
            {
              keys: ["Enter"],
              action:
                "activates the focused eye. That is the browser activating a <button>, not a handler: the component never looks at which key was pressed.",
            },
            {
              keys: ["Space"],
              action:
                "the same activation, because it is a real button and not a clickable span. Focus stays on it afterwards either way.",
            },
          ]}
        />
        <p>
          The masked field keeps everything a password field already does — paste
          rules, autofill prompts, the reveal-on-hover bubbles some browsers add —
          and <C>type=&quot;button&quot;</C> on the eye means activating it can
          never submit the form around it.
        </p>
      </A11yTopic>
      <A11yTopic title="Internationalization">
        <p>
          Two strings, both in the kit catalogue, both reached through{" "}
          <C>useKitT()</C>: <C>kit.passwordinput.show</C> and{" "}
          <C>kit.passwordinput.hide</C>. They are the button&rsquo;s entire
          accessible name, flipped with the state — which is why they are asserted
          in all five built-in catalogues rather than left to English:
        </p>
        <A11yCode
          code={`en  "Show password"   / "Hide password"
de  "Passwort anzeigen" / "Passwort verbergen"
fr  "Afficher le mot de passe" / "Masquer le mot de passe"
es  "Mostrar contraseña" / "Ocultar contraseña"
pt  "Mostrar senha"      / "Ocultar senha"`}
          filename="kit.passwordinput.{show,hide}"
        />
        <p>
          The keys are branched on as whole strings rather than interpolated into
          one, so the kit&rsquo;s dead-key scan can see them used.
          <C>Input</C> has a third string on this path,
          <C>kit.input.trailingAction</C> (&ldquo;Input action&rdquo;), which names
          any clickable trailing icon that arrived without a label — unreachable
          here, because this component always supplies its own. Everything else
          visible is the caller&rsquo;s (<C>placeholder</C>, the label, the
          validation copy beside the field) or the browser&rsquo;s (the dots, the
          autofill prompts). <C>dir</C> is inherited, not managed: under RTL the
          row reverses and the eye moves to what is then the trailing edge, exactly
          as it does on a plain <C>Input</C> with a trailing icon.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default PasswordInputPage;
