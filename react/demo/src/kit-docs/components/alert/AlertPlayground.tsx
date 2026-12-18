import { useState } from "react";
import {
  Alert,
  Panel,
  type AlertIconAlign,
  type AlertIntent,
  type AlertVariant,
  type ControlSize,
  type GlassOpacity,
  type GlassVibrancy,
  type SpecularMode,
  type SurfaceCorner,
} from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { ALERT_CONFIG, ALERT_FILENAME, alertCode } from "./alertPlayground";
import {
  RESTAGE_BUTTON,
  STAGE_CAPTION,
  STAGE_DISMISS_HINT,
  UNCONTROLLED,
  colorOf,
  descriptionOf,
  iconOf,
  iconSizeOf,
  liveOf,
  onGlassOf,
  openOf,
  actionsOnOf,
  titleOf,
} from "./alertFixture";

/**
 * The Alert playground: the schema in `alertPlayground.ts` in, the controls
 * column, the panel the callout sits on and the Code view out.
 *
 * The stage is the frame the page has always had — a `Panel` whose variant and
 * tone follow the "On a glass panel" switch, the callout inside it, the line
 * about self-dismissal underneath when the dismiss button exists. Two things are
 * new, and both are there because the component does something the old panel
 * papered over.
 *
 * The copy starts empty. `title` and `description` have no default in the
 * component, so the opening preview is the empty neutral callout `<Alert />
 * actually renders, and the Code view agrees. The old panel opened pre-filled,
 * which made the printed snippet claim props nobody had chosen.
 *
 * "Show it again" re-mounts the callout rather than opening it. With `open`
 * unset the component dismisses *itself* and keeps that decision in its own
 * state; there is no reopen prop, so the only honest way back is a new element —
 * which is why the button is a `key` bump in the demo and not a line in the
 * snippet.
 */
export const AlertPlayground: React.FC = () => {
  const playground = usePlayground(ALERT_CONFIG);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={alertCode}
      filename={ALERT_FILENAME}
      hint={<Hint />}
    />
  );
};

/**
 * What the controls column says underneath itself. Every sentence here is a
 * behaviour the preview test measures: the politeness the intents resolve to, the
 * `role` that follows from it, the icon box that survives an unknown name, and
 * the single focusable control in a dismissible callout.
 */
const Hint: React.FC = () => (
  <div className="flex flex-col gap-2 text-xs leading-5 text-neutral-500 dark:text-neutral-400">
    <p>
      The intent decides three things at once: the tone, the default glyph and the
      politeness. info, success and neutral announce <code>polite</code>; warning
      and danger announce <code>assertive</code>, which is the role
      <code>alert</code> and interrupts the reader.
    </p>
    <p>
      A callout with no title has no <code>aria-labelledby</code>, so it is named
      by its content; the glyph is decorative and is never announced.
    </p>
    <p>
      A name the icon registry does not know still leaves the icon box in place,
      filled with the initial of the name it was given.
    </p>
    <p>
      The dismiss button is the only thing in here you can tab to, and Escape does
      nothing to it.
    </p>
  </div>
);

/** The stage. The frame is the page's; the callout is the component's. */
const Stage: React.FC<PlaygroundPreviewProps> = ({ state, data }) => {
  const [epoch, setEpoch] = useState(0);

  const title = titleOf(state);
  const description = descriptionOf(state);
  const color = colorOf(state);
  const live = liveOf(state);
  const icon = iconOf(state);
  const iconSize = iconSizeOf(state);
  const open = openOf(state);
  const dismissible = state.dismissible === true;
  const glass = onGlassOf(state);
  const uncontrolled = (String(state.openMode) || UNCONTROLLED) === UNCONTROLLED;

  return (
    <div className="w-full">
      <Panel
        variant={glass ? "liquid-glass" : "outlined"}
        tone={glass ? (color ?? "blue") : "neutral"}
        padding="md"
      >
        <div className="flex flex-col gap-3">
          <div className="text-[10px] uppercase tracking-[0.3em] text-neutral-400">
            {STAGE_CAPTION}
          </div>
          {/* The preview handle the tests read the rendered callout through. Demo
              chrome, so it is a wrapper rather than a prop: the snippet prints the
              component with the attributes the reader actually chose, nothing else. */}
          <div data-alert-stage="true">
            <Alert
              key={epoch}
              intent={String(state.intent) as AlertIntent}
              variant={String(state.variant) as AlertVariant}
              size={String(state.size) as ControlSize}
              corner={String(state.corner) as SurfaceCorner}
              iconAlign={String(state.iconAlign) as AlertIconAlign}
              iconSize={iconSize as ControlSize | undefined}
              color={color}
              live={live}
              glassOpacity={String(state.glassOpacity) as GlassOpacity}
              vibrancy={String(state.vibrancy) as GlassVibrancy}
              specularMode={String(state.specularMode) as SpecularMode}
              title={title}
              description={description}
              icon={icon}
              dismissible={dismissible}
              dismissLabel={
                typeof state.dismissLabel === "string" && state.dismissLabel !== ""
                  ? state.dismissLabel
                  : undefined
              }
              open={open}
              actions={actionsOnOf(state) ? (data.actions as React.ReactNode) : undefined}
            />
          </div>
          {dismissible && uncontrolled ? (
            <>
              <span className="text-xs opacity-60">{STAGE_DISMISS_HINT}</span>
              <button
                type="button"
                onClick={() => setEpoch((value) => value + 1)}
                className="self-start rounded-md border border-neutral-300 px-2 py-1 text-xs dark:border-neutral-700"
              >
                {RESTAGE_BUTTON}
              </button>
            </>
          ) : null}
        </div>
      </Panel>
    </div>
  );
};
