import React, { useState } from "react";
import { IconButton } from "@cjlapao/ui-kit";
import type {
  ButtonColor,
  ButtonSize,
  ButtonVariant,
  GlassOpacity,
  GlassVibrancy,
  SpecularMode,
  TooltipPosition,
  TrueColor,
} from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import {
  COLOR_DEFAULT,
  GLASS_OPACITY_DEFAULT,
  ICON_DEFAULT,
  NONE,
  ROUNDED_DEFAULT,
  SIZE_DEFAULT,
  SPINNER_VARIANT_DEFAULT,
  STAGE_CLASS,
  SPECULAR_DEFAULT,
  TOOLTIP_POSITION_DEFAULT,
  TYPE_DEFAULT,
  VARIANT_DEFAULT,
  VIBRANCY_DEFAULT,
  stageCaption,
  usesElementIcon,
} from "./iconButtonStage";
import { iconButtonCode, iconButtonConfig, nameNote } from "./iconButtonPlayground";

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

/**
 * The live control. Everything it renders comes from the same state the Code view
 * prints, so what the reader sees and what they copy cannot disagree — with one
 * deliberate exception: `onClick` is wiring for the stage, not a documented
 * default, so it is never printed.
 */
const Stage: React.FC<PlaygroundPreviewProps> = ({ state, data }) => {
  const [clicks, setClicks] = useState(0);
  const tooltip = text(state.tooltip);

  return (
    <div className={STAGE_CLASS}>
      <div
        className={
          state.backdrop === true
            ? "flex w-full items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 via-fuchsia-500 to-amber-300 p-10"
            : "flex w-full items-center justify-center rounded-xl border border-dashed border-neutral-200 p-10 dark:border-neutral-700"
        }
      >
        <IconButton
          // The same object the Code view prints as `ICON_ELEMENT` — one source,
          // so the glyph on screen and the glyph in the snippet cannot disagree.
          icon={
            usesElementIcon(state)
              ? (data.element as React.ReactElement)
              : pick(state.icon, ICON_DEFAULT)
          }
          variant={pick(state.variant, VARIANT_DEFAULT) as ButtonVariant}
          color={pick(state.color, COLOR_DEFAULT) as ButtonColor}
          size={pick(state.size, SIZE_DEFAULT) as ButtonSize}
          rounded={pick(state.rounded, ROUNDED_DEFAULT) as
            "md" | "lg" | "xl" | "full"}
          customSizeClass={optional(state.customSizeClass)}
          type={pick(state.type, TYPE_DEFAULT) as
            "button" | "submit" | "reset"}
          accent={state.accent === true}
          accentColor={optional(state.accentColor) as ButtonColor | undefined}
          active={state.active === true}
          loading={state.loading === true}
          spinnerVariant={pick(
            state.spinnerVariant,
            SPINNER_VARIANT_DEFAULT,
          ) as "solid" | "segments"}
          spinnerColor={optional(state.spinnerColor) as TrueColor | undefined}
          disabled={state.disabled === true}
          srLabel={text(state.srLabel)}
          aria-label={text(state.ariaLabel)}
          title={text(state.title)}
          iconColor={optional(state.iconColor)}
          tooltip={tooltip}
          tooltipPosition={pick(
            state.tooltipPosition,
            TOOLTIP_POSITION_DEFAULT,
          ) as TooltipPosition}
          tooltipDelay={
            typeof state.tooltipDelay === "number"
              ? state.tooltipDelay
              : undefined
          }
          tooltipDisabled={state.tooltipDisabled === true}
          glass={state.glass === true}
          vibrancy={pick(state.vibrancy, VIBRANCY_DEFAULT) as GlassVibrancy}
          glassOpacity={pick(
            state.glassOpacity,
            GLASS_OPACITY_DEFAULT,
          ) as GlassOpacity}
          specularMode={pick(state.specularMode, SPECULAR_DEFAULT) as SpecularMode}
          onClick={() => setClicks((n) => n + 1)}
        />
      </div>

      <p className="text-xs opacity-70" data-stage-caption>
        {stageCaption(state)}
      </p>
      <p className="text-xs opacity-60" data-report="click">
        {clicks === 0
          ? "Not pressed yet — onClick is a native button attribute, so it passes straight through."
          : `onClick fired ${clicks}× — the button is a real <button>, so Enter and Space reach it too.`}
      </p>
    </div>
  );
};

/**
 * The Icon Button playground: the schema in `iconButtonPlayground.ts` drives the
 * controls, this file only says what to render with them.
 */
export const IconButtonPlayground: React.FC = () => {
  const playground = usePlayground(iconButtonConfig);

  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={iconButtonCode}
      filename="IconButtonDemo.tsx"
      hint={(state) => <p className="text-xs opacity-70">{nameNote(state)}</p>}
    />
  );
};

export default IconButtonPlayground;
