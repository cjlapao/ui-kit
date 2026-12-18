import { useState } from "react";
import { SlugInput, SurfaceProvider } from "@cjlapao/ui-kit";
import type { SlugInputProps } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type {
  PlaygroundPreviewProps,
  PlaygroundState,
} from "../../shared/playground/schema";
import { Kbd } from "../../shared/A11ySections";
import { slugCode, slugConfig } from "./slugPlayground";
import { stageCaption } from "./slugStage";
import {
  READOUT_PAIR,
  STAGE_CLASS,
  attrOf,
  customSlugifyOf,
  displayValueOf,
  fillToneOf,
  hasError,
  hasHelpText,
  hasHint,
  isControlled,
  isDisabled,
  isReadOnly,
  isRequired,
  pairReadout,
  resetKeyOf,
  showSlugOf,
  sizeOf,
  slugLabelOf,
  slugifyOptionsOf,
  surfaceOf,
  textOf,
  toneOf,
  variantOf,
} from "./slugFixture";

/**
 * The Slug Input playground.
 *
 * One field, mounted the way the snippet mounts it, with the derived line under it and
 * a readout of the pair `onValueChange` hands over. The field is the reader’s: type in
 * it and the slug line re-derives on every keystroke, because the component derives
 * from the value it is *displaying*, not from a copy it keeps for itself.
 */

interface SpecimenProps {
  state: PlaygroundState;
}

const on = (value: boolean): boolean | undefined => (value ? true : undefined);

function Specimen({ state }: SpecimenProps) {
  const [pair, setPair] = useState<{ value: string; slug: string } | null>(null);
  const [text, setText] = useState<string>(displayValueOf(state));
  const controlled = isControlled(state);
  const glass = surfaceOf(state) === "glass";

  const status = textOf(state, "validationStatus");

  const field = (
    <SlugInput
      value={controlled ? text : undefined}
      defaultValue={controlled ? undefined : displayValueOf(state)}
      placeholder={attrOf(state, "placeholder")}
      disabled={on(isDisabled(state))}
      readOnly={on(isReadOnly(state))}
      required={on(isRequired(state))}
      aria-label={attrOf(state, "ariaLabel")}
      showSlug={showSlugOf(state)}
      slugLabel={slugLabelOf(state)}
      slugifyOptions={slugifyOptionsOf(state)}
      slugify={customSlugifyOf(state)}
      error={hasError(state) ? "That slug is already taken." : undefined}
      hint={hasHint(state) ? "This becomes the public URL." : undefined}
      helpText={
        hasHelpText(state) ? "Edit the title and the slug follows." : undefined
      }
      variant={variantOf(state) as SlugInputProps["variant"]}
      size={sizeOf(state) as SlugInputProps["size"]}
      tone={toneOf(state) as SlugInputProps["tone"]}
      fillTone={fillToneOf(state) as SlugInputProps["fillTone"]}
      // Only the reader’s own verdict is handed over; leaving it out is what lets an
      // `error` imply the invalid state, which is the component’s rule.
      validationStatus={
        status === "" || status === "none"
          ? undefined
          : (status as SlugInputProps["validationStatus"])
      }
      onValueChange={(next, slug) => setPair({ value: next, slug })}
      onChange={
        controlled ? (event) => setText(event.target.value) : undefined
      }
    />
  );

  return (
    <>
      {glass ? (
        <SurfaceProvider variant="glass">{field}</SurfaceProvider>
      ) : (
        field
      )}
      <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
        <span className="font-medium text-neutral-700 dark:text-neutral-200">
          onValueChange last heard:{" "}
        </span>
        <span data-report={READOUT_PAIR}>{pairReadout(pair)}</span>
      </p>
    </>
  );
}

function Stage({ state }: PlaygroundPreviewProps) {
  return (
    <div className={`${STAGE_CLASS} w-full max-w-xl`}>
      <Specimen key={resetKeyOf(state)} state={state} />
      <p
        data-stage-caption
        className="mt-3 max-w-3xl text-xs leading-5 text-neutral-500 dark:text-neutral-400"
      >
        {stageCaption(state)}
      </p>
    </div>
  );
}

export function SlugInputPlayground() {
  const playground = usePlayground(slugConfig);

  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={slugCode}
      filename="SlugInput.tsx"
      hint={
        <p className="text-xs leading-5 text-neutral-500 dark:text-neutral-400">
          The field is a real <code>&lt;input&gt;</code>, so type in it:{" "}
          <Kbd>Tab</Kbd> reaches it and every other key belongs to the browser’s own
          editing — neither this component nor the field underneath it binds a key. The
          slug line is text, not a control: not focusable, not editable, and re-derived
          from what the field is showing, which is why it moves with every keystroke and
          disappears entirely when nothing survives the rules.
        </p>
      }
    />
  );
}

export default SlugInputPlayground;
