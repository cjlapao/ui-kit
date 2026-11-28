/**
 * The Breakdown Card playground.
 *
 * The card arrives in the scenario the page has always given it — the deck of
 * cloud spend in a centred column, the empty deck for the dash state — inside the
 * house frame: a chrome strip naming the deck and the surface, a headline, an
 * event log under the card and one line of caption written from what the DOM
 * actually holds.
 *
 * The stage never drives the card. The reader hovers the ring, presses the button,
 * flips the deck; the card computes its own shares and the stage only watches.
 * That is why the numbers under it are read out of the rendered card with a
 * MutationObserver rather than computed from the knobs: a caption that recited the
 * props would still be true if the component stopped honouring them — including
 * the one claim this page cares most about, that the donut is announced to a
 * reader as the chart's fallback name and nothing else.
 */
import { useEffect, useRef, useState } from "react";
import {
  BreakdownCard,
  I18nProvider,
  Pill,
  type ButtonVariant,
  type SurfaceCorner,
  type SurfacePadding,
  type SurfaceTone,
  type SurfaceVariant,
  type TrueColor,
} from "@cjlapao/ui-kit";
import {
  Playground,
  usePlayground,
  type PlaygroundPreviewProps,
  type PlaygroundState,
} from "../../shared/playground";
import {
  ctaLabelOf,
  ctaVariantOf,
  datasetOf,
  impliedCtaVariant,
  isOn,
  itemsOf,
  statsOf,
  text,
  toneOf,
  breakdownCardCode,
  breakdownConfig,
} from "./breakdownCardPlayground";
import {
  CAPTION_ATTR,
  captionOf,
  CHROME_ATTR,
  CTA_REPORT,
  DATASETS,
  DATASET_LABEL,
  DONUT_REPORT,
  EMPTY_FACTS,
  FRAME_ATTR,
  HEADLINE,
  LAST_REPORT,
  LOG_ATTR,
  LOG_EMPTY_TEXT,
  REPORT_ATTR,
  ROOT_ATTR,
  ROWS_REPORT,
  SELECTORS,
  SHARES_REPORT,
  SKELETON_REPORT,
  SLICES_REPORT,
  STAGE_CLASS,
  STAGE_HINT,
  STATS_REPORT,
  STOPS_REPORT,
  STRIP_CAPTION,
  TITLE_REPORT,
  stageFactsOf,
  type StageFacts,
} from "./breakdownCardFixture";

const MONO =
  "font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-500 dark:text-neutral-400";

/**
 * The sentence under the controls. Each branch states something the reader can
 * check on the screen in front of them, and none of them cites a file: the
 * snippet test holds this prose to that.
 */
export function hintFor(state: PlaygroundState): string {
  const deck = datasetOf(state);
  if (isOn(state, "loading")) {
    return "In flight: the heading is the only thing left for a reader to hear — the shape under it is the card's own skeleton, aria-hidden, drawn at the height the real content will take so nothing jumps when the numbers land.";
  }
  if (deck === "empty") {
    return "Nothing to divide: every share falls back to a dash rather than a division by zero, and the ring has no arc to draw. A total of 0 is a state this card supports, not a crash it survives.";
  }
  if (!isOn(state, "format")) {
    return "The rows now print the raw numbers. Only the text changed — the arcs, the shares and the centre total all come from the same values as before, which is the whole rule of displayValue.";
  }
  if (!isOn(state, "stats")) {
    return "No strip: the card is the ring and the rows only. The summary strip is the one place the caller writes a formatted answer by hand, so taking it away takes the caller's words with it.";
  }
  if (!isOn(state, "cta")) {
    return "No button, which means the card has no focusable content at all — nothing to Tab to. Everything on it is text and shapes.";
  }
  const pinned = ctaVariantOf(state);
  if (pinned !== null) {
    return `The CTA is pinned to “${pinned}”. Left to itself it would wear “${impliedCtaVariant(state)}”, because that is what the card's own surface hands a button.`;
  }
  if (text(state, "language", "en") !== "en") {
    return "The provider is set to another language and the card has not moved: it has no locale prop, and the two strings it owns — the centre readout and the part count — are literals, not keys.";
  }
  return STAGE_HINT;
}

/* ── the stage ────────────────────────────────────────────────────────────── */

function Stage({ state }: PlaygroundPreviewProps) {
  const deck = datasetOf(state);
  const items = itemsOf(state);
  const stats = statsOf(state);
  const cta = ctaLabelOf(state);
  const reporting = isOn(state, "report");
  const language = text(state, "language", "en");
  const pinned = ctaVariantOf(state);
  const corner = text(state, "corner", "auto");
  const watched = useRef<HTMLDivElement | null>(null);
  const [facts, setFacts] = useState<StageFacts>(EMPTY_FACTS);
  const [events, setEvents] = useState<string[]>([]);

  const write = useRef<(line: string) => void>(() => {});
  write.current = (line: string) => setEvents((prev) => [...prev.slice(-3), line]);

  // Read the card as the browser left it, after each mutation it makes itself.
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
        "class",
        "style",
        "aria-hidden",
        "aria-label",
        "aria-busy",
        "role",
        "tabindex",
        "disabled",
        "d",
        "transform",
      ],
    });
    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // The button is the card's only control, so the log is the only thing the
  // stage adds: the knob decides whether a press is also written down.
  const press = () => {
    if (!reporting || cta === "") return;
    write.current(`onCta → ${cta}`);
  };

  const card = (
    <div className="mx-auto w-full max-w-xl">
      <BreakdownCard
        title={text(state, "title", DATASETS[deck].title)}
        caption={typeof state["caption"] === "string" ? state["caption"] : ""}
        items={items}
        stats={stats}
        ctaLabel={cta}
        onCta={cta === "" ? undefined : press}
        loading={isOn(state, "loading")}
        ctaVariant={(pinned ?? undefined) as ButtonVariant | undefined}
        variant={text(state, "variant", "outlined") as SurfaceVariant}
        tone={toneOf(state) as SurfaceTone}
        padding={text(state, "padding", "md") as SurfacePadding}
        corner={corner === "auto" ? undefined : (corner as SurfaceCorner)}
        raisedSurface={isOn(state, "raisedSurface")}
      />
    </div>
  );

  return (
    <div className={`${STAGE_CLASS} flex w-full flex-col gap-3`}>
      <div
        {...{ [CHROME_ATTR]: "" }}
        className="flex flex-wrap items-center justify-between gap-2 rounded-t-lg border border-b-0 border-neutral-200 bg-neutral-50 px-3 py-2 dark:border-neutral-800 dark:bg-neutral-900"
      >
        <span className={MONO}>Preview · {DATASET_LABEL[deck]} deck</span>
        <span className="flex items-center gap-2">
          <Pill size="sm" variant="soft" tone="slate">
            {isOn(state, "format") ? "formatted rows" : "raw values"}
          </Pill>
          <Pill size="sm" variant="soft" tone="sky">
            {text(state, "variant", "outlined")}
          </Pill>
          {toneOf(state) !== "none" && (
            <Pill size="sm" variant="soft" tone={toneOf(state) as TrueColor}>
              {toneOf(state)}
            </Pill>
          )}
          {isOn(state, "loading") && (
            <Pill size="sm" variant="soft" tone="amber">
              in flight
            </Pill>
          )}
          {pinned !== null && (
            <Pill size="sm" variant="soft" tone="violet">
              CTA pinned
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
            card
          ) : (
            <I18nProvider
              locales={{}}
              locale={language}
              detect={false}
              updateDocument={false}
            >
              {card}
            </I18nProvider>
          )}
        </div>

        <ul
          {...{ [LOG_ATTR]: "" }}
          className="flex min-h-[52px] w-full flex-col gap-1 rounded-lg border border-dashed border-neutral-300 p-2 text-[11px] dark:border-neutral-700"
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
          <span {...{ [REPORT_ATTR]: TITLE_REPORT }}>{facts.title}</span>
          <span {...{ [REPORT_ATTR]: ROWS_REPORT }}>
            {facts.rows} {facts.rows === 1 ? "part" : "parts"}
          </span>
          <span {...{ [REPORT_ATTR]: SLICES_REPORT }}>{facts.slices} slices</span>
          <span {...{ [REPORT_ATTR]: DONUT_REPORT }}>
            ring: {facts.donut ?? "none"}
          </span>
          <span {...{ [REPORT_ATTR]: SHARES_REPORT }}>
            shares {facts.shares || "—"}
          </span>
          <span {...{ [REPORT_ATTR]: STATS_REPORT }}>{facts.stats} stats</span>
          <span {...{ [REPORT_ATTR]: CTA_REPORT }}>
            {facts.cta ? `“${facts.cta}”` : "no button"}
          </span>
          <span {...{ [REPORT_ATTR]: STOPS_REPORT }}>{facts.stops} tab stops</span>
          <span {...{ [REPORT_ATTR]: SKELETON_REPORT }}>
            {facts.skeleton ? `${facts.skeletonRows} skeleton rows` : "no skeleton"}
          </span>
          <span {...{ [REPORT_ATTR]: LAST_REPORT }}>
            {events[events.length - 1] ?? ""}
          </span>
        </div>

        <p
          {...{ [CAPTION_ATTR]: "" }}
          className="text-xs leading-relaxed text-neutral-500 dark:text-neutral-400"
        >
          {captionOf(facts, deck)}
        </p>
      </div>
    </div>
  );
}

export default function BreakdownCardPlayground() {
  const playground = usePlayground(breakdownConfig);
  return (
    <Playground
      playground={playground}
      code={breakdownCardCode}
      preview={Stage}
      filename="BreakdownCardDemo.tsx"
      hint={hintFor}
    />
  );
}

export { SELECTORS };
