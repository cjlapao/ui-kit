import React, { useState } from "react";
import { UserAvatar } from "@cjlapao/ui-kit";
import type { TrueColor, UserAvatarShape, UserAvatarSize } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { Kbd } from "../../shared/A11ySections";
import { userAvatarCode, userAvatarConfig } from "./userAvatarPlayground";
import { iconOf, imageOf, templateOf } from "./userAvatarFixture";
import {
  READOUT_CLICKS,
  READOUT_ERROR,
  READOUT_NAME,
  READOUT_ROLE,
  STAGE_CLASS,
  exactPx,
  flag,
  isClickable,
  nameSource,
  stageCaption,
  str,
} from "./userAvatarStage";

/**
 * User Avatar’s playground: the config in `userAvatarPlayground.ts` in, the
 * controls column, a live avatar and the Code view out.
 *
 * The stage passes the specimen exactly what the Code view prints: a prop the
 * snippet leaves out because it is the component’s own default is `undefined`
 * here too. That is what makes the deprecated `variant` honest — print
 * `variant="square"` over an untouched `shape` and the avatar really does go
 * square, because the component never sees a `shape` to prefer.
 */
export const UserAvatarPlayground: React.FC = () => {
  const playground = usePlayground(userAvatarConfig);

  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={userAvatarCode}
      filename="UserAvatar.tsx"
      hint={
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Pick a person, then work down the controls: the picture loses to a
          label, the label to children, and a failed link drops to the initial.
          Turn <strong className="font-semibold">onClick</strong> on and the
          wrapper becomes a <code>&lt;button&gt;</code> — <Kbd>Tab</Kbd> reaches
          it, <Kbd>Enter</Kbd> and <Kbd>Space</Kbd> press it. The click tally
          starts again whenever the specimen changes. Switch to Code for
          the <code>&lt;UserAvatar /&gt;</code> these settings make, including
          the <code>USER</code> object it is really mounting.
        </p>
      }
    />
  );
};

/** The live avatar, its readouts and the caption that explains them. */
const Stage: React.FC<PlaygroundPreviewProps> = ({ state, data }) => {
  const clickable = isClickable(state);
  const inert = clickable && flag(state, "disabled");
  const px = exactPx(state);
  const image = imageOf(state);
  const icon = iconOf(state);
  const shape = str(state, "shape", "circle");
  const variant = str(state, "variant", "");

  // Stage furniture, not specimen props: what the last click and the last
  // failed image did. Both are forgotten whenever the specimen itself changes
  // identity — a new handler is a new button, and a new link is a picture that
  // has not failed yet, which is also what the component decides internally.
  const resetKey = `${clickable}:${inert}:${str(state, "person", "named")}:${str(
    state,
    "picture",
    "user",
  )}`;
  const [seen, setSeen] = useState(resetKey);
  const [clicks, setClicks] = useState(0);
  const [lastError, setLastError] = useState("nothing yet");
  if (seen !== resetKey) {
    setSeen(resetKey);
    setClicks(0);
    setLastError("nothing yet");
  }

  return (
    <div className={`${STAGE_CLASS} w-full`}>
      <div className="flex min-h-32 w-full flex-wrap items-center justify-center gap-6">
        <UserAvatar
          // The same object the Code view prints as `USER`.
          user={(data.user ?? null) as Parameters<typeof UserAvatar>[0]["user"]}
          // A number wins over every ladder name, so while the pixel box is set
          // the name is not passed at all — exactly what the snippet prints.
          size={
            px > 0
              ? (px as UserAvatarSize)
              : (str(state, "size", "md") as UserAvatarSize)
          }
          tone={str(state, "tone", "neutral") as TrueColor}
          // Left on `circle` the prop is withheld, which is what lets the
          // deprecated `variant` resolve at all: the component reads
          // `shape ?? variant ?? "circle"`, and the snippet prints nothing for a
          // default. Pass the default here and the two would disagree.
          shape={shape === "circle" ? undefined : (shape as UserAvatarShape)}
          variant={variant.length === 0 ? undefined : (variant as UserAvatarShape)}
          label={str(state, "label") || undefined}
          icon={icon}
          image={image}
          onClick={clickable ? () => setClicks((count) => count + 1) : undefined}
          disabled={inert ? true : undefined}
          onError={() => setLastError("the link failed — the fallback took over")}
          className={str(state, "className") || undefined}
          aria-label={str(state, "ariaLabel") || undefined}
          title={str(state, "title") || undefined}
        >
          {templateOf(state)}
        </UserAvatar>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500 dark:text-neutral-400">
        <span data-report={READOUT_ROLE}>
          Wrapper{" "}
          <strong className="font-semibold text-neutral-900 dark:text-neutral-100">
            {clickable ? (inert ? "button — disabled" : "button") : "div — role=img"}
          </strong>
        </span>
        <span data-report={READOUT_NAME}>
          Named by{" "}
          <strong className="font-semibold text-neutral-900 dark:text-neutral-100">
            {nameSource(state)}
          </strong>
        </span>
        <span data-report={READOUT_CLICKS}>
          Clicks{" "}
          <strong className="font-semibold text-neutral-900 dark:text-neutral-100">{clicks}</strong>
        </span>
        <span data-report={READOUT_ERROR}>
          Last image error{" "}
          <strong className="font-semibold text-neutral-900 dark:text-neutral-100">{lastError}</strong>
        </span>
      </div>

      <p
        data-stage-caption
        className="mt-2 max-w-prose text-xs leading-relaxed text-neutral-500 dark:text-neutral-400"
      >
        {stageCaption(state)}
      </p>
    </div>
  );
};
