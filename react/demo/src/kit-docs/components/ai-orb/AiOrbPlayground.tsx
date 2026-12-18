import { useEffect, useRef } from "react";
import { AiOrb, type AiOrbAppearance, type AiOrbQuality, type AiOrbState } from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import {
  AI_ORB_AUDIO_ANALYSER,
  AI_ORB_AUDIO_NONE,
  AI_ORB_AUDIO_STREAM,
  AI_ORB_CONFIG,
  AI_ORB_FILENAME,
  aiOrbCode,
  audioSourceOf,
} from "./aiOrbPlayground";
import {
  SOURCE_PREFIX,
  STAGE_CAPTION,
  STAGE_PAUSED,
  appearanceOf,
  captionColorOf,
  hasAppearanceOverrides,
  presetOf,
} from "./aiOrbFixture";
import { useDemoAudio } from "./useDemoAudio";

/**
 * The AI Orb playground: the schema in `aiOrbPlayground.ts` in, the controls
 * column, the dark stage and the Code view out.
 *
 * The stage is the frame the page has always had — a dark plate, a caption above
 * the orb, the state named under it in the orb's own accent — and one addition:
 * the borrowed resource is named out loud, because the orb does not fail visibly
 * when the browser refuses to hand one over. `useDemoAudio` is the application's
 * side of the bargain, kept exactly as the hand-written panel used it.
 */
export const AiOrbPlayground: React.FC = () => {
  const playground = usePlayground(AI_ORB_CONFIG);

  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={aiOrbCode}
      filename={AI_ORB_FILENAME}
      hideBackgroundToggle
      previewClassName="items-center"
      hint={<Hint />}
    />
  );
};

/**
 * What the controls column says underneath itself. Every sentence here is a
 * behaviour the preview test measures rather than a claim repeated from the kit's
 * README — the thresholds are the ones `compactOf` mirrors, and the frame rate is
 * the one `AI_ORB_QUALITY` publishes.
 */
const Hint: React.FC = () => (
  <div className="flex flex-col gap-2 text-xs leading-5 text-neutral-500 dark:text-neutral-400">
    <p>
      The orb is one canvas. Nothing below it is redrawn by the animation: type in
      the box while it runs and the caret never moves.
    </p>
    <p>
      Below 240px, definition strengthens waves and flares, enlarges the core, and
      softens surrounding glow. Zero restores proportional scaling.
    </p>
    <p>
      Balanced runs at the frame rate its quality tier publishes and stops entirely
      when the orb is scrolled out of view, the tab is hidden, the reader prefers
      reduced motion, or Pause animation is on.
    </p>
    <p>
      The application owns permissions, tracks and playback — the orb only borrows
      the source, and never plays it.
    </p>
  </div>
);

/** The stage. `role="alert"` is the browser's refusal, printed rather than swallowed. */
const Stage: React.FC<PlaygroundPreviewProps> = ({ state }) => {
  const audio = useDemoAudio();
  const wanted = audioSourceOf(state);
  const requested = useRef<string>(AI_ORB_AUDIO_NONE);

  useEffect(() => {
    if (requested.current === wanted) return;
    requested.current = wanted;
    if (wanted === AI_ORB_AUDIO_ANALYSER) void audio.simulate();
    else if (wanted === AI_ORB_AUDIO_STREAM) void audio.microphone();
    else audio.stop();
  });

  const label = typeof state.label === "string" ? state.label : "";
  const appearance = hasAppearanceOverrides(state) ? appearanceOf(state) : undefined;
  const accent = captionColorOf(state);

  return (
    <div className="flex min-h-[450px] w-full flex-col items-center justify-center gap-3 rounded-lg bg-[radial-gradient(ellipse_at_50%_50%,#18202a,#080d14_75%)] px-6 py-8">
      <div className="text-[10px] uppercase tracking-[0.3em] text-neutral-400">{STAGE_CAPTION}</div>
      <AiOrb
        state={String(state.state) as AiOrbState}
        preset={presetOf(state)}
        quality={String(state.quality) as AiOrbQuality}
        paused={Boolean(state.paused)}
        size={Number(state.size)}
        appearance={appearance as AiOrbAppearance | undefined}
        audioSource={audio.source ?? undefined}
        label={label === "" ? undefined : label}
        onAudioError={(error) => audio.setError(error.message)}
      />
      <div className="text-[11px] uppercase tracking-[0.24em]" style={{ color: accent }}>
        {Boolean(state.paused) ? STAGE_PAUSED : String(state.state)}
      </div>
      <div className="text-center text-[11px] text-neutral-500">
        {SOURCE_PREFIX} {audio.mode}
      </div>
      {audio.error ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {audio.error}
        </p>
      ) : null}
    </div>
  );
};
