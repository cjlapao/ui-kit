import { useEffect, useRef, useState } from "react";
import {
  DetailItemCard,
  Panel,
  type DetailItemCardBadgesAlignment,
  type DetailItemCardProps,
} from "@cjlapao/ui-kit";
import { Playground, usePlayground } from "../../shared/playground";
import type { PlaygroundPreviewProps, PlaygroundState } from "../../shared/playground";
import {
  Badges,
  CAPTION_ATTR,
  CARD_ATTR,
  CHROME_ATTR,
  CLICK_REPORT,
  DETAIL_COPY,
  DETAIL_NODE,
  EMPTY_FACTS,
  FRAME_ATTR,
  HEADLINE,
  LABEL_REPORT,
  LIST_ATTR,
  LIST_CAPTION,
  REGION_REPORT,
  REPORT_ATTR,
  RESET_ATTR,
  RESET_TEXT,
  ROLE_REPORT,
  ROOT_ATTR,
  ROW_ATTR,
  ROWS_REPORT,
  SELECTORS,
  SERVICES,
  STAGE_CLASS,
  STAGE_HINT,
  STOPS_REPORT,
  STRIP_CAPTION,
  SUBHEAD,
  SURFACE_REPORT,
  TOGGLES_REPORT,
  TOGGLE_ATTR,
  TOGGLE_TEXT,
  captionOf,
  stageFactsOf,
  type StageFacts,
} from "./detailItemCardFixture";
import {
  DIC_CONFIG,
  descriptionOf,
  dicCode,
  expandedOf,
  hintFor,
  hasDetail,
  iconOf,
  subtitleOf,
  surfacePropsOf,
  titleOf,
  variantOf,
} from "./detailItemCardPlayground";

export { SELECTORS };

/* ── the cast helpers: the schema holds strings, the props want unions ────── */

const as = (state: PlaygroundState, id: string, fallback: string) => {
  const value = state[id];
  return typeof value === "string" ? value : fallback;
};

/* ── the list scenario: the app's own card, full of plain rows ─────────────── */

function ServiceList({
  tone,
  badgesAlignment,
  badges,
  detail,
  activatable,
  onSelect,
}: {
  tone: string;
  badgesAlignment: DetailItemCardBadgesAlignment;
  badges: boolean;
  detail: boolean;
  activatable: boolean;
  onSelect: (title: string) => void;
}) {
  return (
    <div {...{ [LIST_ATTR]: "" }} className="w-full">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide opacity-70">
        {LIST_CAPTION}
      </p>
      <Panel variant="outlined" tone={tone as never} padding="sm">
        <div className="divide-y divide-black/5 dark:divide-white/10">
          {SERVICES.map((row) => (
            <div
              key={row.title}
              {...{ [ROW_ATTR]: row.title }}
              className="py-2 first:pt-0 last:pb-0"
            >
              <DetailItemCard
                variant="plain"
                tone={tone as never}
                title={row.title}
                subtitle={row.subtitle}
                description={row.description}
                icon={row.icon}
                badges={badges ? <Badges /> : undefined}
                badgesAlignment={badgesAlignment}
                onClick={activatable ? () => onSelect(row.title) : undefined}
              >
                {detail ? (
                  <p className="font-mono text-xs opacity-70">
                    {row.title} — detail panel
                  </p>
                ) : undefined}
              </DetailItemCard>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

/* ── the stage ────────────────────────────────────────────────────────────── */

function Stage({ state }: PlaygroundPreviewProps) {
  const clickable = state.clickable === true;
  const disabled = state.disabled === true;
  const detail = hasDetail(state);
  const badges = state.badges === true;
  const title = titleOf(state);
  const surface = surfacePropsOf(state);
  const variant = variantOf(state);

  /* Remounting is the only honest way to hand an uncontrolled card back to its
     defaultExpanded, which is what "Start over" means. */
  const [runKey, setRunKey] = useState(0);
  const [clicked, setClicked] = useState("");
  const [toggled, setToggled] = useState("");

  const [facts, setFacts] = useState<StageFacts>(EMPTY_FACTS);
  const watched = useRef<HTMLDivElement | null>(null);
  const frame = useRef(0);

  useEffect(() => {
    const node = watched.current;
    if (!node) return;
    const read = () => setFacts(stageFactsOf(node, DETAIL_COPY));
    read();
    if (typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => {
      cancelAnimationFrame(frame.current);
      frame.current = requestAnimationFrame(read);
    });
    observer.observe(node, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: [
        "aria-disabled",
        "aria-expanded",
        "aria-hidden",
        "aria-label",
        "aria-labelledby",
        "class",
        "inert",
        "role",
        "style",
        "tabindex",
      ],
    });
    return () => {
      cancelAnimationFrame(frame.current);
      observer.disconnect();
    };
  }, []);

  const disclosure = () =>
    watched.current?.querySelector(`[${CARD_ATTR}] button[aria-expanded]`);

  const caption = captionOf(facts, { clickable, disabled, hasDetail: detail });

  const report = (id: string, text: string) => (
    <li className="flex items-baseline gap-1">
      <span className="text-neutral-400">{id.replace(/^data-/, "").replace(/-/g, " ")}</span>
      <span
        className="font-medium text-neutral-600 dark:text-neutral-300"
        {...{ [REPORT_ATTR]: id }}
      >
        {text}
      </span>
    </li>
  );

  return (
    <div className={`${STAGE_CLASS} flex h-full flex-col gap-3`}>
      <div
        {...{ [CHROME_ATTR]: "" }}
        className="flex flex-wrap items-start justify-between gap-3"
      >
        <div className="min-w-0">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
            {STRIP_CAPTION}
          </span>
          <h3 className="truncate text-sm font-semibold text-neutral-800 dark:text-neutral-100">
            {HEADLINE}
          </h3>
          <p className="max-w-prose text-xs text-neutral-500 dark:text-neutral-400">
            {SUBHEAD}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            {...{ [TOGGLE_ATTR]: "" }}
            type="button"
            disabled={facts.toggles === 0}
            onClick={() => {
              (disclosure() as HTMLButtonElement | null)?.click();
            }}
            className="rounded-md border border-neutral-300 px-3 py-1 text-xs font-medium text-neutral-700 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-800"
          >
            {TOGGLE_TEXT}
          </button>
          <button
            {...{ [RESET_ATTR]: "" }}
            type="button"
            onClick={() => {
              setRunKey((key) => key + 1);
              setClicked("");
              setToggled("");
            }}
            className="rounded-md px-2 py-1 text-xs text-neutral-500 underline-offset-2 hover:underline dark:text-neutral-400"
          >
            {RESET_TEXT}
          </button>
        </div>
      </div>

      <div
        {...{ [FRAME_ATTR]: "" }}
        className="w-full rounded-lg bg-gradient-to-br from-indigo-100 via-neutral-50 to-rose-100 p-4 dark:from-neutral-950 dark:via-neutral-900 dark:to-neutral-950"
      >
        <div {...{ [ROOT_ATTR]: "", ref: watched }} className="flex flex-col gap-4">
          <DetailItemCard
            key={runKey}
            {...{ [CARD_ATTR]: "" }}
            title={title}
            subtitle={subtitleOf(state)}
            description={descriptionOf(state)}
            icon={iconOf(state)}
            badges={badges ? <Badges /> : undefined}
            badgesAlignment={as(state, "badgesAlignment", "right") as DetailItemCardBadgesAlignment}
            expanded={expandedOf(state)}
            defaultExpanded={state.defaultExpanded === true}
            onToggle={(next) => setToggled(next ? "opened" : "closed")}
            onClick={clickable ? () => setClicked(title) : undefined}
            disabled={disabled}
            variant={variant as DetailItemCardProps["variant"]}
            tone={as(state, "tone", "none") as DetailItemCardProps["tone"]}
            corner={surface.corner as DetailItemCardProps["corner"]}
            padding={surface.padding as DetailItemCardProps["padding"]}
            glassOpacity={surface.glassOpacity as DetailItemCardProps["glassOpacity"]}
            vibrancy={surface.vibrancy as DetailItemCardProps["vibrancy"]}
            specularMode={surface.specularMode as DetailItemCardProps["specularMode"]}
            transparency={surface.transparency as DetailItemCardProps["transparency"]}
            raisedSurface={surface.raisedSurface}
          >
            {detail ? DETAIL_NODE : undefined}
          </DetailItemCard>

          <ServiceList
            tone={as(state, "tone", "none")}
            badgesAlignment={as(state, "badgesAlignment", "right") as DetailItemCardBadgesAlignment}
            badges={badges}
            detail={detail}
            activatable={clickable}
            onSelect={setClicked}
          />
        </div>
      </div>

      <p
        {...{ [CAPTION_ATTR]: "" }}
        className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-300"
      >
        {caption}
      </p>

      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
        {report(
          ROLE_REPORT,
          facts.role === "button"
            ? `role=button · tabindex ${facts.tabIndex} · ${facts.labelled ? "named by its title" : "unnamed"}`
            : facts.ariaDisabled === "true"
              ? "no role, no tab stop — only aria-disabled"
              : "no role, no tab stop",
        )}
        {report(STOPS_REPORT, `${facts.stops} tab stop(s) in the card`)}
        {report(TOGGLES_REPORT, `${facts.toggles} disclosure button(s)`)}
        {report(
          LABEL_REPORT,
          facts.toggleLabel === "" ? "no aria-label" : `aria-label “${facts.toggleLabel}”`,
        )}
        {report(
          REGION_REPORT,
          facts.regions === 0
            ? "no region"
            : `region · aria-hidden ${facts.regionHidden || "off"} · inert ${
                facts.regionInert || "off"
              } · ${facts.regionLabelled ? "labelled" : "unlabelled"}`,
        )}
        {report(ROWS_REPORT, `${facts.rows} plain rows in the list`)}
        {report(
          CLICK_REPORT,
          clicked === ""
            ? toggled === ""
              ? "nothing activated yet"
              : `detail ${toggled}`
            : `activated “${clicked}”${toggled === "" ? "" : ` · detail ${toggled}`}`,
        )}
        {report(
          SURFACE_REPORT,
          variant === "plain"
            ? "plain — Panel is never rendered, so its props were dropped"
            : `${variant} — Panel renders, detail ${facts.detailInDom ? "stays in the document" : "is gone"}`,
        )}
      </ul>

      <p className="text-[11px] leading-relaxed text-neutral-400 dark:text-neutral-500">
        {STAGE_HINT}
      </p>
    </div>
  );
}

/* ── the page's playground ────────────────────────────────────────────────── */

export default function DetailItemCardPlayground() {
  const playground = usePlayground(DIC_CONFIG);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={dicCode}
      filename="ServiceRow.tsx"
      hint={hintFor}
    />
  );
}
