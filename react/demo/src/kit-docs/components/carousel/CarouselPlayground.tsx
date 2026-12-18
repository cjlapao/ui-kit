/**
 * The Carousel preview: the carousel under test, inside the app that would ship it.
 *
 * The frame is a release-notes strip and the carousel is its hero. The strip has
 * the app's own controls: Back and Forward press the carousel's *real* navigator
 * buttons, the page buttons stand in for an app that owns `page`, one button
 * synthesises the touch pointer pair the component asks for, and "Start over"
 * remounts it — the only way back from a carousel that autoplayed once and was
 * then touched by hand, because that pause is never lifted.
 *
 * Under the frame, a report read out of the rendered carousel rather than off the
 * knobs: which dot holds the tab stop, whether the track is a live region, how
 * many clone divs it is carrying and how far the track has been shifted.
 */
import { useEffect, useRef, useState } from "react";
import { Carousel } from "@cjlapao/ui-kit";
import type { CarouselOrientation, TrueColor } from "@cjlapao/ui-kit";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundPreviewProps } from "../../shared/playground";
import {
  CAPTION_ATTR,
  CAROUSEL_ATTR,
  CHROME_ATTR,
  CHROME_CAPTION,
  CHROME_NEXT,
  CHROME_PREV,
  CHROME_RESET,
  CHROME_SWIPE,
  CLONES_REPORT,
  DOTS_REPORT,
  EMPTY_FACTS,
  ERROR_MESSAGE,
  ERROR_STATE_TEXT,
  FRAME_ATTR,
  GROUPS_REPORT,
  HEADLINE,
  LIST_CAPTION,
  LIVE_REPORT,
  LOADING_STATE_TEXT,
  LOG_REPORT,
  NAV_REPORT,
  NEXT_ATTR,
  PAGE_REPORT,
  PREV_ATTR,
  RESET_ATTR,
  ROOT_ATTR,
  SELECTORS,
  SHIFT_REPORT,
  SLIDE_ATTR,
  SLIDES,
  SLIDE_KICKER,
  STAGE_CLASS,
  STAGE_HINT,
  STATE_REPORT,
  STRIP_CAPTION,
  SUBHEAD,
  SWIPE_ATTR,
  captionOf,
  stageFactsOf,
  type StageFacts,
} from "./carouselFixture";
import {
  CAROUSEL_CONFIG,
  autoplayOf,
  branchOf,
  carouselCode,
  hintFor,
  numScrollOf,
  pageFacts,
  pageOf,
  slidesOf,
  textOf,
  visibleOf,
} from "./carouselPlayground";

/** Everything a knob or a navigation can move on this component. */
const WATCHED = [
  "aria-current",
  "aria-hidden",
  "aria-live",
  "aria-busy",
  "aria-label",
  "data-carousel-active",
  "data-orientation",
  "data-color",
  "data-circular",
  "disabled",
  "tabindex",
  "style",
  "class",
];

const SWIPE_START = 240;

/**
 * The two pointer events the component reads. It ignores anything whose
 * `pointerType` is not `touch`, so this says touch — a mouse drag would never
 * start a swipe, which is the point of the branch.
 */
function swipe(viewport: HTMLElement | null, vertical: boolean): void {
  if (!viewport) return;
  const build = (type: string, along: number) => {
    const touch = {
      bubbles: true,
      cancelable: true,
      pointerId: 7,
      pointerType: "touch",
      clientX: vertical ? 40 : along,
      clientY: vertical ? along : 40,
    };
    /*
     * `pointerType` is a getter on a real `PointerEvent`, so the four fields the
     * component reads have to go into the initialiser — assigning them afterwards
     * is a silent no-op in a browser and a thrown error in jsdom.
     */
    return typeof window.PointerEvent === "function"
      ? new window.PointerEvent(type, touch)
      : new window.Event(type, touch);
  };
  // Forward is a leftward swipe horizontally and a downward one vertically.
  const travel = vertical ? SWIPE_START + 60 : SWIPE_START - 60;
  viewport.dispatchEvent(build("pointerdown", SWIPE_START));
  viewport.dispatchEvent(build("pointerup", travel));
}

function reportLine(attribute: string, value: string) {
  return (
    <li
      className="font-mono text-[10px] leading-relaxed text-neutral-500 dark:text-neutral-400"
      {...{ [attribute]: value }}
    >
      {value}
    </li>
  );
}

function Stage({ state }: PlaygroundPreviewProps) {
  const scope = useRef<HTMLDivElement | null>(null);
  const [facts, setFacts] = useState<StageFacts>(EMPTY_FACTS);
  const [appPage, setAppPage] = useState(0);
  const [lastChange, setLastChange] = useState<number | null>(null);
  const [runKey, setRunKey] = useState(0);

  const branch = branchOf(state);
  const slides = slidesOf(state);
  const numVisible = visibleOf(state);
  const numScroll = numScrollOf(state);
  const autoplay = autoplayOf(state);
  const vertical = textOf(state, "orientation", "horizontal") === "vertical";
  const owned = pageOf(state);
  const shape = pageFacts(state);

  useEffect(() => {
    setAppPage(Math.min(owned ?? 0, Math.max(0, shape.pages - 1)));
    setLastChange(null);
  }, [owned, runKey, shape.pages]);

  useEffect(() => {
    const node = scope.current;
    if (!node) return;
    let frame = 0;
    const read = () => setFacts(stageFactsOf(node));
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(read);
    };
    read();
    const observer = new MutationObserver(schedule);
    observer.observe(node, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: WATCHED,
    });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [state, runKey]);

  /** The navigator buttons, in DOM order, excluding the dots. */
  const navigators = () => {
    const carousel = scope.current?.querySelector(`[${CAROUSEL_ATTR}]`);
    const buttons = carousel?.querySelectorAll<HTMLButtonElement>("button[aria-label]");
    return Array.from(buttons ?? []).filter((button) => !button.closest("ul"));
  };

  const press = (side: "prev" | "next") => {
    const button = navigators()[side === "prev" ? 0 : 1];
    button?.dispatchEvent(new MouseEvent("click", { bubbles: true }));
  };

  const swipeTheTrack = () => {
    const carousel = scope.current?.querySelector(`[${CAROUSEL_ATTR}]`);
    const track = carousel?.querySelector<HTMLElement>("[aria-live]");
    swipe(track?.parentElement ?? null, vertical);
  };

  const items = branch === "empty" ? [] : SLIDES.slice(0, slides);

  return (
    <div className={STAGE_CLASS} {...{ [ROOT_ATTR]: "" }} ref={scope}>
      <div
        className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-gradient-to-br from-sky-100 via-neutral-50 to-emerald-100 p-4 dark:border-neutral-700 dark:from-neutral-900 dark:via-neutral-900 dark:to-neutral-800"
        {...{ [FRAME_ATTR]: "" }}
      >
        <div
          className="mb-3 flex flex-wrap items-end justify-between gap-3"
          {...{ [CHROME_ATTR]: "" }}
        >
          <div>
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-sky-700 dark:text-sky-300">
              {STRIP_CAPTION}
            </p>
            <h3 className="text-sm text-neutral-900 dark:text-neutral-100">{HEADLINE}</h3>
            <p className="text-[11px] text-neutral-500 dark:text-neutral-400">{SUBHEAD}</p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => press("prev")}
              className="rounded-md border border-neutral-300 bg-white/80 px-2 py-1 text-[11px] text-neutral-700 disabled:opacity-40 dark:border-neutral-600 dark:bg-neutral-800/80 dark:text-neutral-200"
              {...{ [PREV_ATTR]: "" }}
            >
              {CHROME_PREV}
            </button>
            <button
              type="button"
              onClick={() => press("next")}
              className="rounded-md border border-neutral-300 bg-white/80 px-2 py-1 text-[11px] text-neutral-700 disabled:opacity-40 dark:border-neutral-600 dark:bg-neutral-800/80 dark:text-neutral-200"
              {...{ [NEXT_ATTR]: "" }}
            >
              {CHROME_NEXT}
            </button>
            <button
              type="button"
              onClick={swipeTheTrack}
              className="rounded-md border border-neutral-300 bg-white/80 px-2 py-1 text-[11px] text-neutral-700 disabled:opacity-40 dark:border-neutral-600 dark:bg-neutral-800/80 dark:text-neutral-200"
              {...{ [SWIPE_ATTR]: "" }}
            >
              {CHROME_SWIPE}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunKey((current) => current + 1);
                setAppPage(0);
                setLastChange(null);
              }}
              className="rounded-md border border-dashed border-neutral-400 px-2 py-1 text-[11px] text-neutral-600 dark:border-neutral-500 dark:text-neutral-300"
              {...{ [RESET_ATTR]: "" }}
            >
              {CHROME_RESET}
            </button>
          </div>
        </div>

        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <Carousel
              key={`${runKey}-${String(state.defaultPage ?? "0")}`}
              items={items}
              renderItem={(note) => (
                <figure
                  className="h-full rounded-xl border border-neutral-200/80 bg-white/80 p-3 dark:border-neutral-700 dark:bg-neutral-800/70"
                  {...{ [SLIDE_ATTR]: "" }}
                >
                  <figcaption className="text-[10px] uppercase tracking-[0.18em] text-neutral-400">
                    {SLIDE_KICKER}
                  </figcaption>
                  <p className="mt-1 text-sm text-neutral-900 dark:text-neutral-100">
                    {note.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-neutral-500 dark:text-neutral-400">
                    {note.body}
                  </p>
                  <p className="mt-2 font-mono text-[10px] text-neutral-400">{note.image}</p>
                </figure>
              )}
              numVisible={numVisible}
              numScroll={numScroll}
              page={owned === null ? undefined : appPage}
              defaultPage={owned === null ? Number(state.defaultPage ?? 0) : undefined}
              orientation={textOf(state, "orientation", "horizontal") as CarouselOrientation}
              color={textOf(state, "color", "blue") as TrueColor}
              circular={state.circular === true}
              autoplayInterval={autoplay}
              showNavigators={state.showNavigators !== false}
              showIndicators={state.showIndicators !== false}
              gap={Number(state.gap ?? 8)}
              viewportHeight={
                vertical ? textOf(state, "viewportHeight", "300px") : undefined
              }
              ariaLabel={textOf(state, "ariaLabel", "Carousel")}
              prevLabel={textOf(state, "prevLabel", "Previous page")}
              nextLabel={textOf(state, "nextLabel", "Next page")}
              header={
                state.header === true ? (
                  <p className="text-[10px] uppercase tracking-[0.18em] text-neutral-500">
                    {LIST_CAPTION}
                  </p>
                ) : undefined
              }
              footer={
                state.footer === true ? (
                  <p className="text-[11px] text-neutral-500">Eight notes, released together.</p>
                ) : undefined
              }
              loading={branch === "loading"}
              loadingState={
                branch === "loading" && state.loadingState === true ? (
                  <p className="p-8 text-center text-sm text-neutral-500">
                    {LOADING_STATE_TEXT}
                  </p>
                ) : undefined
              }
              error={
                branch === "error-string"
                  ? ERROR_MESSAGE
                  : branch === "error-node"
                    ? <p className="p-8 text-center text-sm text-neutral-500">{ERROR_MESSAGE}</p>
                    : undefined
              }
              errorState={
                branch.startsWith("error") && state.errorState === true ? (
                  <p className="p-8 text-center text-sm text-neutral-500">{ERROR_STATE_TEXT}</p>
                ) : undefined
              }
              emptyMessage={textOf(state, "emptyMessage", "No items to display.")}
              onPageChange={(next) => setLastChange(next)}
              {...{ [CAROUSEL_ATTR]: "" }}
            />
          </div>

          <div className="flex w-28 shrink-0 flex-col gap-1">
            <span className="text-[10px] uppercase tracking-[0.16em] text-neutral-400">
              {CHROME_CAPTION}
            </span>
            {[0, 1, 2].map((candidate) => (
              <button
                key={candidate}
                type="button"
                disabled={owned === null || candidate >= shape.pages}
                onClick={() => setAppPage(candidate)}
                aria-pressed={owned !== null && appPage === candidate}
                className="rounded-md border border-neutral-300 bg-white/80 px-2 py-1 text-left text-[11px] text-neutral-700 disabled:opacity-40 dark:border-neutral-600 dark:bg-neutral-800/80 dark:text-neutral-200"
              >
                page {candidate + 1}
              </button>
            ))}
          </div>
        </div>
      </div>

      <p
        className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300"
        {...{ [CAPTION_ATTR]: "" }}
      >
        {captionOf(facts, {
          branch,
          autoplay: autoplay > 0,
          circular: state.circular === true,
        })}
      </p>

      <ul className="flex flex-col gap-0.5">
        {reportLine(
          PAGE_REPORT,
          owned === null
            ? facts.dotCurrent >= 0
              ? `uncontrolled — page ${facts.dotCurrent + 1} of ${facts.dots}`
              : `uncontrolled — ${facts.dots} pages, none marked current`
            : `controlled — the app is on page ${appPage + 1}${
                lastChange === null ? "" : `, and the carousel last reported page ${lastChange + 1}`
              }`,
        )}
        {reportLine(
          LOG_REPORT,
          `onPageChange: ${lastChange === null ? "nothing yet" : `page ${lastChange + 1}`}`,
        )}
        {reportLine(LIVE_REPORT, `track aria-live=${facts.live || "absent"}`)}
        {reportLine(
          DOTS_REPORT,
          facts.listLabel === ""
            ? "no indicator list at all"
            : facts.dots === 0
              ? `an empty list named “${facts.listLabel}” — there are no pages to indicate`
              : `${facts.dots} dots in a list named “${facts.listLabel}”, tab stop on #${
                  facts.dotStop + 1
                }, aria-current on #${facts.dotCurrent + 1}`,
        )}
        {reportLine(
          GROUPS_REPORT,
          facts.groups === 0
            ? "no slides in the track"
            : `${facts.groups} groups, ${facts.active} active, ${facts.groupsHidden} aria-hidden, first named “${facts.firstGroupLabel}”`,
        )}
        {reportLine(
          CLONES_REPORT,
          facts.clones === 0
            ? "no clones in the track"
            : `${facts.clones} clone divs, ${facts.trackChildren} children in the track for ${facts.groups} slides`,
        )}
        {reportLine(
          NAV_REPORT,
          `${facts.prevLabel || "no previous"} / ${facts.nextLabel || "no next"} — ${
            facts.prevDisabled || "previous live"
          }, ${facts.nextDisabled || "next live"}`,
        )}
        {reportLine(SHIFT_REPORT, `track transform: ${facts.transform || "none"}`)}
        {reportLine(
          STATE_REPORT,
          facts.skeleton > 0
            ? `${facts.skeleton} skeleton blocks, aria-busy=${facts.busy || "absent"}`
            : facts.state
              ? `replacement branch says “${facts.state}”`
              : `region named “${facts.region}”, data-orientation=${facts.orientation}, data-color=${facts.color}, data-circular=${facts.circular || "absent"}`,
        )}
      </ul>

      <p className="text-[11px] leading-relaxed text-neutral-400 dark:text-neutral-500">
        {STAGE_HINT}
      </p>
    </div>
  );
}

export default function CarouselPlayground() {
  const playground = usePlayground(CAROUSEL_CONFIG);
  return (
    <Playground
      playground={playground}
      code={carouselCode}
      preview={Stage}
      filename="ReleaseTour.tsx"
      hint={hintFor}
    />
  );
}

export { SELECTORS };
