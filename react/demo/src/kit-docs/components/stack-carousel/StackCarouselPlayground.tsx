/**
 * The Stack Carousel preview: the deck under test, inside the app that would ship it.
 *
 * The frame is a sprint review panel and the deck is its content. The panel has
 * the app's own controls: the buttons that put a card in front stand in for an
 * app that owns `activeIndex` — they are inert when the deck owns it, because an
 * app that does not hold the index cannot move it — the consumer expand button is
 * the legacy page's own control, disabled unless the app owns the expansion, and
 * two buttons synthesise the wheel and touch events the component listens for.
 * "Start over" remounts the deck, which is the only way back to a fresh read of
 * `defaultActiveIndex` and `defaultExpanded`, both of which are one-shot seeds.
 *
 * Under the frame, a report read out of the rendered deck rather than off the
 * knobs: the component's own status line, the ranks on the mounted cards, how many
 * of them are inert, what the live region says it is, and whether the gestures the
 * app dispatched actually moved anything.
 */
import { useEffect, useRef, useState } from "react";
import { StackCarousel } from "@cjlapao/ui-kit";
import type { PanelProps, SurfaceTone, SurfaceTransparency } from "@cjlapao/ui-kit";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundPreviewProps } from "../../shared/playground";
import {
  ACTIVE_REPORT,
  CAPTION_ATTR,
  CHROME_ATTR,
  CHROME_CAPTION,
  CHROME_EXPAND,
  CHROME_JUMP,
  CHROME_RESET,
  CHROME_SWIPE_DOWN,
  CHROME_SWIPE_UP,
  CHROME_WHEEL_DOWN,
  CHROME_WHEEL_UP,
  DECK,
  DECK_ATTR,
  DeckCard,
  type DeckTask,
  EXPAND_ATTR,
  EMPTY_FACTS,
  EMPTY_STATE_CUSTOM,
  COLLAPSE_LABEL_DEFAULT,
  EXPAND_LABEL_DEFAULT,
  FACT_ATTR,
  FRAME_ATTR,
  GESTURE_REPORT,
  HEADLINE,
  INERT_REPORT,
  JUMP_ATTR,
  LIVE_REPORT,
  NAVS_REPORT,
  NEXT_LABEL_DEFAULT,
  PEEK_REPORT,
  PREV_LABEL_DEFAULT,
  RANKS_REPORT,
  REGION_LABEL_DEFAULT,
  REGION_REPORT,
  RESET_ATTR,
  ROOT_ATTR,
  SELECTORS,
  STAGE_CLASS,
  STAGE_HINT,
  STATE_REPORT,
  STRIP_CAPTION,
  SUBHEAD,
  SWIPE_ATTR,
  WHEEL_ATTR,
  captionOf,
  stageFactsOf,
  type StageFacts,
} from "./stackCarouselFixture";
import {
  STACK_CONFIG,
  activeOf,
  defaultActiveOf,
  expandedKnobOf,
  hintFor,
  layersOf,
  stackCode,
  stackFacts,
  textOf,
} from "./stackCarouselPlayground";

/** Everything a knob, a navigation or a gesture can move on this component. */
const WATCHED = [
  "aria-hidden",
  "aria-live",
  "aria-atomic",
  "aria-label",
  "aria-roledescription",
  "data-stack-rank",
  "data-expanded",
  "inert",
  "disabled",
  "tabindex",
  "style",
  "class",
];

const TOUCH_START_Y = 200;
const TOUCH_TRAVEL = 100;

/**
 * The three touch events a swipe is made of. jsdom has no `TouchEvent`, and the
 * two lists the component reads are not in the `Event` initialiser, so they are
 * defined on the event itself — which is also how a real `TouchList` arrives.
 */
function swipe(deck: HTMLElement | null, fingerUp: boolean): void {
  if (!deck) return;
  const endY = fingerUp ? TOUCH_START_Y - TOUCH_TRAVEL : TOUCH_START_Y + TOUCH_TRAVEL;
  const build = (type: string, y: number, ending: boolean) => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    const point = { clientX: 40, clientY: y };
    Object.defineProperty(event, "touches", { value: ending ? [] : [point] });
    Object.defineProperty(event, "changedTouches", { value: ending ? [point] : [] });
    return event;
  };
  deck.dispatchEvent(build("touchstart", TOUCH_START_Y, false));
  deck.dispatchEvent(build("touchmove", endY, false));
  deck.dispatchEvent(build("touchend", endY, true));
}

/** One wheel notch. The component accumulates deltas, so this is one whole event. */
function wheel(deck: HTMLElement | null, deltaY: number): boolean {
  if (!deck) return false;
  const event = new window.WheelEvent("wheel", {
    bubbles: true,
    cancelable: true,
    deltaY,
    deltaMode: 0,
  });
  deck.dispatchEvent(event);
  return event.defaultPrevented;
}

function reportLine(id: string, value: string) {
  return (
    <li
      className="font-mono text-[10px] leading-relaxed text-neutral-500 dark:text-neutral-400"
      {...{ [FACT_ATTR]: id }}
    >
      {value}
    </li>
  );
}

function Stage({ state }: PlaygroundPreviewProps) {
  const scope = useRef<HTMLDivElement | null>(null);
  const [facts, setFacts] = useState<StageFacts>(EMPTY_FACTS);
  const [appIndex, setAppIndex] = useState(0);
  const [appOpen, setAppOpen] = useState(false);
  const [seen, setSeen] = useState<number | null>(null);
  const [gestures, setGestures] = useState({ wheel: 0, touch: 0, changes: 0, prevented: "—" });
  const [runKey, setRunKey] = useState(0);

  const ownedIndex = activeOf(state);
  const expansion = expandedKnobOf(state);
  const expandable = state.expandable !== false;
  const facts_ = stackFacts(state);
  const drawing = state.renderItem !== false;
  const tasks = DECK.slice(0, facts_.items);
  /* With renderItem off the items have to render themselves, so they are strings. */
  const items: (DeckTask | string)[] = drawing ? tasks : tasks.map((task) => task.title);
  const transparency = textOf(state, "transparency", "omit");

  const renderCard = (item: DeckTask | string) =>
    typeof item === "string" ? item : <DeckCard task={item} holdsInput={state.holdsInput === true} />;

  /* Where the deck says it is, read out of its own status line. */
  const statusNumbers = /(\d+)\s*\/\s*(\d+)\s*$/.exec(facts.status);
  const liveIndex = statusNumbers ? Number(statusNumbers[1]) - 1 : facts_.index;

  useEffect(() => {
    setAppIndex(Math.min(ownedIndex ?? 0, Math.max(0, facts_.items - 1)));
    setAppOpen(expansion === true);
    setSeen(null);
    setGestures({ wheel: 0, touch: 0, changes: 0, prevented: "—" });
  }, [ownedIndex, expansion, runKey, facts_.items]);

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

  const deckElement = () => scope.current?.querySelector<HTMLElement>(`[${DECK_ATTR}] [data-stack-carousel-track]`);

  const reportChange = (next: number) => {
    setSeen(next);
    setGestures((current) => ({ ...current, changes: current.changes + 1 }));
    if (ownedIndex !== null) setAppIndex(next);
  };

  const startOver = () => {
    setRunKey((current) => current + 1);
    setAppIndex(0);
    setSeen(null);
    setGestures({ wheel: 0, touch: 0, changes: 0, prevented: "—" });
  };

  const button =
    "rounded-md border border-neutral-300 bg-white/80 px-2 py-1 text-[11px] text-neutral-700 disabled:opacity-40 dark:border-neutral-600 dark:bg-neutral-800/80 dark:text-neutral-200";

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
              disabled={!expandable || expansion === null}
              onClick={() => setAppOpen((current) => !current)}
              aria-expanded={expansion === null ? facts_.expanded : appOpen}
              className={button}
              {...{ [EXPAND_ATTR]: "" }}
            >
              {CHROME_EXPAND}
            </button>
            <button
              type="button"
              onClick={() => {
                const prevented = wheel(deckElement() ?? null, -120);
                setGestures((current) => ({
                  ...current,
                  wheel: current.wheel + 1,
                  prevented: prevented ? "yes" : "no",
                }));
              }}
              className={button}
              {...{ [WHEEL_ATTR]: "up" }}
            >
              {CHROME_WHEEL_UP}
            </button>
            <button
              type="button"
              onClick={() => {
                const prevented = wheel(deckElement() ?? null, 120);
                setGestures((current) => ({
                  ...current,
                  wheel: current.wheel + 1,
                  prevented: prevented ? "yes" : "no",
                }));
              }}
              className={button}
              {...{ [WHEEL_ATTR]: "down" }}
            >
              {CHROME_WHEEL_DOWN}
            </button>
            <button
              type="button"
              onClick={() => {
                swipe(deckElement() ?? null, true);
                setGestures((current) => ({ ...current, touch: current.touch + 1 }));
              }}
              className={button}
              {...{ [SWIPE_ATTR]: "up" }}
            >
              {CHROME_SWIPE_UP}
            </button>
            <button
              type="button"
              onClick={() => {
                swipe(deckElement() ?? null, false);
                setGestures((current) => ({ ...current, touch: current.touch + 1 }));
              }}
              className={button}
              {...{ [SWIPE_ATTR]: "down" }}
            >
              {CHROME_SWIPE_DOWN}
            </button>
            <button type="button" onClick={startOver} className={button} {...{ [RESET_ATTR]: "" }}>
              {CHROME_RESET}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-start gap-3">
          <div className="min-w-0 flex-1" {...{ [DECK_ATTR]: "" }}>
            <StackCarousel
              key={`${runKey}-${String(state.defaultActiveIndex ?? "0")}-${String(state.defaultExpanded ?? "0")}`}
              items={items}
              getItemKey={
                state.getItemKey === false
                  ? undefined
                  : (item) => (typeof item === "string" ? item : item.id)
              }
              getItemLabel={
                state.getItemLabel === false
                  ? undefined
                  : (item) => (typeof item === "string" ? item : item.title)
              }
              renderItem={drawing ? renderCard : undefined}
              activeIndex={ownedIndex === null ? undefined : appIndex}
              defaultActiveIndex={ownedIndex === null ? defaultActiveOf(state) : undefined}
              onActiveIndexChange={
                ownedIndex !== null || state.report === true ? reportChange : undefined
              }
              visibleCount={Number(state.visibleCount ?? 3)}
              stackOffset={Number(state.stackOffset ?? 12)}
              loop={state.loop !== false}
              wheel={state.wheel !== false}
              swipe={state.swipe !== false}
              showNavigators={state.showNavigators !== false}
              showStatus={state.showStatus !== false}
              ariaLabel={textOf(state, "ariaLabel", REGION_LABEL_DEFAULT)}
              previousLabel={textOf(state, "previousLabel", PREV_LABEL_DEFAULT)}
              nextLabel={textOf(state, "nextLabel", NEXT_LABEL_DEFAULT)}
              expandable={state.expandable !== false}
              expanded={expansion === null ? undefined : appOpen}
              defaultExpanded={expansion === null ? state.defaultExpanded === true : undefined}
              onExpandedChange={expansion === null ? undefined : (next) => setAppOpen(next)}
              showExpandButton={state.showExpandButton === true}
              expandOnHover={state.expandOnHover === true}
              hoverExpandDelay={Number(state.hoverExpandDelay ?? 2000)}
              hoverCollapseDelay={Number(state.hoverCollapseDelay ?? 500)}
              expandLabel={textOf(state, "expandLabel", EXPAND_LABEL_DEFAULT)}
              collapseLabel={textOf(state, "collapseLabel", COLLAPSE_LABEL_DEFAULT)}
              variant={textOf(state, "variant", "elevated") as PanelProps["variant"]}
              tone={textOf(state, "tone", "none") as SurfaceTone}
              corner={textOf(state, "corner", "auto") as PanelProps["corner"]}
              padding={textOf(state, "padding", "sm") as PanelProps["padding"]}
              transparency={
                transparency === "omit" ? undefined : (transparency as SurfaceTransparency)
              }
              raisedSurface={state.raisedSurface === true}
              emptyState={
                facts_.items === 0 && textOf(state, "emptyState", "default") === "custom" ? (
                  <p className="text-sm text-neutral-500">{EMPTY_STATE_CUSTOM}</p>
                ) : undefined
              }
            />
          </div>

          <div className="flex w-32 shrink-0 flex-col gap-1">
            <span className="text-[10px] uppercase tracking-[0.16em] text-neutral-400">
              {CHROME_CAPTION}
            </span>
            {[0, 1, 2, 3, 4].map((candidate) => (
              <button
                key={candidate}
                type="button"
                disabled={ownedIndex === null || candidate >= facts_.items}
                onClick={() => setAppIndex(candidate)}
                aria-pressed={ownedIndex !== null && appIndex === candidate}
                className={`${button} text-left`}
                {...{ [JUMP_ATTR]: String(candidate) }}
              >
                {CHROME_JUMP} {candidate + 1}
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
          loop: state.loop !== false,
          wheel: state.wheel !== false,
          swipe: state.swipe !== false,
        })}
      </p>

      <ul className="flex flex-col gap-0.5">
        {reportLine(
          ACTIVE_REPORT,
          facts.status === ""
            ? "no status line at all — there is no deck"
            : `the component's own status line says “${facts.status}”`,
        )}
        {reportLine(
          RANKS_REPORT,
          facts.ranks.length === 0
            ? "no cards mounted"
            : `ranks ${facts.ranks.join(", ")} where the deck is asking for ${layersOf(
                state,
                liveIndex,
              )} layers`,
        )}
        {reportLine(
          PEEK_REPORT,
          facts.peek.length === 0
            ? "no peeking card to pull forward"
            : `peek buttons: ${facts.peek.map((name) => `“${name}”`).join(", ")}`,
        )}
        {reportLine(
          INERT_REPORT,
          `${facts.inert} inert, ${facts.hidden} aria-hidden and ${facts.invisible} invisible of ${facts.ranks.length} mounted cards`,
        )}
        {reportLine(
          LIVE_REPORT,
          facts.role === ""
            ? "no status element in the document"
            : `role=${facts.role} aria-live=${facts.live || "absent"} aria-atomic=${
                facts.atomic || "absent"
              }${facts.statusHidden ? ", visually hidden with sr-only" : ""}`,
        )}
        {reportLine(
          REGION_REPORT,
          facts.roleDescription === ""
            ? "no region"
            : `region named “${facts.regionLabel}”, aria-roledescription=${facts.roleDescription}, tabindex=${
                facts.tabIndex ?? "absent"
              }`,
        )}
        {reportLine(
          NAVS_REPORT,
          facts.navigators.length === 0
            ? "no navigators rendered"
            : facts.navigators
                .map((navigator) => `“${navigator.label}” ${navigator.disabled ? "disabled" : "live"}`)
                .join(", "),
        )}
        {reportLine(
          GESTURE_REPORT,
          `gestures this app dispatched — wheel ${gestures.wheel}, touch ${gestures.touch}; onActiveIndexChange ${gestures.changes}; last wheel prevented=${gestures.prevented}`,
        )}
        {reportLine(
          STATE_REPORT,
          facts_.items === 0
            ? "no items: navigate returns before it normalises anything"
            : ownedIndex === null
              ? `uncontrolled — the deck keeps its own index, seeded at ${defaultActiveOf(state) + 1}`
              : `controlled — the app is on ${appIndex + 1}${
                  seen === null ? "" : `, and the deck last asked for ${seen + 1}`
                }`,
        )}
      </ul>

      <p className="text-[11px] leading-relaxed text-neutral-400 dark:text-neutral-500">
        {STAGE_HINT}
      </p>
    </div>
  );
}

export default function StackCarouselPlayground() {
  const playground = usePlayground(STACK_CONFIG);
  return (
    <Playground
      playground={playground}
      code={stackCode}
      preview={Stage}
      filename="SprintDeck.tsx"
      hint={hintFor}
    />
  );
}

export { SELECTORS };
