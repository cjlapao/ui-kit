/**
 * The Custom Color Swatches playground.
 *
 * The row arrives in the scenario the page gave it — the mono CustomColorSwatches
 * caption over a picker that reports what it holds — inside the house frame: a
 * chrome strip naming the mode and the palette, a headline, an event log under the
 * row and one line of caption written from what the DOM actually holds.
 *
 * The stage never drives the component beyond handing it its value, which is what
 * a controlled picker demands anyway. The reader clicks a swatch, long-presses a
 * saved pill, opens the OS picker through one of the hidden colour inputs; the row
 * keeps its own fold, popover and saved list, and the stage only watches. That is
 * why the numbers under it are read out of the rendered row with a MutationObserver
 * rather than computed from the knobs: a caption that recited the props would still
 * be true if the component stopped honouring them.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import {
  CustomColorSwatches,
  I18nProvider,
  Pill,
  type ControlSize,
  type SwatchColor,
  type SwatchDualValue,
  type TrueColor,
} from "@cjlapao/ui-kit";
import {
  Playground,
  usePlayground,
  type PlaygroundPreviewProps,
  type PlaygroundState,
} from "../../shared/playground";
import {
  arrivesOf,
  colorsOf,
  customSwatchConfig,
  customSwatchesCode,
  isOn,
  maxVisibleOf,
  modeOf,
  paletteOf,
  text,
} from "./customColorSwatchesPlayground";
import {
  ARRIVES_CUSTOM_HEX,
  ARRIVES_TONE,
  ARRIVES_TONE_HEX,
  CAPTION_ATTR,
  captionOf,
  CHOSEN_REPORT,
  CHIP_REPORT,
  CHROME_ATTR,
  CUSTOMS_REPORT,
  EMPTY_FACTS,
  EXTRAS,
  FOLD_REPORT,
  FRAME_ATTR,
  HEADLINE,
  HIDDEN_REPORT,
  INPUTS_REPORT,
  LAST_REPORT,
  LOG_ATTR,
  LOG_EMPTY_TEXT,
  PALETTE_LABEL,
  REPORT_ATTR,
  ROOT_ATTR,
  SEED_HEX,
  SELECTORS,
  STAGE_CLASS,
  STAGE_HINT,
  STORAGE_PREFIX,
  STOPS_REPORT,
  STRIP_CAPTION,
  SWATCHES_REPORT,
  stageFactsOf,
  type StageFacts,
} from "./customColorSwatchesFixture";

const MONO =
  "font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400";

/** The value a freshly mounted row starts holding, in its mode's own shape. */
export function seededPick(
  state: PlaygroundState,
): SwatchColor | SwatchDualValue | null {
  const arrives = arrivesOf(state);
  if (arrives === "nothing") return null;
  const hex = arrives === "custom" ? ARRIVES_CUSTOM_HEX : ARRIVES_TONE_HEX;
  const tone: SwatchColor["tone"] = arrives === "custom" ? "custom" : ARRIVES_TONE;
  const border: SwatchColor = { tone, hex };
  return modeOf(state) === "dual"
    ? { border, text: { mode: "auto" } }
    : border;
}

/**
 * The sentence under the controls. Each branch states something the reader can
 * check on the screen in front of them, and none of them cites a file: the
 * snippet test holds this prose to that.
 */
export function hintFor(state: PlaygroundState): string {
  if (modeOf(state) === "dual") {
    return "Dual mode paints each colour as a pill wearing its own hex, in an ink the kit computes. Click the chosen pill again and the text-colour popover opens — Escape closes it and hands focus back to the pill, the one key binding this row has.";
  }
  if (isOn(state, "extras")) {
    return "The three brand colours are merged after the palette and never persisted: they dedupe against the palette by the hex each actually paints, so a brand colour the theme already carries never shows twice.";
  }
  if (isOn(state, "persist")) {
    return "With a storage key the saved list is read once per mount and written on every save, edit and removal. Reload the page and the pills are still there — that is the whole of what the key buys.";
  }
  if (maxVisibleOf(state) !== null && text(state, "expandOn", "click") === "hover") {
    return 'expandOn="hover" opens on pointer enter and folds a second after the pointer leaves. It is a pointer-only route: the chip under the row is still the keyboard\'s way in, and focusing a swatch does not fire pointerenter.';
  }
  if (text(state, "language", "en") !== "en") {
    return "The provider is set to another language and the row has not moved: it has no locale prop and its strings — the group name, the chip's three labels, every aria-label — are literals in the component, not keys.";
  }
  if (isOn(state, "disabled")) {
    return "Nothing answers, and the group reads aria-disabled; the swatches stay in the aural row with their names, which is what a disabled control owes a reader.";
  }
  return STAGE_HINT;
}

/* ── the stage ────────────────────────────────────────────────────────────── */

type StageProps = PlaygroundPreviewProps & {
  /** Held above the remount boundary: a knob the component reads once must not
   *  cost the reader the colour they had just picked. */
  pick: SwatchColor | SwatchDualValue | null;
  onPick: (next: SwatchColor | SwatchDualValue | null) => void;
};

function Stage({ state, pick, onPick }: StageProps) {
  const mode = modeOf(state);
  const palette = paletteOf(state);
  const colors = colorsOf(state) as readonly TrueColor[] | undefined;
  const dual = mode === "dual";
  const reporting = isOn(state, "report");
  const observing = isOn(state, "observe");
  const persisting = isOn(state, "persist");
  const withExtras = isOn(state, "extras");
  const disabled = isOn(state, "disabled");
  const language = text(state, "language", "en");
  const maxVisible = maxVisibleOf(state);
  const watched = useRef<HTMLDivElement | null>(null);
  const [facts, setFacts] = useState<StageFacts>(EMPTY_FACTS);
  const [events, setEvents] = useState<string[]>([]);
  const [kept, setKept] = useState<string[]>([]);

  const write = useRef<(line: string) => void>(() => {});
  write.current = (line: string) => setEvents((prev) => [...prev.slice(-4), line]);

  // Read the row as the browser left it, after each mutation it makes itself.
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
      attributeFilter: [
        "style",
        "data-expanded",
        "aria-pressed",
        "aria-expanded",
        "aria-hidden",
        "aria-label",
        "inert",
        "tabindex",
        "class",
        "disabled",
        "aria-disabled",
      ],
    });
    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // The row is controlled here, so the value has to move whatever the log is
  // set to: the knob decides whether a pick is also written down.
  const choose = useCallback(
    (next: SwatchColor | SwatchDualValue | null) => {
      onPick(next);
      if (!reporting) return;
      const spoken =
        next === null
          ? "none"
          : dual
            ? (next as SwatchDualValue).border.tone
            : (next as SwatchColor).tone;
      write.current(`onChange → ${spoken}`);
    },
    [reporting, dual, onPick],
  );

  const observe = useCallback((hexes: string[]) => {
    setKept(hexes);
    write.current(`saved → ${hexes.length === 0 ? "nothing" : hexes.join(", ")}`);
  }, []);

  const row = (
    <div className="flex w-full flex-col gap-3">
      <CustomColorSwatches
        mode={mode}
        colors={colors}
        size={text(state, "size", "md") as ControlSize}
        extraColors={withExtras ? EXTRAS : undefined}
        disabled={disabled}
        value={pick}
        onChange={choose}
        defaultCustomHex={text(state, "seed", SEED_HEX)}
        storageKey={persisting ? "playground" : undefined}
        storagePrefix={persisting ? text(state, "namespace", STORAGE_PREFIX) : undefined}
        onCustomColorsChange={observing ? observe : undefined}
        maxVisible={maxVisible ?? undefined}
        expandOn={text(state, "expandOn", "click") as "click" | "hover"}
        defaultExpanded={isOn(state, "defaultExpanded")}
      />
    </div>
  );

  return (
    <div className={`${STAGE_CLASS} flex w-full flex-col gap-3`}>
      <div
        {...{ [CHROME_ATTR]: "" }}
        className="flex flex-wrap items-center justify-between gap-2 rounded-t-lg border border-b-0 border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-800 dark:bg-neutral-900"
      >
        <span className={MONO}>
          Preview · {dual ? "dual pills" : "single pick"}
        </span>
        <span className="flex items-center gap-2">
          <Pill size="sm" variant="soft" tone="slate">
            {PALETTE_LABEL[palette]}
          </Pill>
          {withExtras && (
            <Pill size="sm" variant="soft" tone="amber">
              brand colours
            </Pill>
          )}
          {persisting && (
            <Pill size="sm" variant="soft" tone="sky">
              keeps saves
            </Pill>
          )}
          {observing && (
            <Pill size="sm" variant="soft" tone="violet">
              {kept.length} watched
            </Pill>
          )}
          {facts.chip && (
            <Pill size="sm" variant="soft" tone={facts.open ? "emerald" : "slate"}>
              {facts.open ? "unfolded" : "folded"}
            </Pill>
          )}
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
            row
          ) : (
            <I18nProvider
              locales={{}}
              locale={language}
              detect={false}
              updateDocument={false}
            >
              {row}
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
          <span {...{ [REPORT_ATTR]: SWATCHES_REPORT }}>
            {facts.swatches} swatches
          </span>
          <span {...{ [REPORT_ATTR]: HIDDEN_REPORT }}>{facts.hidden} folded</span>
          <span {...{ [REPORT_ATTR]: CHIP_REPORT }}>
            chip: {facts.chip ?? "none"}
          </span>
          <span {...{ [REPORT_ATTR]: FOLD_REPORT }}>
            {facts.open ? "unfolded" : "folded"}
          </span>
          <span {...{ [REPORT_ATTR]: CHOSEN_REPORT }}>
            {facts.chosen ? `${facts.chosen} chosen` : "nothing chosen"}
          </span>
          <span {...{ [REPORT_ATTR]: CUSTOMS_REPORT }}>
            {facts.customs} custom pills
          </span>
          <span {...{ [REPORT_ATTR]: STOPS_REPORT }}>{facts.stops} tab stops</span>
          <span {...{ [REPORT_ATTR]: INPUTS_REPORT }}>
            {facts.inputs} native inputs
          </span>
          <span {...{ [REPORT_ATTR]: LAST_REPORT }}>
            {events[events.length - 1] ?? ""}
          </span>
        </div>

        <p
          {...{ [CAPTION_ATTR]: "" }}
          className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400"
        >
          {captionOf(facts, palette)}
        </p>
      </div>
    </div>
  );
}

/**
 * The value lives above the remount boundary. `defaultCustomHex`, `storageKey`,
 * `storagePrefix` and `defaultExpanded` are read once per mount — the component
 * keeps them in `useState` — so changing one has to remount the row for the knob
 * to mean anything. It must not also cost the reader the colour on screen, which
 * is why the pick is held here and handed down.
 */
function Keyed(props: PlaygroundPreviewProps) {
  const { state } = props;
  const seeding = [modeOf(state), arrivesOf(state)].join(":");
  const [lastSeed, setLastSeed] = useState(seeding);
  const [pick, setPick] = useState<SwatchColor | SwatchDualValue | null>(() =>
    seededPick(state),
  );
  if (seeding !== lastSeed) {
    setLastSeed(seeding);
    setPick(seededPick(state));
  }
  const mounted = [
    text(state, "language", "en"),
    isOn(state, "defaultExpanded") ? "unfolded" : "folded",
    isOn(state, "persist") ? "kept" : "memory",
    text(state, "namespace", STORAGE_PREFIX),
    text(state, "seed", SEED_HEX),
  ].join(":");
  return <Stage key={mounted} {...props} pick={pick} onPick={setPick} />;
}

export default function CustomColorSwatchesPlayground() {
  const playground = usePlayground(customSwatchConfig);
  return (
    <Playground
      playground={playground}
      code={customSwatchesCode}
      preview={Keyed}
      filename="SwatchesDemo.tsx"
      hint={hintFor}
    />
  );
}

export { SELECTORS };
