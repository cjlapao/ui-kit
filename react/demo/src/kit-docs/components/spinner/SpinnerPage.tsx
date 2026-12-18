import React from "react";
import { PageHeader } from "../../shared/PageHeader";
import { ExampleCard } from "../../shared/ExampleCard";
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
import { SpinnerPlayground } from "./SpinnerPlayground";
import SizeLadder from "./examples/SizeLadder";
import sizeLadderCode from "./examples/SizeLadder.tsx?raw";
import VariantsAndThicknesses from "./examples/VariantsAndThicknesses";
import variantsAndThicknessesCode from "./examples/VariantsAndThicknesses.tsx?raw";
import EveryTone from "./examples/EveryTone";
import everyToneCode from "./examples/EveryTone.tsx?raw";
import OnGlass from "./examples/OnGlass";
import onGlassCode from "./examples/OnGlass.tsx?raw";

/**
 * The documented API, row for row what `SpinnerProps` declares. The interface has
 * five members and nothing else is printed as a prop; everything else the component
 * accepts is the span's own attribute set, which the prose below says where it lands.
 */
export const SPINNER_PROPS: PropDoc[] = [
  {
    name: "size",
    type: "SpinnerSize",
    default: '"md"',
    description:
      "One of the five shared control sizes: xs, sm, md, lg, xl — SpinnerSize is ControlSize, the scale Button speaks too. The diameter and the three border weights come from the size table (Spinner.tsx:37-77). The '?? sizeTokens.md' fallback at :106 is dead code: the table carries all five keys.",
  },
  {
    name: "color",
    type: "SpinnerColor",
    default: '"blue"',
    description:
      "Any of the 21 true colours. The palette is a four-sided tuple generated per colour (common/theme/Theme.ts:2826-2831) — top, right, bottom, left, each a shade lighter than the one before. An unlisted colour string lands on blue (Theme.ts:3458).",
  },
  {
    name: "variant",
    type: "SpinnerVariant",
    default: '"solid"',
    description:
      "solid paints one edge — the colour tuple's first entry, the top — and lets 'animate-spin' carry the rest; segments paints all four edges in their four shades and names the keyframes itself, 'animate-[spin_1s_linear_infinite]' (Spinner.tsx:123-125). The period is one second either way: there is no speed prop.",
  },
  {
    name: "thickness",
    type: "SpinnerThickness",
    default: '"normal"',
    description:
      "Which border-width class the size's row hands out (Spinner.tsx:43-75). The weights are per size, not global, so a thick xs ring has a heavier border than a thin md one. The '?? sizeStyles.border.thin' fallback at :108 is dead: every row carries all three names. One card above is worth reading against this row: the Size ladder calls its smallest rung a hairline, but it paints every rung at the default normal weight — the 1 px edge is thin at xs, which that ladder never shows.",
  },
  {
    name: "label",
    type: "string",
    description:
      "Visible text beside the ring, in a span of its own. With it, that visible text is the announcement and no screen-reader-only copy is rendered; without it the component writes an sr-only span of the kit's loading phrase (Spinner.tsx:135-137). The component's own default is no label at all, not the empty string. Your string is never translated.",
  },
];

/**
 * The component declares no key handler, no `tabIndex`, no `focus()` call and no
 * interactive element — both of its nodes are spans. So there is exactly one row,
 * and it describes the browser moving past the spinner rather than a binding the
 * kit implements.
 */
export const KEYBOARD_BINDINGS: KeyboardBinding[] = [
  {
    keys: ["Tab"],
    action:
      "Moves past the spinner. Nothing in it can take focus: the component declares no tabIndex, no key or focus handler and no focus() call, and the ring and the label are both plain spans. The announcement is not an interaction — a status region is read when its content appears, not when something focuses it.",
  },
];

/** The markup the component returns, copied from its source rather than retold. */
const REGION_SOURCE = `<span className="inline-flex items-center gap-2" role="status">
  <span ref={ref} className={spinnerClass} {...rest} />
  {label ? <SpinnerLabel text={label} /> : (
    <span className="sr-only">{t("kit.spinner.loading")}</span>
  )}
</span>`;

export const SpinnerPage: React.FC = () => (
  <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader
      name="Spinner"
      description="An indeterminate ring. Size comes from the shared control scale so it lines up with the Button beside it; the label is announced once and takes its copy colour from the surface it sits on."
    />
    <SpinnerPlayground />
    <section className="flex flex-col gap-5">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Examples
      </h2>
      <ExampleCard
        title="Size ladder"
        description="The shared control scale — the ring runs from a 16 px hairline to a 40 px one."
        code={sizeLadderCode}
        filename="SizeLadder.tsx"
      >
        <SizeLadder />
      </ExampleCard>
      <ExampleCard
        title="Variants and thicknesses"
        description="Solid versus segments, each at the three border weights."
        code={variantsAndThicknessesCode}
        filename="VariantsAndThicknesses.tsx"
      >
        <VariantsAndThicknesses />
      </ExampleCard>
      <ExampleCard
        title="Every tone"
        description="All 21 true colours on the same sm ring."
        code={everyToneCode}
        filename="EveryTone.tsx"
      >
        <EveryTone />
      </ExampleCard>
      <ExampleCard
        title="On glass"
        description="The label takes its colour from the surface it sits on; the second ring has no label, so it announces “Loading”."
        code={onGlassCode}
        filename="OnGlass.tsx"
      >
        <OnGlass />
      </ExampleCard>
    </section>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        How the ring is painted
      </h2>
      <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-300">
        One span, drawn as a circle: <C>rounded-full border-solid border-transparent</C>{" "}
        plus a diameter and a border width out of the size table at{" "}
        <C>Spinner.tsx:37-77</C>. The base makes every side transparent, and then the
        variant decides how many of them get a colour. <strong>Solid</strong> hands the
        ring only <C>colorStyles[0]</C> — the top edge — alongside <C>animate-spin</C>,
        so the four-fifths of the circle you cannot see is the transparent border doing
        its job. <strong>Segments</strong> hands it all four entries of the colour tuple
        and its own <C>animate-[spin_1s_linear_infinite]</C> at <C>Spinner.tsx:123-125</C>,
        which is why it reads as four shaded wedges rather than a comet.
      </p>
      <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-300">
        The colour tuple is not stored per component but generated for all 21 true
        colours when the theme is built — <C>Theme.ts:2826-2831</C> writes the four
        entries, top at the 500 shade down to left at the 100, each with a dark-mode
        twin. <C>getSpinnerColorTokens</C> reads them back at <C>Theme.ts:3455-3458</C>.
        Because the loop covers <C>TRUE_COLORS</C> in full, the{" "}
        <C>?? currentTheme.spinner.blue</C> on that last line can only be reached by a
        colour name outside the type.
      </p>
      <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-300">
        Two other fallbacks are equally unreachable, and worth knowing so nobody wastes
        a debug session on them: <C>sizeTokens[size] ?? sizeTokens.md</C> at{" "}
        <C>Spinner.tsx:106</C> and{" "}
        <C>sizeStyles.border[thickness] ?? sizeStyles.border.thin</C> at{" "}
        <C>:107-108</C>. The size table has all five <C>CONTROL_SIZES</C> keys and every
        row has all three <C>SPINNER_THICKNESSES</C>, so through the typed API neither
        fallback can fire. The weights themselves, though, are per size rather than
        global: thick at xs is <C>border-[4px]</C> while thin at md is <C>border-3</C>,
        so the smaller ring can end up with the heavier border. The plate's{" "}
        <strong>ring box</strong> row prints the classes the ring actually carries.
      </p>
      <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-300">
        There is no duration, rate or speed prop, and the two variants turn at the same
        rate regardless: <C>animate-spin</C> resolves to the theme variable{" "}
        <C>--animate-spin: spin 1s linear infinite</C> and the segments variant hard-codes
        exactly that. Indeterminate is the whole story — a spinner that should stop at a
        known percentage is a different component.
      </p>
    </section>

    <section className="flex flex-col gap-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
        Where your attributes land
      </h2>
      <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-300">
        <C>{"SpinnerProps extends React.HTMLAttributes<HTMLSpanElement>"}</C> — the
        span's own attribute set — and the unclaimed rest is spread onto the ring at{" "}
        <C>Spinner.tsx:130</C>, not onto the wrapper. Two
        consequences a reader can walk into: <C>className</C> is appended to the ring's
        classes at <C>:111-116</C>, so{" "}
        <C>className=&quot;h-10 w-10&quot;</C> fights the size table instead of sizing the
        group; and <C>role</C>, <C>aria-label</C> or <C>aria-hidden</C> land on the
        decoration, while the region's <C>role=&quot;status&quot;</C> at <C>:129</C> is a
        literal the props cannot replace. Naming the spinner is what the{" "}
        <C>label</C> prop is for.
      </p>
      <A11yCode filename="Spinner.tsx" code={REGION_SOURCE} />
    </section>

    <A11ySection>
      <A11yTopic title="Screen reader">
        <p>
          The component returns one wrapper carrying <C>role=&quot;status&quot;</C> at{" "}
          <C>Spinner.tsx:129</C> with two children: the ring, and whichever of the two
          text branches applies. The ring itself carries no text and no role — it is
          decoration, and everything a reader hears comes from the second child.
        </p>
        <p>
          With a <C>label</C>, that second child is the visible text, and the comment at{" "}
          <C>:131-134</C> records why there is no silent twin: an sr-only copy beside
          the visible one used to make listeners hear the same words twice. With no
          label, the visible span is replaced by <C>sr-only</C> copy of the kit's loading
          phrase at <C>:136</C>. Either way the region says exactly one thing, and the
          plate's <strong>announced as</strong> row prints which of the two it is.
        </p>
        <p>
          What the component does not do is hand the region's name to its caller. A
          caller-supplied <C>aria-label</C> rides the rest spread onto the ring, which
          has no role for it to name, so the words a reader hears stay the same. Pass a{" "}
          <C>label</C> instead: it is announced in place of the loading phrase, and it
          also appears on screen.
        </p>
        <p>
          The label's copy colour is the other half of its job. <C>SpinnerLabel</C> is a
          child component at <C>:83-90</C> precisely so it can read{" "}
          <C>useSurfaceText()</C> — a component cannot consume a provider it renders
          itself — and <C>Panel</C> publishes that provider at{" "}
          <C>Panel.tsx:1272</C>. On a solid surface the label takes{" "}
          <C>text-neutral-700 dark:text-neutral-300</C>; on glass,{" "}
          <C>text-neutral-800 dark:text-neutral-100</C>, which is the darker pair a
          translucent background needs. The plate's <strong>label colour</strong> row
          prints the classes sitting on that span, colour pair included.
        </p>
      </A11yTopic>

      <A11yTopic title="Keyboard Support">
        <p>
          The spinner is not a control. It renders two spans, declares no{" "}
          <C>tabIndex</C>, no <C>onKeyDown</C>, no <C>onClick</C> and never calls{" "}
          <C>focus()</C>, so the only keyboard behaviour worth tabulating is the
          browser's own: focus moves past it.
        </p>
        <KeyboardSupportTable bindings={KEYBOARD_BINDINGS} />
        <p>
          That is the whole interaction model, and it is deliberate: progress you cannot
          act on should not steal a tab stop from the thing you can. If a spinner sits
          beside a disabled button, the button remains the reader's way in.
        </p>
      </A11yTopic>

      <A11yTopic title="Internationalization">
        <p>
          One phrase, one key. The component calls <C>useKitT()</C> at{" "}
          <C>Spinner.tsx:105</C> and asks for <C>kit.spinner.loading</C> at{" "}
          <C>:136</C>, and that is the only sentence it authors. It exists in all five
          built-in catalogues: <em>Loading</em> in English, <em>Wird geladen</em> in
          German, <em>Chargement</em> in French, <em>Cargando</em> in Spanish,{" "}
          <em>Carregando</em> in Portuguese.
        </p>
        <p>
          It is asked for only in the branch where no <C>label</C> was passed. Your label
          goes through the catalogue never: it is rendered, and announced, exactly as
          you wrote it. That is also the fine print on the <em>On glass</em> card above —
          its second ring announces the English value of that key, and a reader on the
          French catalogue hears <em>Chargement</em> instead.
        </p>
        <p>
          Nothing else in the component is text, so nothing else needs a key: it renders
          no numbers, no units and no dates, and the ring's size and colour are class
          names rather than strings. A page that needs a localised status line passes a{" "}
          <C>label</C> it has already translated.
        </p>
      </A11yTopic>
    </A11ySection>

    <section className="flex flex-col gap-2">
      {/* `PropsTable` brings its own heading, which names the interface. */}
      <PropsTable title="SpinnerProps" props={SPINNER_PROPS} />
    </section>
  </div>
);

export default SpinnerPage;
