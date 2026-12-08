import React from "react";
import { Radio, RadioGroup } from "@cjlapao/ui-kit";
import type {
  RadioDirection,
  RadioSize,
  RadioValidationStatus,
  RadioVariant,
  TrueColor,
} from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type {
  PlaygroundCodeContext,
  PlaygroundPreviewProps,
  PlaygroundState,
} from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  hostStateLines,
  radioConfig,
  stageCaption,
  toneSpelling,
} from "./radioPlayground";
import {
  activeHue,
  DIRECTION_DEFAULT,
  FIRST_OPTION,
  hoverHue,
  SIZE_DEFAULT,
  STAGE_CLASS,
  TONE_DEFAULT,
  VALIDATION_DEFAULT,
  VARIANT_DEFAULT,
  changeReport,
  flag,
  hasDescription,
  hasMessage,
  isControlled,
  startsSelected,
  textValue,
  usesLegacyColor,
} from "./radioStage";

/**
 * The engine-driven playground for one `RadioGroup`. The tag the Code view
 * prints and the tag that paints come from the same config, so the only
 * difference between the two panes is that one of them is alive. A lone radio
 * has nothing to mean — selection is a group fact — so the stage always shows
 * a group, and the reader drives it.
 */

/**
 * A knob left at the component's own default is not passed at all: the
 * destructured default has to earn its keep in front of the reader.
 */
const atDefault = <T extends string | number>(
  state: PlaygroundState,
  id: string,
  documented: T,
): T | undefined => {
  const raw = state[id];
  if (typeof raw !== "string" && typeof raw !== "number") return undefined;
  return String(raw) === String(documented) ? undefined : (raw as unknown as T);
};

/** The same question for a boolean, whose kit default is `false`. */
const on = (state: PlaygroundState, id: string): true | undefined =>
  flag(state, id) ? true : undefined;

const Stage: React.FC<PlaygroundPreviewProps> = ({ state, data, set }) => {
  const legacy = usesLegacyColor(state);
  const tone = textValue(state, "tone") || TONE_DEFAULT;
  const painted = tone === TONE_DEFAULT ? undefined : (tone as TrueColor);
  // Empty swatch = prop absent = the state follows the accent; passing `""`
  // would be a hue the component never accepts.
  const activeColor = activeHue(state) || undefined;
  const hoverColor = hoverHue(state) || undefined;
  const controlled = isControlled(state);
  const reported = changeReport(state);

  // The preview maps the same resolved fixture the snippet prints.
  const options = Array.isArray(data.options)
    ? (data.options as string[])
    : [FIRST_OPTION];

  // `defaultValue` and the controlled seed are decided at mount
  // (RadioGroup.tsx:154-158), so changing one has to remount the group —
  // otherwise the DOM node keeps the state it was created with and the knob
  // looks broken.
  const mount = `${controlled ? "controlled" : "free"}:${
    startsSelected(state) ? "seeded" : "empty"
  }`;

  const group = (
    <RadioGroup
      key={mount}
      label={textValue(state, "label") || undefined}
      description={
        hasDescription(state) ? textValue(state, "description") : undefined
      }
      aria-label={textValue(state, "ariaLabel") || undefined}
      variant={atDefault<RadioVariant>(state, "variant", VARIANT_DEFAULT)}
      size={atDefault<RadioSize>(state, "size", SIZE_DEFAULT)}
      direction={atDefault<RadioDirection>(state, "direction", DIRECTION_DEFAULT)}
      fullWidth={on(state, "fullWidth")}
      tone={legacy ? undefined : painted}
      color={legacy ? painted : undefined}
      activeColor={activeColor as TrueColor | undefined}
      hoverColor={hoverColor as TrueColor | undefined}
      validationStatus={atDefault<RadioValidationStatus>(
        state,
        "validationStatus",
        VALIDATION_DEFAULT,
      )}
      validationMessage={
        hasMessage(state) ? textValue(state, "validationMessage") : undefined
      }
      required={on(state, "required")}
      disabled={on(state, "disabled")}
      defaultValue={
        !controlled && startsSelected(state) ? FIRST_OPTION : undefined
      }
      value={controlled ? reported || FIRST_OPTION : undefined}
      onValueChange={(next) => set("report", next)}
    >
      {options.map((option) => (
        <Radio key={option} label={option} value={option} />
      ))}
    </RadioGroup>
  );

  return (
    <div className={STAGE_CLASS}>
      {group}
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        {stageCaption(state)}
      </p>
      {controlled ? (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          <C>plan</C> is {JSON.stringify(reported || FIRST_OPTION)} — the group
          carries <C>value</C>, so the selection only moves when your own state
          does (:154-158).
        </p>
      ) : null}
    </div>
  );
};

export const radioCode = ({ state, h }: PlaygroundCodeContext): string => {
  const children = [
    "{OPTIONS.map((option) => (",
    "  <Radio key={option} label={option} value={option} />",
    "))}",
  ].join("\n");
  const root = h.element("RadioGroup", [...h.props()], 1, children);
  const hostState = hostStateLines(state);
  const demo = [
    "export default function Demo() {",
    ...hostState.map((line) => `  ${line}`),
    "  return (",
    h.indent(root, 2),
    "  );",
    "}",
  ];
  const snippet = h.snippet({
    imports: ["Radio", "RadioGroup"],
    decls: [h.decl("options")],
    body: demo.join("\n"),
  });
  return hostState.length > 0
    ? `import { useState } from "react";\n${snippet}`
    : snippet;
};

/** What the stage is actually showing, in the reader's own language. */
const RadioHint: React.FC<{ state: PlaygroundState }> = ({ state }) => (
  <>
    <p>
      <strong>The circle you see is a picture; the input underneath is the real
      control.</strong> Each option lays an invisible{" "}
      <C>type=&quot;radio&quot;</C> over its circle with <C>opacity-0</C>{" "}
      (Radio.tsx:295-320) and keeps its pointer events on purpose —{" "}
      <C>peer-hover</C> is the input&rsquo;s <C>:hover</C> seen from a sibling,
      so muting the overlay would silently deaden the tone hover rim
      (Radio.tsx:303-308). The circle and the dot beside it are
      aria-hidden drawings (Radio.tsx:324-366).
    </p>
    <p>
      <strong>The group supplies the three things a lone radio cannot own:
      a shared name, one selected value, and the arrow keys.</strong>{" "}
      Every option gets the same <C>name</C> (Radio.tsx:267,:284), which is
      what the browser&rsquo;s native roving runs on — there is no{" "}
      <C>onKeyDown</C> in either file. <C>RadioGroup</C> compares each option
      against the current value (Radio.tsx:262-264) and calls{" "}
      <C>onValueChange</C> with the new one (RadioGroup.tsx:164-170).
    </p>
    <p>
      <strong>The accent is {toneSpelling(state)}=
      {`"${textValue(state, "tone") || TONE_DEFAULT}"`}</strong>, and its dot
      sits on the <C>700</C> step in light mode and <C>400</C> in dark, not the{" "}
      <C>500</C> one (Theme.ts <C>getRadioControlTokens</C>): a mid-tone disc
      on a white circle measures under the 3:1 bar for a graphic that carries
      meaning. <C>glass</C> is the exception — the frost edge stays and the dot
      alone carries the tone, opaque at <C>500</C>/<C>400</C> so it survives
      being seen <em>through</em> the blur (Radio.tsx:244-251). On
      <C>glass</C> and <C>ghost</C> the accent also washes the resting fill —
      the swatch you pick is the circle you see before anything is selected —
      while the state knobs let the checked and hover hues leave it:
      <C>activeColor</C> pins ring, dot and focus ring, <C>hoverColor</C> the
      guarded rim, both defaulting to the accent.
    </p>
    <p>
      <strong>A stray <C>checked</C> or <C>name</C> on an option is ignored on
      purpose.</strong> One option carrying its own <C>name</C> splits the
      native group and the arrow keys stop dead at it, so the group&rsquo;s
      name always wins (Radio.tsx:265-267); the same for{" "}
      <C>checked</C>, which would fork the option from the group&rsquo;s single
      truth (Radio.tsx:259-264).
    </p>
  </>
);

export const RadioPlayground: React.FC = () => {
  const playground = usePlayground(radioConfig);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={radioCode}
      filename="RadioDemo.tsx"
      hint={<RadioHint state={playground.state} />}
    />
  );
};

export default RadioPlayground;
