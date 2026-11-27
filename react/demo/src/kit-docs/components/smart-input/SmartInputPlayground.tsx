import { useEffect, useRef, useState } from "react";
import { Panel, SmartInput, SmartValue } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { C } from "../../shared/A11ySections";
import {
  FIELD_CLASS,
  GROUPS,
  MISSING_REPORT,
  ROWS_REPORT,
  STAGE_CLASS,
  TOKENS_REPORT,
  VIEW_REPORT,
  ariaLabelOf,
  autocompleteOf,
  cornerOf,
  customResolverOf,
  disabledOf,
  fillToneOf,
  flagMissingOf,
  glassOpacityOf,
  glowOf,
  hostOf,
  isGlassHost,
  missingSentence,
  multilineOf,
  panelCornerOf,
  panelToneOf,
  panelVariantOf,
  placeholderOf,
  resolveWithCustom,
  rowsOf,
  seedOf,
  sizeOf,
  specularOf,
  tokensSentence,
  toneOf,
  variantOf,
  vibrancyOf,
  viewOf,
  viewSentence,
} from "./smartInputFixture";
import { smartInputCode, smartInputConfig } from "./smartInputPlayground";
import { smartInputCaption } from "./smartInputStage";

/**
 * The stage owns the string, exactly as a page would: the fixture seeds it, the
 * reader types into it and inserts tokens through the kit's own picker, and
 * every change goes out through `onChange` as a whole new value. The controls
 * above decide what the field is; they do not hold its text.
 *
 * `defaultViewMode` is read once by the component — it seeds the preview and
 * the eye button owns it from then on — so the field is keyed on it and a change
 * remounts, which is the only way that prop can be seen to do anything.
 */
const Stage = ({ state }: PlaygroundPreviewProps) => {
  const seed = seedOf(state);
  const [value, setValue] = useState(seed);
  const held = useRef(seed);

  useEffect(() => {
    if (held.current === seed) return;
    held.current = seed;
    setValue(seed);
  }, [seed, state]);

  const custom = customResolverOf(state);
  const host = hostOf(state);
  const field = (
    <SmartInput
      key={`field-${viewOf(state)}-${multilineOf(state)}`}
      value={value}
      onChange={setValue}
      groups={GROUPS}
      resolve={custom ? resolveWithCustom : undefined}
      variant={variantOf(state)}
      tone={toneOf(state)}
      inputFillTone={fillToneOf(state)}
      corner={cornerOf(state)}
      size={sizeOf(state)}
      glowIntensity={glowOf(state)}
      panelVariant={panelVariantOf(state)}
      panelTone={panelToneOf(state)}
      panelCorner={panelCornerOf(state)}
      defaultViewMode={viewOf(state)}
      multiline={multilineOf(state)}
      rows={rowsOf(state)}
      disabled={disabledOf(state)}
      autocomplete={autocompleteOf(state)}
      flagMissing={flagMissingOf(state)}
      placeholder={placeholderOf(state) || undefined}
      aria-label={ariaLabelOf(state) || undefined}
      className={FIELD_CLASS}
    />
  );

  return (
    <div data-stage={STAGE_CLASS} className="w-full space-y-4">
      {host === "none" ? (
        <div className="w-full py-2">{field}</div>
      ) : (
        <Panel
          // Corner-free: the field is the furniture in this card, and a
          // rounded host hugging a bare input reads as a mistake.
          corner="none"
          variant={isGlassHost(state) ? "liquid-glass" : "outlined"}
          tone={isGlassHost(state) ? toneOf(state) : "neutral"}
          specularMode={isGlassHost(state) ? specularOf(state) : "none"}
          vibrancy={vibrancyOf(state)}
          glassOpacity={glassOpacityOf(state)}
          padding="md"
          scrollable={false}
        >
          <div className="w-full py-2">{field}</div>
        </Panel>
      )}

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide opacity-70">
          SmartValue — the read-only twin
        </p>
        <SmartValue
          value={value}
          groups={GROUPS}
          resolve={custom ? resolveWithCustom : undefined}
          tone={toneOf(state)}
          flagMissing={flagMissingOf(state)}
          alwaysShowToggle
        />
      </div>

      <p className="text-sm text-neutral-600 dark:text-neutral-300">
        <span data-report={TOKENS_REPORT} className="font-medium">
          {tokensSentence(value)}
        </span>
        {" · "}
        <span data-report={MISSING_REPORT}>
          {missingSentence(value, flagMissingOf(state), custom)}
        </span>
        {" · "}
        <span data-report={VIEW_REPORT}>{viewSentence(viewOf(state))}</span>
        {multilineOf(state) ? " · " : ""}
        {multilineOf(state) ? (
          <span data-report={ROWS_REPORT}>a textarea {rowsOf(state)} lines tall</span>
        ) : null}
      </p>

      <pre className="overflow-x-auto rounded-lg border border-black/10 p-3 font-mono text-xs break-all dark:border-white/10">
        {value || "(empty)"}
      </pre>

      <p
        data-stage-caption
        className="text-sm leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {smartInputCaption(state, value)}
      </p>
    </div>
  );
};

export function SmartInputPlayground() {
  const playground = usePlayground(smartInputConfig);
  return (
    <Playground
      playground={playground}
      code={smartInputCode}
      preview={Stage}
      filename="DeployTarget.tsx"
      hint={
        <p>
          The plain string is the value, so the control is always controlled: an
          insertion, a removal and a keystroke each hand the whole string back,
          and the tokens live inside it as text the kit never copies. At rest it
          is one <C>role=&ldquo;button&rdquo;</C> preview; the field only exists
          while you are editing, and <C>Escape</C> is the only key the field
          itself answers.
        </p>
      }
    />
  );
}

export default SmartInputPlayground;
