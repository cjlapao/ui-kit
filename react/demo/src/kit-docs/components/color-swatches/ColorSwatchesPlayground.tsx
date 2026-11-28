/**
 * The Color Swatches playground.
 *
 * The strip arrives in the scenario the page gave it — the mono TrueColors
 * caption over a colour row that folds and unfolds — inside the house frame: a
 * chrome strip naming the palette, a headline, an event log under the strip and
 * one line of caption written from what the DOM actually holds.
 *
 * The stage never drives the component. The reader clicks the +N chip or a dot;
 * the strip keeps its own open state, exactly as it does in an app, and the
 * stage only watches. That is why the numbers under it are read out of the
 * rendered dots with a MutationObserver rather than computed from the knobs: a
 * caption that recited the props would still be true if the component stopped
 * honouring them.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { ColorSwatches, I18nProvider, Pill, type TrueColor } from "@cjlapao/ui-kit";
import {
  Playground,
  usePlayground,
  type PlaygroundPreviewProps,
  type PlaygroundState,
} from "../../shared/playground";
import {
  colorSwatchesCode,
  presetOf,
  swatchConfig,
  text,
} from "./colorSwatchesPlayground";
import {
  BEHIND_REPORT,
  CAPTION_ATTR,
  captionOf,
  CHOSEN_REPORT,
  CHIP_REPORT,
  CHROME_ATTR,
  EMPTY_FACTS,
  FOLD_REPORT,
  FRAME_ATTR,
  HEADLINE,
  LAST_REPORT,
  LINE_REPORT,
  LOG_ATTR,
  LOG_EMPTY_TEXT,
  PRESET_COLORS,
  PRESET_LABEL,
  REPORT_ATTR,
  ROOT_ATTR,
  SELECTORS,
  STAGE_CLASS,
  STAGE_HINT,
  STRIP_CAPTION,
  STOPS_REPORT,
  START_TONE,
  TONES_REPORT,
  stageFactsOf,
  type StageFacts,
  type SwatchPresetId,
} from "./colorSwatchesFixture";

const MONO =
  "font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400";

/**
 * The sentence under the controls. Each branch states something the reader can
 * check on the screen in front of them, and none of them cites a file: the
 * snippet test holds this prose to that.
 */
export function hintFor(state: PlaygroundState): string {
  if (state.selectable === true) {
    return "With selectable every visible dot is a button: Tab walks the palette, Enter or Space chooses, and the chosen tone carries a ring. Dots behind the chip carry tabIndex -1, so Tab never walks into the fold — open it first.";
  }
  if (text(state, "expandOn", "click") === "hover") {
    return 'expandOn="hover" opens on pointer enter and folds on leave. It is a pointer-only route: the chip beside the dots is still the keyboard\'s way in.';
  }
  if (state.defaultExpanded === true) {
    return "Arrives unfolded — a starting value, not a controlled one. Fold it with the chip and it stays folded: the prop has no hold over a strip already on screen, which is why this control needs a remount to mean anything.";
  }
  if (state.showNames === true) {
    return "The names fade in with the fold, so the condensed row stays a colour strip. They are in the DOM while folded too — at opacity 0, which a screen reader still reads.";
  }
  if (text(state, "language", "en") !== "en") {
    return "The provider is set to another language and the strip has not moved: it has no locale prop and its strings — the group name, the chip's three labels — are literals in the component, not keys.";
  }
  return STAGE_HINT;
}

/* ── the stage ────────────────────────────────────────────────────────────── */

function Stage({ state }: PlaygroundPreviewProps) {
  const preset = presetOf(state);
  const colors: readonly TrueColor[] = PRESET_COLORS[preset as SwatchPresetId];
  const picking = state.selectable === true;
  const logging = picking && state.logChoices !== false;
  const language = text(state, "language", "en");
  const watched = useRef<HTMLDivElement | null>(null);
  const [facts, setFacts] = useState<StageFacts>(EMPTY_FACTS);
  const [events, setEvents] = useState<string[]>([]);
  const [tone, setTone] = useState<TrueColor>(
    (typeof state.value === "string" ? state.value : START_TONE) as TrueColor,
  );

  const write = useRef<(line: string) => void>(() => {});
  write.current = (line: string) =>
    setEvents((prev) => [...prev.slice(-4), line]);

  // The chosen tone follows the control, because the control is what the reader
  // is holding; the strip still owns its own open state.
  useEffect(() => {
    if (typeof state.value === "string") setTone(state.value as TrueColor);
  }, [state.value]);

  useEffect(() => {
    setEvents([]);
  }, [preset, picking]);

  // Read the strip as the browser left it, after each mutation it makes itself.
  useEffect(() => {
    const node = watched.current;
    if (!node) return;
    let frame = 0;
    const read = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setFacts(stageFactsOf(node));
      });
    };
    read();
    const observer = new MutationObserver(read);
    observer.observe(node, {
      subtree: true,
      childList: true,
      attributeFilter: ["style", "data-expanded", "aria-pressed", "tabindex", "class"],
    });
    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [preset, picking, language]);

  // The strip is controlled here, so the tone has to move whatever the log is
  // set to: the knob decides whether a choice is also written down.
  const choose = useCallback(
    (chosen: TrueColor) => {
      setTone(chosen);
      if (logging) write.current(`onSelect → ${chosen}`);
    },
    [logging],
  );

  const strip = (
    <div className="flex w-full flex-col gap-3">
      <ColorSwatches
        colors={colors}
        size={text(state, "size", "md") as never}
        padding={text(state, "padding", "none") as never}
        shape={text(state, "shape", "circle") as never}
        maxVisible={typeof state.maxVisible === "number" ? state.maxVisible : 5}
        expandOn={text(state, "expandOn", "click") as never}
        defaultExpanded={state.defaultExpanded === true}
        showNames={state.showNames === true}
        selectable={picking}
        value={picking ? tone : undefined}
        onSelect={picking ? choose : undefined}
      />
    </div>
  );

  return (
    <div className={`${STAGE_CLASS} flex w-full flex-col gap-3`}>
      <div
        {...{ [CHROME_ATTR]: "" }}
        className="flex flex-wrap items-center justify-between gap-2 rounded-t-lg border border-b-0 border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-800 dark:bg-neutral-900"
      >
        <span className={MONO}>Preview · theme palette</span>
        <span className="flex items-center gap-2">
          <Pill size="sm" variant="soft" tone="slate">
            {PRESET_LABEL[preset as SwatchPresetId]}
          </Pill>
          <Pill size="sm" variant="soft" tone={facts.open ? "emerald" : "slate"}>
            {facts.open ? "unfolded" : "folded"}
          </Pill>
        </span>
      </div>

      <div
        {...{ [FRAME_ATTR]: "" }}
        className="flex w-full flex-col gap-4 rounded-b-lg border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950"
      >
        <div className="flex flex-col gap-1">
          <span className={MONO}>{STRIP_CAPTION}</span>
          <h3 className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
            {HEADLINE}
          </h3>
        </div>

        <div {...{ [ROOT_ATTR]: "", ref: watched }} className="w-full">
          {language === "en" ? (
            strip
          ) : (
            <I18nProvider
              locales={{}}
              locale={language}
              detect={false}
              updateDocument={false}
            >
              {strip}
            </I18nProvider>
          )}
        </div>

        <ul
          {...{ [LOG_ATTR]: "" }}
          className="flex min-h-[72px] w-full flex-col gap-1 rounded-lg border border-dashed border-neutral-300 p-2 text-[11px] dark:border-neutral-700"
        >
          {events.length === 0 ? (
            <li className="font-mono text-neutral-400 dark:text-neutral-500">
              {LOG_EMPTY_TEXT}
            </li>
          ) : (
            events.map((line, index) => (
              <li
                key={`${index}:${line}`}
                className="font-mono text-neutral-500 dark:text-neutral-400"
              >
                {line}
              </li>
            ))
          )}
        </ul>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-500 dark:text-neutral-400">
          <span {...{ [REPORT_ATTR]: TONES_REPORT }}>{facts.tones} dots</span>
          <span {...{ [REPORT_ATTR]: LINE_REPORT }}>{facts.onLine} on the line</span>
          <span {...{ [REPORT_ATTR]: BEHIND_REPORT }}>{facts.behind} behind</span>
          <span {...{ [REPORT_ATTR]: CHIP_REPORT }}>
            chip: {facts.chip ?? "none"}
          </span>
          <span {...{ [REPORT_ATTR]: FOLD_REPORT }}>
            {facts.open ? "unfolded" : "folded"}
          </span>
          <span {...{ [REPORT_ATTR]: STOPS_REPORT }}>{facts.stops} tab stops</span>
          <span {...{ [REPORT_ATTR]: CHOSEN_REPORT }}>
            {facts.chosen ? `${facts.chosen} chosen` : "nothing chosen"}
          </span>
          <span {...{ [REPORT_ATTR]: LAST_REPORT }}>{events[events.length - 1] ?? ""}</span>
        </div>

        <p
          {...{ [CAPTION_ATTR]: "" }}
          className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400"
        >
          {captionOf(facts, preset as SwatchPresetId)}
        </p>
      </div>
    </div>
  );
}

/** The fold is mount state and so is the provider: those two need a real remount. */
function Keyed(props: PlaygroundPreviewProps) {
  const key = [
    presetOf(props.state),
    text(props.state, "language", "en"),
    props.state.defaultExpanded === true ? "open" : "shut",
    props.state.selectable === true ? "picker" : "strip",
  ].join(":");
  return <Stage key={key} {...props} />;
}

export default function ColorSwatchesPlayground() {
  const playground = usePlayground(swatchConfig);
  return (
    <Playground
      playground={playground}
      code={colorSwatchesCode}
      preview={Keyed}
      filename="SwatchesDemo.tsx"
      hint={hintFor}
    />
  );
}

export { SELECTORS };
