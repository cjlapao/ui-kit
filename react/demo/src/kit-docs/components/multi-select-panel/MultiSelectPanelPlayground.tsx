import { useEffect, useRef, useState } from "react";
import { MultiSelectPanel, Panel } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  FIELD_CLASS,
  OPTIONS,
  ROLE_REPORT,
  STAGE_CLASS,
  SUBMIT_REPORT,
  TABSTOP_REPORT,
  activeToneOf,
  allowDeselectOf,
  checkboxToneOf,
  checkboxVariantOf,
  columnsOf,
  descriptionOf,
  disabledOf,
  gapOf,
  glassOpacityOf,
  hostOf,
  hoverColorOf,
  isGlassHost,
  labelAlignOf,
  labelOf,
  labelToneOf,
  labelVariantOf,
  modeOf,
  nameOf,
  paddingOf,
  pulseOf,
  pulseToneOf,
  raisedSurfaceOf,
  roleSentence,
  rungOf,
  seedOf,
  sizeOf,
  specularOf,
  submitString,
  tabStopSentence,
  toneOf,
  vibrancyOf,
  variantOf,
  cornerOf,
} from "./multiSelectPanelFixture";
import {
  multiSelectPanelCode,
  multiSelectPanelConfig,
} from "./multiSelectPanelPlayground";
import { multiSelectPanelCaption } from "./multiSelectPanelStage";

/**
 * The stage owns the array, exactly as a page would: a card is clicked, the whole
 * next selection comes back through `onChange`, and the hidden checkbox inside
 * each card carries the value to a form submit. The controls above decide what
 * the group is — its mode, its words, the surface every card wears — they do not
 * hold the selection.
 *
 * The group is mounted controlled, so `value` always wins: the reader can only
 * change it the way the component lets anyone change it, by picking a card. The
 * grid is wrapped in a real `<form>` rather than a `div`, because the claim the
 * caption makes about a submit is only worth making about a real form.
 */
const Stage = ({ state }: PlaygroundPreviewProps) => {
  const seed = seedOf(state);
  const key = seed.join(",");
  const [selected, setSelected] = useState<string[]>(seed);
  const held = useRef(key);

  useEffect(() => {
    if (held.current === key) return;
    held.current = key;
    setSelected(seed);
  }, [key, seed, state]);

  const group = (
    <MultiSelectPanel
      key={`group-${modeOf(state)}`}
      name={nameOf(state)}
      options={OPTIONS}
      value={selected}
      onChange={setSelected}
      label={labelOf(state) || undefined}
      description={descriptionOf(state) || undefined}
      disabled={disabledOf(state)}
      columns={columnsOf(state)}
      format={rungOf(state)}
      gap={gapOf(state)}
      size={sizeOf(state)}
      selectionMode={modeOf(state)}
      allowDeselect={allowDeselectOf(state)}
      variant={variantOf(state)}
      tone={toneOf(state)}
      corner={cornerOf(state)}
      padding={paddingOf(state)}
      raisedSurface={raisedSurfaceOf(state)}
      pulse={pulseOf(state)}
      checkboxVariant={checkboxVariantOf(state)}
      checkboxTone={checkboxToneOf(state)}
      activeTone={activeToneOf(state)}
      pulseTone={pulseToneOf(state)}
      hoverColor={hoverColorOf(state)}
      labelAlign={labelAlignOf(state)}
      labelVariant={labelVariantOf(state)}
      labelTone={labelToneOf(state)}
      glassOpacity={glassOpacityOf(state)}
      vibrancy={vibrancyOf(state)}
      specularMode={specularOf(state)}
      className={FIELD_CLASS}
    />
  );

  return (
    <div data-stage={STAGE_CLASS} className="w-full space-y-4">
      {hostOf(state) === "none" ? (
        <form data-stage-form className="w-full py-2">
          {group}
        </form>
      ) : (
        <Panel
          // The grid is the furniture in this card, so the card carries no
          // corner of its own, and its glass trio rides the reader's picks.
          corner="none"
          variant="liquid-glass"
          tone={isGlassHost(state) ? toneOf(state) : "neutral"}
          specularMode={specularOf(state) ?? "classic"}
          vibrancy={vibrancyOf(state) ?? "medium"}
          glassOpacity={glassOpacityOf(state) ?? "frosted"}
          padding="md"
          scrollable={false}
        >
          <form data-stage-form className="w-full py-2">
            {group}
          </form>
        </Panel>
      )}

      <p className="text-sm text-neutral-600 dark:text-neutral-300">
        <span data-report={SUBMIT_REPORT} className="font-medium">
          a submit would carry {submitString(state, selected)}
        </span>
        {" · "}
        <span data-report={ROLE_REPORT}>{roleSentence(state)}</span>
        {" · "}
        <span data-report={TABSTOP_REPORT}>{tabStopSentence(state)}</span>
      </p>

      <pre className="overflow-x-auto rounded-lg border border-black/10 p-3 font-mono text-xs dark:border-white/10">
        {selected.length > 0 ? JSON.stringify(selected) : "[]"}
      </pre>

      <p
        data-stage-caption
        className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {multiSelectPanelCaption(state, selected)}
      </p>
    </div>
  );
};

export function MultiSelectPanelPlayground() {
  const playground = usePlayground(multiSelectPanelConfig);
  return (
    <Playground
      playground={playground}
      code={multiSelectPanelCode}
      preview={Stage}
      filename="ChooseModality.tsx"
      hint={
        <p>
          Each card is the kit&rsquo;s <C>Panel</C> and each box is the
          kit&rsquo;s <C>Checkbox</C> — the card is the control, the input is a
          form field wearing <C>display: none</C>. Click a card: the array below
          is the one <C>onChange</C> handed back, and the line of roles and tab
          stops is what the kit actually put in the DOM.
          {" "}Take <C>format</C> down to <C>mobile</C> and leave{" "}
          <C>columns</C> on <C>Let the rung answer</C>: the grid drops to one
          card per row and every card stands on the thumb’s 44px floor,{" "}
          <C>tablet</C> in between keeping the columns and taking the pointer’s
          40px. A rung is a default, not an override — pin <C>columns</C> to a
          number and the phone keeps it, awkward as that will be.
        </p>
      }
    />
  );
}

export default MultiSelectPanelPlayground;
