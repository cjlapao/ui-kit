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
import { InputOtpPlayground } from "./InputOtpPlayground";
import Basic from "./examples/Basic";
import basicCode from "./examples/Basic.tsx?raw";
import Controlled from "./examples/Controlled";
import controlledCode from "./examples/Controlled.tsx?raw";
import Mask from "./examples/Mask";
import maskCode from "./examples/Mask.tsx?raw";
import IntegerOnly from "./examples/IntegerOnly";
import integerOnlyCode from "./examples/IntegerOnly.tsx?raw";
import Ghost from "./examples/Ghost";
import ghostCode from "./examples/Ghost.tsx?raw";
import Sizes from "./examples/Sizes";
import sizesCode from "./examples/Sizes.tsx?raw";
import Disabled from "./examples/Disabled";
import disabledCode from "./examples/Disabled.tsx?raw";
import Custom from "./examples/Custom";
import customCode from "./examples/Custom.tsx?raw";
import Sample from "./examples/Sample";
import sampleCode from "./examples/Sample.tsx?raw";

export const InputOtpPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Input OTP"
      description="Single-character cells for one-time codes — typed, pasted or autocompleted, with masking, integer-only input and an onComplete callback. The cells are ordinary fields, so they wear the same six surfaces, tones and focus rings as every other input."
    />
    <InputOtpPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Basic"
        description="Uncontrolled, with the cell count set by `length`. Each cell takes one character and focus advances as you type."
        code={basicCode}
        filename="Basic.tsx"
      >
        <Basic />
      </ExampleCard>
      <ExampleCard
        title="Controlled"
        description="Drive the code from your own state — the value readout and reset button follow `onChange`."
        code={controlledCode}
        filename="Controlled.tsx"
      >
        <Controlled />
      </ExampleCard>
      <ExampleCard
        title="Mask"
        description="`mask` switches the cells to password inputs so the characters are hidden behind the browser&rsquo;s mask."
        code={maskCode}
        filename="Mask.tsx"
      >
        <Mask />
      </ExampleCard>
      <ExampleCard
        title="Integer Only"
        description="`integerOnly` filters everything but 0–9 and hints a numeric keyboard to mobile browsers."
        code={integerOnlyCode}
        filename="IntegerOnly.tsx"
      >
        <IntegerOnly />
      </ExampleCard>
      <ExampleCard
        title="Ghost fill"
        description="The soft, tone-tinted surface of the shared family — the whole input surface set (flat, elevated, ghost, underline, glass, gradient) reaches the cells, `glass` blurring and `gradient` glowing behind the group."
        code={ghostCode}
        filename="Ghost.tsx"
      >
        <Ghost />
      </ExampleCard>
      <ExampleCard
        title="Sizes"
        description="The shared control scale, so an OTP lines up with the inputs beside it."
        code={sizesCode}
        filename="Sizes.tsx"
      >
        <Sizes />
      </ExampleCard>
      <ExampleCard
        title="Disabled"
        description="`disabled` freezes the cells — the existing code stays visible but untouchable."
        code={disabledCode}
        filename="Disabled.tsx"
      >
        <Disabled />
      </ExampleCard>
      <ExampleCard
        title="Custom"
        description="`renderCell` replaces the default box. Spread the provided `inputProps` onto your own `<input>` to keep the value, events and aria wiring."
        code={customCode}
        filename="Custom.tsx"
      >
        <Custom />
      </ExampleCard>
      <ExampleCard
        title="Sample"
        description="A sign-in flow: a 6-digit code, a resend action and a submit button that unlocks only when the code is complete."
        code={sampleCode}
        filename="Sample.tsx"
      >
        <Sample />
      </ExampleCard>
    </section>
    <PropsTable
      props={[
        {
          name: "value / defaultValue",
          type: "string",
          description:
            "The full code, one character per cell — controlled and uncontrolled, exactly as on an `<input>`. It is one contiguous string, which is why a keystroke in a hole past the last filled cell writes at the end rather than into the gap: the model cannot express a gap.",
        },
        {
          name: "onChange / onComplete",
          type: "(value: string) => void",
          description:
            "`onChange` fires on every change; `onComplete` once, on the transition into a full code — not on every keystroke afterwards, and not again until the code has been emptied and filled once more.",
        },
        {
          name: "length",
          type: "number",
          default: "4",
          description:
            "Cell count, clamped to 1–20 — floored, and falling back to 4 when the number is not a number — so a typo in `length` cannot render a wall. The playground opens at 6, the length a sign-in screen usually wants, so a printed `length={6}` is the playground&rsquo;s copy rather than the kit&rsquo;s default.",
        },
        {
          name: "variant",
          type: "InputVariant",
          default: '"flat"',
          description:
            "The shared input surface family for the cells — they are fields. `glass` really blurs; `gradient` puts one glow behind the whole group, not one per cell. The old `outlined` / `filled` resolve to `flat` / `ghost`.",
        },
        {
          name: "size",
          type: "ControlSize",
          default: '"md"',
          description:
            "The shared control scale drives the cell square and the gap between cells.",
        },
        {
          name: "corner",
          type: '"auto" | PillCorner',
          default: '"auto"',
          description:
            "Cell radius. `auto` keeps the size ladder&rsquo;s own rounding; the explicit tokens ride the pill corner scale — the card scale would turn a 28px square into a blob, the reason `Pill` gives for its own scale.",
        },
        {
          name: "tone",
          type: "TrueColor",
          default: '"blue"',
          description:
            "The shared field focus pair (border + inset ring, on every tone), the ghost tint and the gradient glow. Passing it is itself a decision: with `variant=\"glass\"` the fill tints from an explicit tone, while an omitted one keeps the white slab glass has always painted.",
        },
        {
          name: "fillTone",
          type: "TrueColor",
          default: '"none" — the variant\'s own fill',
          description:
            "The hue the field&rsquo;s *fill* wears when it should disagree with `tone` — focus border, ring, icons, the gradient glow and `ghost`&rsquo;s hover rim keep following `tone`, so a rose-filled field still focuses blue. The fill keeps the variant&rsquo;s own recipe rather than one fixed tone step; `underline` paints no box, so it is a no-op there, and `neutral` restores the variant&rsquo;s own resting fill.",
        },
        {
          name: "glowIntensity / gradientFrom / gradientTo",
          type: "GlowIntensity / string",
          default: '"subtle" / the tone’s 600 → 400 shades',
          description:
            "The focus halo of the `gradient` variant, identical to `Input`, `Textarea` and `SearchBar` — but centred on the group.",
        },
        {
          name: "mask",
          type: "boolean",
          default: "false",
          description: 'Cells become `type="password"`.',
        },
        {
          name: "integerOnly",
          type: "boolean",
          default: "false",
          description:
            "Filters to 0–9 and hints a numeric keyboard: `inputMode=\"numeric\"` plus `pattern=\"[0-9]*\"` on every cell, which is what brings the pad up on a phone.",
        },
        {
          name: "invalid / disabled / readOnly",
          type: "boolean",
          default: "false",
          description:
            "`invalid` swaps the tone focus pair for the error border and sets `aria-invalid` on every cell. `disabled` is the real input attribute on all of them, so the cells leave the tab order and refuse a keystroke, an arrow, a paste and a click alike; `readOnly` keeps them focusable and their text selectable while still refusing the character, the paste and the arrow keys.",
        },
        {
          name: "name",
          type: "string",
          description:
            "The form field name, set on the first cell alone — and since every cell is `maxLength={1}`, that single character is all a native submit ever posts. The key goes even when the code is empty, because a text field posts what it holds, and a nameless group posts nothing at all; the code as a whole leaves through `onChange` or `onComplete`, so the page holding the field keeps its own copy of it. The kit names no cell at all by default; the playground opens with `code` typed in, so a printed `name=\"code\"` is its copy rather than the kit&rsquo;s default.",
        },
        {
          name: "ariaLabel",
          type: "string",
          default: '"One-time password" (`kit.inputotp.label`)',
          description:
            "Names the group and, through `kit.inputotp.cell`, every cell inside it — “Authentication code, character 3 of 6”. The catalog sentence still wraps a caller-given name, so a translated page keeps its own wording for the position line.",
        },
        {
          name: "renderCell",
          type: "(cell: InputOtpCellContext) => ReactNode",
          description:
            "Replaces the default box. Spreading `cell.inputProps` keeps the value, events, aria labels and focus wiring.",
        },
        {
          name: "className / ref",
          type: "string / Ref<HTMLDivElement>",
          description: "Land on the group.",
        },
      ]}
    />
    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          One <C>role=&quot;group&quot;</C> named by <C>ariaLabel</C> — or by{" "}
          <C>kit.inputotp.label</C> when the caller has not named it — holding one{" "}
          <C>textbox</C> per cell, each named through <C>kit.inputotp.cell</C> so
          position is spoken rather than guessed:{" "}
          <em>&ldquo;One-time password, character 3 of 6&rdquo;</em>. Only the
          first cell carries <C>name</C>, and since every cell is{" "}
          <C>maxLength=&quot;1&quot;</C> that one character is all a native submit
          posts: the code as a whole lives in the caller&rsquo;s state, reached
          through <C>onChange</C> or <C>onComplete</C> rather than in the form
          data. <C>invalid</C> sets <C>aria-invalid</C> on
          every cell; <C>disabled</C> and <C>readOnly</C> are the real input
          attributes, not lookalikes, so a disabled group is announced off rather
          than merely dimmed.
        </p>
        <A11yCode
          code={`<div role="group" aria-label="One-time password"
      class="inline-flex items-center gap-2 …">      <!-- the group; the gap is the size's -->
  <input type="text" maxlength="1" value="4" name="code"
         autocomplete="one-time-code" inputmode="numeric"
         aria-label="One-time password, character 1 of 6"
         class="… h-11 w-11 text-center …" />
  <input type="text" maxlength="1" value="8" autocomplete="off"
         aria-label="One-time password, character 2 of 6" … />
  <!-- one input per cell. Only the first is named, which makes it the only
       character a form posts, and the only autofill target; inputmode appears
       only with integerOnly -->
</div>`}
          filename="Rendered cells"
        />
      </A11yTopic>
      <A11yTopic title="Keyboard support">
        <p>
          Every cell is a field of its own in the tab order — there is no roving
          tabindex here to lose track of — and each of the three keys the component
          reads calls <C>preventDefault</C> before it looks at where the caret is,
          so the browser never gets to move a selection or scroll the page instead.
          Focus also selects the cell&rsquo;s content, which is what lets a
          keystroke on a filled cell replace it rather than be dropped by{" "}
          <C>maxLength</C>. Two things are not keys and are worth naming
          separately: a paste is handled by the <C>paste</C> event, which fills
          from the focused cell onwards, filters characters by the same rule a
          keystroke uses and parks focus on the last cell it wrote; and the first
          cell&rsquo;s <C>autocomplete=&quot;one-time-code&quot;</C> is what lets
          the platform hand the whole code over in one go. Nothing is bound to{" "}
          <C>ArrowUp</C>, <C>ArrowDown</C>, <C>Home</C>, <C>End</C>, <C>Delete</C> or{" "}
          <C>Escape</C> — those reach the cell, and the cell is a text input.
        </p>
        <KeyboardSupportTable
          bindings={[
            {
              keys: ["Tab"],
              action:
                "Every cell that can be typed in, one at a time. A disabled cell is out of the order by the browser&rsquo;s own rule; a read-only one stays in it.",
            },
            {
              keys: ["a character key"],
              action:
                "Writes into the cell and moves focus to the next one; on a filled cell it replaces the character. Past the last filled cell it writes at the end instead, because the code is one contiguous string. With integerOnly, only 0–9 are let through.",
            },
            {
              keys: ["ArrowLeft"],
              action:
                "Focus the previous cell. At the first cell nothing moves — but the key is still swallowed, so the caret cannot slide out of the cell either.",
            },
            {
              keys: ["ArrowRight"],
              action:
                "Focus the next cell, and swallowed at the last one for the same reason.",
            },
            {
              keys: ["Backspace"],
              action:
                "On a filled cell, clear it and stay. On an empty one, clear the cell before it and move there. Always swallowed, so Backspace never takes the browser back a page.",
            },
          ]}
        />
      </A11yTopic>
      <A11yTopic title="Internationalization">
        <p>
          Two catalog keys carry the whole component, because it renders no
          visible text of its own: <C>kit.inputotp.label</C> for the group name and{" "}
          <C>kit.inputotp.cell</C> for each cell — an ICU message taking the group
          name, the index and the total, so German reads <C>Zeichen 3 von 6</C>{" "}
          and French <C>caractère 3 sur 6</C>. Both come through <C>useKitT</C>,
          so they follow the app&rsquo;s locale with no prop of their own, and a
          caller-given <C>ariaLabel</C> flows <em>into</em> the translated sentence
          rather than replacing it: the name is yours, the position wording is the
          locale&rsquo;s. What stays put: the characters themselves.{" "}
          <C>integerOnly</C> asks the platform for <C>inputMode=&quot;numeric&quot;</C>,
          which is the device&rsquo;s own keypad and already localised, and a code
          is read left to right whatever the page direction is — the group is an{" "}
          <C>inline-flex</C> carrying no <C>dir</C> of its own, so in a right-to-left
          document the cells are laid out right to left while the first character of
          the value is still the first character of the code.
        </p>
      </A11yTopic>
    </A11ySection>
  </div>
);

export default InputOtpPage;
