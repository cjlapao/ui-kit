import { type ChangeEventHandler, useState } from "react";
import {
  Panel,
  Textarea,
  type GlassOpacity,
  type GlassVibrancy,
  type GlowIntensity,
  type InputVariant,
  type PanelSpecularMode,
  type TextareaResize,
  type TextareaValidationStatus,
  type TrueColor,
} from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundState } from "../../shared/playground/schema";
import { C, Kbd } from "../../shared/A11ySections";
import { textareaCode, textareaConfig } from "./textareaPlayground";
import { stageCaption } from "./textareaStage";
import {
  COUNTER_REPORT,
  DESCRIBED_REPORT,
  DRIFT_REPORT,
  PANEL_CLASS,
  STAGE_CLASS,
  SEND_REPORT,
  counterReadout,
  describedReadout,
  driftReadout,
  fillToneOf,
  fillsWidth,
  glassOpacityOf,
  glowIntensityOf,
  gradientFromOf,
  gradientToOf,
  helpTextOf,
  isAutoGrow,
  isControlled,
  isDisabled,
  isGradient,
  isSendArmed,
  isReadOnly,
  labelOf,
  maxRowsOf,
  minRowsOf,
  limitOf,
  onGlassPanel,
  panelOf,
  placeholderOf,
  resetKeyOf,
  resizeOf,
  sendReadout,
  showsCount,
  sizeOf,
  specularOf,
  statusOf,
  textOfState,
  toneOf,
  variantOf,
  vibrancyOf,
} from "./textareaFixture";

/* -------------------------------------------------------------------------- *
 * The live stage.
 *
 * A Textarea shows three things the kit owns — the label, the hint and the
 * counter — and the counter is the only one of them that can lie. It is computed
 * from `value ?? defaultValue`, so a field the page does not control keeps
 * printing the length it was handed, however much has been typed since. The
 * stage says both numbers out loud rather than smoothing that over.
 * -------------------------------------------------------------------------- */

const asVariant = (value: string): InputVariant => value as InputVariant;
const asSize = (value: string): "xs" | "sm" | "md" | "lg" | "xl" =>
  value as "xs" | "sm" | "md" | "lg" | "xl";
const asResize = (value: string): TextareaResize => value as TextareaResize;
const asStatus = (value: string): TextareaValidationStatus =>
  value as TextareaValidationStatus;
const asGlow = (value: string): GlowIntensity => value as GlowIntensity;
const asSpecular = (value: string): PanelSpecularMode => value as PanelSpecularMode;
const asVibrancy = (value: string): GlassVibrancy => value as GlassVibrancy;
const asOpacity = (value: string): GlassOpacity => value as GlassOpacity;
const asHue = (value: string | undefined): TrueColor | undefined =>
  value === undefined ? undefined : (value as TrueColor);

const Specimen = ({ state }: { state: PlaygroundState }) => {
  // What the reader has actually got into the field. The kit is told about this
  // only when the page holds the value, which is the whole difference between
  // a counter that moves and a counter that repeats itself.
  const [typed, setTyped] = useState(textOfState(state));
  const controlled = isControlled(state);
  // What the last plain Enter left in the page's ear. The kit never clears
  // the field and never holds a conversation — the page hears the text and
  // that is the whole story the stage can honestly tell.
  const [heard, setHeard] = useState<string | null>(null);
  const limit = limitOf(state);
  const panel = panelOf(state) !== "plain";
  const glass = onGlassPanel(state);

  const onType: ChangeEventHandler<HTMLTextAreaElement> = (event) =>
    setTyped(event.target.value);
  const wiring = controlled
    ? { value: typed, onChange: onType }
    : { defaultValue: textOfState(state), onChange: onType };

  const field = (
    <Textarea
      label={labelOf(state) || undefined}
      helpText={helpTextOf(state) || undefined}
      placeholder={placeholderOf(state) || undefined}
      variant={asVariant(variantOf(state))}
      size={asSize(sizeOf(state))}
      tone={asHue(toneOf(state))}
      fillTone={asHue(fillToneOf(state))}
      validationStatus={asStatus(statusOf(state))}
      resize={asResize(resizeOf(state))}
      // The steppers always ride along; the kit ignores both numbers until
      // `autoGrow` asks it to measure.
      autoGrow={isAutoGrow(state)}
      minRows={minRowsOf(state)}
      maxRows={maxRowsOf(state)}
      maxLength={limit ?? undefined}
      showCount={showsCount(state)}
      fullWidth={fillsWidth(state)}
      disabled={isDisabled(state)}
      readOnly={isReadOnly(state)}
      onSend={isSendArmed(state) ? (text) => setHeard(text) : undefined}
      glowIntensity={isGradient(state) ? asGlow(glowIntensityOf(state)) : undefined}
      gradientFrom={gradientFromOf(state) || undefined}
      gradientTo={gradientToOf(state) || undefined}
      {...wiring}
    />
  );

  return (
    <div className="flex w-full flex-col">
      {panel ? (
        <Panel
          className={PANEL_CLASS}
          variant={glass ? "liquid-glass" : "outlined"}
          tone={glass ? "slate" : "neutral"}
          corner="rounded-md"
          padding="sm"
          specularMode={glass ? asSpecular(specularOf(state)) : "none"}
          vibrancy={asVibrancy(vibrancyOf(state))}
          glassOpacity={glass ? asOpacity(glassOpacityOf(state)) : undefined}
        >
          {field}
        </Panel>
      ) : (
        field
      )}
      <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
        <span
          data-report={COUNTER_REPORT}
          className="font-medium text-neutral-700 dark:text-neutral-200"
        >
          {counterReadout(state, typed)}
        </span>
        {" · "}
        <span data-report={DRIFT_REPORT}>{driftReadout(state, typed)}</span>
        {" · "}
        <span data-report={DESCRIBED_REPORT}>{describedReadout(state)}</span>
        {" · "}
        <span data-report={SEND_REPORT}>{sendReadout(state, heard)}</span>
      </p>
    </div>
  );
};

const Stage = ({ state }: { state: PlaygroundState }) => (
  <div className={`${STAGE_CLASS} w-full max-w-xl`}>
    <Specimen key={resetKeyOf(state)} state={state} />
    <p
      data-stage-caption
      className="mt-4 text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
    >
      {stageCaption(state)}
    </p>
  </div>
);

export function TextareaPlayground() {
  const playground = usePlayground(textareaConfig);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={textareaCode}
      filename="Textarea.tsx"
      hint={
        <p>
          Type into the field and watch the counter under it. Hand the value to
          the field instead of holding it, and the counter stops listening —
          <Kbd>Enter</Kbd> only ever makes a newline until you arm the{" "}
          <C>onSend</C> switch below, and then a plain one sends instead;{" "}
          <Kbd>Shift</Kbd>+<Kbd>Enter</Kbd> always drafts.
        </p>
      }
    />
  );
}

export default TextareaPlayground;
