import React, { useState } from "react";
import { IdentityPicker } from "@cjlapao/ui-kit";
import type {
  ControlSize,
  IdentityValue,
  MultiToggleVariant,
  SurfaceCorner,
  SurfacePadding,
  SurfaceTone,
  SurfaceVariant,
  TrueColor,
} from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { Kbd } from "../../shared/A11ySections";
import {
  identityPickerCode,
  identityPickerConfig,
} from "./identityPickerPlayground";
import {
  flag,
  identityOf,
  isImageKind,
  modesOf,
  passed,
} from "./identityPickerFixture";
import {
  emittedText,
  READOUT_VALUE,
  resetKeyOf,
  STAGE_CLASS,
  stageCaption,
} from "./identityPickerStage";

/**
 * Identity Picker on the playground engine.
 *
 * The card is uncontrolled here, which is how an app uses it: `defaultValue`
 * seeds it and the app keeps whatever `onChange` hands back. The readout under
 * the card *is* that kept value — the same object the Code view prints as
 * `IDENTITY` — and it starts again when the reader reseeds the card, because a
 * card seeded with another identity is another card.
 *
 * A prop the snippet leaves out because it is the component’s own default is
 * `undefined` here too, except where the stage passes the default itself and the
 * two are indistinguishable to the component (`variant="outlined"`, all three
 * modes, `compact`): those are the card’s documented starting point, not a
 * decision the reader made.
 */
export function IdentityPickerPlayground() {
  const playground = usePlayground(identityPickerConfig);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={identityPickerCode}
      filename="IdentityPicker.tsx"
      hint={
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Tick the kinds your app supports, then choose the identity the card
          starts on: the header avatar, the tiles, the dropzone and the initials
          field all answer that one value. Once an emoji tile has focus,{" "}
          <Kbd>ArrowRight</Kbd> and <Kbd>ArrowDown</Kbd> walk the grid,{" "}
          <Kbd>Home</Kbd> and <Kbd>End</Kbd> jump to its ends. Switch to Code for
          the <code>&lt;IdentityPicker /&gt;</code> these settings make, including
          the <code>IDENTITY</code> object it is really mounting.
        </p>
      }
    />
  );
}

/** The live card, the value it handed back, and the caption describing both. */
const Stage: React.FC<PlaygroundPreviewProps> = ({ state }) => {
  const [emitted, setEmitted] = useState<IdentityValue | undefined>(undefined);
  const resetKey = resetKeyOf(state);
  // Stage furniture, not a specimen prop: the readout reports the card the reader
  // is looking at, and a card seeded with another identity is another card.
  const [seen, setSeen] = useState(resetKey);
  if (seen !== resetKey) {
    setSeen(resetKey);
    setEmitted(undefined);
  }

  const title = passed(state, "copyTitle");
  const className = passed(state, "className");

  return (
    <div className={`${STAGE_CLASS} w-full`}>
      <div className="w-full max-w-2xl">
        <IdentityPicker
          key={resetKey}
          defaultValue={identityOf(state)}
          name={String(state.name ?? "")}
          modes={modesOf(state)}
          compact={state.compact !== false}
          variant={String(state.variant ?? "outlined") as SurfaceVariant}
          tone={String(state.tone ?? "none") as SurfaceTone}
          size={String(state.size ?? "md") as ControlSize}
          iconSize={passed(state, "iconSize") as ControlSize | undefined}
          padding={passed(state, "padding") as SurfacePadding | undefined}
          corner={passed(state, "corner") as SurfaceCorner | undefined}
          raisedSurface={flag(state, "raisedSurface") || undefined}
          bareImagePreview={flag(state, "bareImagePreview")}
          inputTone={passed(state, "inputTone") as TrueColor | undefined}
          inputFillTone={passed(state, "inputFillTone") as TrueColor | undefined}
          trackVariant={String(state.trackVariant ?? "subtle") as MultiToggleVariant}
          trackTone={passed(state, "trackTone") as TrueColor | undefined}
          trackBackground={state.trackBackground === false ? false : undefined}
          disabled={flag(state, "disabled")}
          loading={flag(state, "loading")}
          error={passed(state, "error")}
          labels={title ? { title } : undefined}
          className={className}
          onChange={setEmitted}
        />
      </div>

      <p className="mt-3 text-xs text-neutral-500" data-report={READOUT_VALUE}>
        Last identity this card handed back{" "}
        <strong className="font-semibold text-neutral-700 dark:text-neutral-200">
          {emittedText(emitted)}
        </strong>
      </p>
      <p className="mt-1 text-xs text-neutral-500" data-stage-caption>
        {stageCaption(state)}
      </p>
      {isImageKind(state) ? (
        <p className="mt-1 text-xs text-neutral-400">
          The image travels as a saved <code>src</code>, which is what an app that
          has already uploaded a mark hands back; a <code>File</code> cannot be
          kept in a playground.
        </p>
      ) : null}
    </div>
  );
};
