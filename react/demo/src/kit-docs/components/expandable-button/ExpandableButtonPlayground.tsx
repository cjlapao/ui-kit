import React, { useState } from "react";
import { ExpandableButton } from "@cjlapao/ui-kit";
import type { ExpandableButtonProps } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import {
  COLLAPSE_DELAY_DEFAULT,
  COLOR_DEFAULT,
  EXPAND_ON_DEFAULT,
  GLASS_OPACITY_DEFAULT,
  ICON_DEFAULT,
  ICON_MOTION_DEFAULT,
  LABEL_DEFAULT,
  LABEL_PLACEMENT_DEFAULT,
  NONE,
  ROUNDED_DEFAULT,
  SIZE_DEFAULT,
  SPECULAR_DEFAULT,
  SPINNER_VARIANT_DEFAULT,
  SPRING_DEFAULT,
  STAGE_CLASS,
  TYPE_DEFAULT,
  VARIANT_DEFAULT,
  VIBRANCY_DEFAULT,
  isClickMode,
  isControlled,
  stageCaption,
  usesElementIcon,
} from "./expandableButtonStage";
import {
  expandableButtonCode,
  expandableButtonConfig,
  nameNote,
} from "./expandableButtonPlayground";

type Props = ExpandableButtonProps;

/** The values are strings in state; the component wants `undefined`, not a sentinel. */
const optional = (value: unknown): string | undefined => {
  const raw = typeof value === "string" ? value.trim() : "";
  return raw === "" || raw === NONE ? undefined : raw;
};

const text = (value: unknown): string | undefined => {
  const raw = typeof value === "string" ? value.trim() : "";
  return raw === "" ? undefined : raw;
};

const pick = (value: unknown, fallback: string): string =>
  typeof value === "string" && value !== "" ? value : fallback;

/** `expanded` is a tri-state; only the two boolean answers reach the component. */
const triState = (value: unknown): boolean | undefined =>
  value === "true" ? true : value === "false" ? false : undefined;

/**
 * The duration knobs are a `choice` carrying `valueType: "number"`, which the
 * engine holds as a string and prints bare — so the stage coerces too, and
 * `undefined` (the "(none)" entry) means "the preset's own duration".
 */
const ms = (value: unknown): number | undefined => {
  if (typeof value === "number") return Number.isFinite(value) ? value : undefined;
  if (typeof value !== "string") return undefined;
  const raw = value.trim();
  if (raw === "" || raw === NONE) return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
};

/**
 * The live control. Everything it renders comes from the same state the Code view
 * prints, so what the reader sees and what they copy cannot disagree. Three things
 * are wiring for the stage rather than documented behaviour: the two counters, the
 * `key` that remounts the control when the mount-only `defaultExpanded` moves, and
 * the rail that gives the label somewhere to wrap.
 */
const Stage: React.FC<PlaygroundPreviewProps> = ({ state, data }) => {
  const [clicks, setClicks] = useState(0);
  const [reported, setReported] = useState<string | null>(null);

  const button = (
    <Control
      state={state}
      data={data}
      onReport={setReported}
      onClick={() => setClicks((n) => n + 1)}
    />
  );

  return (
    <div className={STAGE_CLASS}>
      <div
        className={
          state.backdrop === true
            ? "flex w-full items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 via-fuchsia-500 to-amber-300 p-10"
            : "flex w-full items-center justify-center rounded-xl border border-dashed border-neutral-200 p-10 dark:border-neutral-700"
        }
      >
        {state.rail === true ? (
          <div
            className="flex w-28 flex-col items-start gap-2 rounded-2xl border border-dashed border-neutral-300 bg-white/70 p-3 dark:border-neutral-600 dark:bg-neutral-900/70"
            data-stage-rail
          >
            <span className="text-[10px] uppercase tracking-wide opacity-50">
              Rail
            </span>
            {button}
          </div>
        ) : (
          button
        )}
      </div>

      <p className="text-xs opacity-70" data-stage-caption>
        {stageCaption(state)}
      </p>
      <p className="text-xs opacity-60" data-report="expand">
        {reported === null
          ? "onExpandedChange has not fired. Hover and focus open a label without changing a state the control owns, so they report once the pointer and focus have both let go."
          : `onExpandedChange reported ${reported}`}
      </p>
      <p className="text-xs opacity-60" data-report="click">
        {clicks === 0
          ? "Not pressed yet — onClick is a native button attribute, so it passes straight through."
          : isClickMode(state) && !isControlled(state)
            ? `onClick fired ${clicks}× — here the click is also the toggle, so each press flips the label and reports itself.`
            : `onClick fired ${clicks}× — the press lands, the label stays wherever its trigger put it.`}
      </p>
    </div>
  );
};

/** The control itself. Split out so the rail habitat stays legible. */
const Control: React.FC<{
  state: PlaygroundPreviewProps["state"];
  data: PlaygroundPreviewProps["data"];
  onReport: (value: string) => void;
  onClick: () => void;
}> = ({ state, data, onReport, onClick }) => (
  <ExpandableButton
    // `defaultExpanded` is read once at mount, so the only honest way to move it is
    // a fresh mount — which is what the printed snippet does when it is copied.
    key={`${pick(state.expandOn, EXPAND_ON_DEFAULT)}:${state.defaultExpanded === true}`}
    // The same object the Code view prints as `ICON_ELEMENT` — one source, so the
    // glyph on screen and the glyph in the snippet cannot disagree.
    icon={
      usesElementIcon(state)
        ? (data.element as React.ReactElement)
        : pick(state.icon, ICON_DEFAULT)
    }
    label={text(state.label) ?? LABEL_DEFAULT}
    labelPlacement={pick(
      state.labelPlacement,
      LABEL_PLACEMENT_DEFAULT,
    ) as Props["labelPlacement"]}
    iconColor={optional(state.iconColor)}
    variant={pick(state.variant, VARIANT_DEFAULT) as Props["variant"]}
    color={pick(state.color, COLOR_DEFAULT) as Props["color"]}
    size={pick(state.size, SIZE_DEFAULT) as Props["size"]}
    rounded={pick(state.rounded, ROUNDED_DEFAULT) as Props["rounded"]}
    customSizeClass={optional(state.customSizeClass)}
    type={pick(state.type, TYPE_DEFAULT) as Props["type"]}
    accent={state.accent === true}
    accentColor={optional(state.accentColor) as Props["accentColor"]}
    loading={state.loading === true}
    spinnerVariant={pick(
      state.spinnerVariant,
      SPINNER_VARIANT_DEFAULT,
    ) as Props["spinnerVariant"]}
    spinnerColor={optional(state.spinnerColor) as Props["spinnerColor"]}
    disabled={state.disabled === true}
    srLabel={text(state.srLabel)}
    aria-label={text(state.ariaLabel)}
    title={text(state.title)}
    tooltip={text(state.tooltip)}
    tooltipPosition={pick(state.tooltipPosition, "top") as Props["tooltipPosition"]}
    expandOn={pick(state.expandOn, EXPAND_ON_DEFAULT) as Props["expandOn"]}
    reserved={state.reserved === true}
    collapseDelay={
      typeof state.collapseDelay === "number"
        ? state.collapseDelay
        : COLLAPSE_DELAY_DEFAULT
    }
    expanded={triState(state.expanded)}
    defaultExpanded={state.defaultExpanded === true}
    spring={pick(state.spring, SPRING_DEFAULT) as Props["spring"]}
    springDuration={ms(state.springDuration)}
    fadeDuration={ms(state.fadeDuration)}
    labelGap={optional(state.labelGap)}
    labelSlide={optional(state.labelSlide)}
    elevate={state.elevate === true}
    squish={state.squish === true}
    iconMotion={pick(
      state.iconMotion,
      ICON_MOTION_DEFAULT,
    ) as Props["iconMotion"]}
    glass={state.glass === true}
    vibrancy={pick(state.vibrancy, VIBRANCY_DEFAULT) as Props["vibrancy"]}
    glassOpacity={pick(
      state.glassOpacity,
      GLASS_OPACITY_DEFAULT,
    ) as Props["glassOpacity"]}
    specularMode={pick(
      state.specularMode,
      SPECULAR_DEFAULT,
    ) as Props["specularMode"]}
    onExpandedChange={(next) => onReport(String(next))}
    onClick={onClick}
  />
);

/**
 * The Expandable Button playground: the schema in `expandableButtonPlayground.ts`
 * drives the controls, this file only says what to render with them.
 */
export const ExpandableButtonPlayground: React.FC = () => {
  const playground = usePlayground(expandableButtonConfig);

  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={expandableButtonCode}
      filename="ExpandableButtonDemo.tsx"
      hint={(state) => <p className="text-xs opacity-70">{nameNote(state)}</p>}
    />
  );
};

export default ExpandableButtonPlayground;
