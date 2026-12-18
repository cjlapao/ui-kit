import { useEffect, useRef, useState } from "react";
import { MultiSelectPills, Panel } from "@cjlapao/ui-kit";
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
  allowDeselectOf,
  checkmarkOf,
  cornerOf,
  descriptionOf,
  disabledOf,
  gapOf,
  glassOpacityOf,
  hostOf,
  isGlassHost,
  legendOf,
  modeOf,
  nameOf,
  roleSentence,
  rungOf,
  seedOf,
  sizeOf,
  specularOf,
  submitString,
  tabStopSentence,
  toneOf,
  unselectedVariantOf,
  variantOf,
  vibrancyOf,
} from "./multiSelectPillsFixture";
import {
  multiSelectPillsCode,
  multiSelectPillsConfig,
} from "./multiSelectPillsPlayground";
import { multiSelectPillsCaption } from "./multiSelectPillsStage";

/**
 * The stage owns the array, exactly as a page would: a pill is clicked, the
 * whole next selection comes back through `onChange`, and the hidden inputs the
 * kit draws alongside the pills carry that array to a form submit. The controls
 * above decide what the group is — its mode, its words, the surface each state
 * wears — they do not hold the selection.
 *
 * The group is mounted controlled, so `value` always wins: the reader can only
 * change it the way the component lets anyone change it, by picking a pill.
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
    <MultiSelectPills
      key={`group-${modeOf(state)}-${String(checkmarkOf(state))}`}
      name={nameOf(state)}
      options={OPTIONS}
      value={selected}
      onChange={setSelected}
      legend={legendOf(state) || undefined}
      description={descriptionOf(state) || undefined}
      disabled={disabledOf(state)}
      gap={gapOf(state)}
      selectionMode={modeOf(state)}
      allowDeselect={allowDeselectOf(state)}
      checkmark={checkmarkOf(state)}
      variant={variantOf(state)}
      unselectedVariant={unselectedVariantOf(state)}
      tone={toneOf(state)}
      size={sizeOf(state)}
      format={rungOf(state)}
      corner={cornerOf(state)}
      glassOpacity={glassOpacityOf(state)}
      vibrancy={vibrancyOf(state)}
      specularMode={specularOf(state)}
      className={FIELD_CLASS}
    />
  );

  return (
    <div data-stage={STAGE_CLASS} className="w-full space-y-4">
      {hostOf(state) === "none" ? (
        <div className="w-full py-2">{group}</div>
      ) : (
        <Panel
          // The group is the furniture in this card, so the card carries no
          // corner of its own, and its glass trio rides the reader's picks.
          corner="none"
          variant={isGlassHost(state) ? "liquid-glass" : "outlined"}
          tone={isGlassHost(state) ? toneOf(state) : "neutral"}
          specularMode={isGlassHost(state) ? (specularOf(state) ?? "classic") : "none"}
          vibrancy={vibrancyOf(state) ?? "medium"}
          glassOpacity={glassOpacityOf(state) ?? "frosted"}
          padding="md"
          scrollable={false}
        >
          <div className="w-full py-2">{group}</div>
        </Panel>
      )}

      <p className="text-sm text-neutral-600 dark:text-neutral-300">
        <span data-report={SUBMIT_REPORT} className="font-medium">
          a submit would carry {submitString(state, selected)}
        </span>
        {" · "}
        <span data-report={ROLE_REPORT}>{roleSentence(state)}</span>
        {" · "}
        <span data-report={TABSTOP_REPORT}>
          {tabStopSentence(state, selected)}
        </span>
      </p>

      <pre className="overflow-x-auto rounded-lg border border-black/10 p-3 font-mono text-xs dark:border-white/10">
        {selected.length > 0 ? JSON.stringify(selected) : "[]"}
      </pre>

      <p
        data-stage-caption
        className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {multiSelectPillsCaption(state, selected)}
      </p>
    </div>
  );
};

export function MultiSelectPillsPlayground() {
  const playground = usePlayground(multiSelectPillsConfig);
  return (
    <Playground
      playground={playground}
      code={multiSelectPillsCode}
      preview={Stage}
      filename="CollectFrom.tsx"
      hint={
        <p>
          The pills are the kit&rsquo;s <C>Pill</C>, and the value travels on the
          hidden inputs beside them — a stack of checkboxes named <C>name[]</C>{" "}
          in multiple mode, a plain radio field in single. Click a pill: the array
          below is the one <C>onChange</C> handed back, and the line of roles and
          tab stops is what the kit actually put in the DOM.
          {" "}Take <C>format</C> down to <C>mobile</C> and every pill stands on
          the thumb&rsquo;s 44px floor — the whole pill is the button, so the
          floor is the tap target, while <C>size</C> keeps drawing the box inside
          it. <C>tablet</C> in between takes the pointer&rsquo;s 40px. Nothing is
          dropped at either rung and nothing is capped with <C>+N</C>: a row that
          wraps is cheaper for a finger than a choice it cannot see.
        </p>
      }
    />
  );
}

export default MultiSelectPillsPlayground;
