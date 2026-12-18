import { useEffect, useRef, useState } from "react";
import {
  BadgeIcon,
  type ButtonColor,
  type ButtonVariant,
  type ControlSize,
} from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import {
  BADGE_ICON_CONFIG,
  BADGE_ICON_FILENAME,
  badgeIconCode,
} from "./badgeIconPlayground";
import {
  STAGE_CAPTION,
  accentOf,
  activeOf,
  badgeCountOf,
  badgeDotOf,
  badgePositionOf,
  badgePropsOf,
  captionOf,
  colorOf,
  customOnOf,
  fullWidthOf,
  iconColorOf,
  iconOf,
  loadingOf,
  roundedOf,
  sizeOf,
  srLabelOf,
  tooltipOf,
  variantOf,
} from "./badgeIconFixture";

/** The unions the component declares locally; identical shapes, restated here. */
type BadgeIconCorner = "top-start" | "top-end" | "bottom-start" | "bottom-end";
type BadgeIconRounded = "md" | "lg" | "xl" | "full";

/**
 * The Badge Icon playground: the schema in `badgeIconPlayground.ts` in, the
 * controls column, the button with its badge and the Code view out.
 *
 * The stage is the frame the page has always had — a square centred box with the
 * control in it. What is new is the readout underneath, because two of the things
 * a reader would assume are not visible in the picture at all: whether the control
 * is still focusable, and what it is named.
 *
 * The count starts at zero and the name starts blank, which are the component's
 * own answers rather than the old panel's. `shouldRenderBadge` paints a number
 * badge only for a number that is not zero, so an untouched playground shows a
 * bare button and prints `icon="Notification"` and nothing else. The old panel
 * opened at a count of five, which made the snippet claim a number nobody chose.
 */
export const BadgeIconPlayground: React.FC = () => {
  const playground = usePlayground(BADGE_ICON_CONFIG);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={badgeIconCode}
      filename={BADGE_ICON_FILENAME}
      hint={<Hint />}
    />
  );
};

/**
 * What the controls column says underneath itself. Each sentence is a behaviour
 * the preview test measures: the badge that is not painted for a zero, the string
 * count that never reaches the badge at all, the name that falls back to an
 * English literal, and the loading state that takes the button out of the tab
 * order while looking merely busy.
 */
const Hint: React.FC = () => (
  <div className="flex flex-col gap-2 text-xs leading-5 text-neutral-500 dark:text-neutral-400">
    <p>
      A badge appears for a dot, or for a number that is not{" "}
      <code>0</code>. A number typed as text is neither:{" "}
      <code>shouldRenderBadge</code> asks for <code>typeof === &quot;number&quot;</code>,
      so a string count leaves the button alone even though the digits look like a
      count.
    </p>
    <p>
      The corner the badge sits in comes from one lookup with no fallback — an
      unlisted position keeps <code>absolute</code> and gains no offsets, which is
      why the four values are typed.
    </p>
    <p>
      With no <code>srLabel</code> and no <code>aria-label</code> the button is
      still named, by an <code>sr-only</code> span that reads{" "}
      <code>Icon button</code> in every locale; pass a name and the same text is
      written twice, once as <code>aria-label</code> and once in that span, with
      the attribute winning the name.
    </p>
    <p>
      <code>loading</code> sets the native <code>disabled</code> attribute, so the
      control leaves the tab order and answers no key while it spins, and it is not
      dimmed — the spinner would fade with it.
    </p>
  </div>
);

/** The readout, read off the nodes the component actually mounted. */
interface Report {
  control: string;
  disabled: string;
  namedBy: string;
  spokenAs: string;
  focusable: string;
  glyph: string;
  overlay: string;
  badgeText: string;
  badgeHidden: string;
  corner: string;
  width: string;
}

const EMPTY: Report = {
  control: "no control",
  disabled: "—",
  namedBy: "—",
  spokenAs: "—",
  focusable: "—",
  glyph: "—",
  overlay: "—",
  badgeText: "—",
  badgeHidden: "—",
  corner: "—",
  width: "—",
};

/** The overlay's own offset classes, with the wrapper's base classes removed. */
const offsetClasses = (classes: string): string => {
  const found = classes
    .split(/\s+/)
    .filter((token) => /^(top-|bottom-|left-|right-|translate-)/.test(token));
  return found.length > 0 ? found.join(" ") : "no offsets";
};

const measure = (host: HTMLElement | null): Report => {
  const wrapper = host?.firstElementChild;
  if (!wrapper) return EMPTY;
  const button = wrapper.querySelector("button");
  if (!button) return { ...EMPTY, control: "no control" };

  const children = Array.from(wrapper.children);
  const overlay = children.length > 1 ? children[children.length - 1] : null;
  const badge = overlay?.firstElementChild ?? null;
  const spoken = button.querySelector(".sr-only")?.textContent ?? "";
  const label = button.getAttribute("aria-label");

  return {
    control: `button · type=${button.getAttribute("type") ?? "absent"}`,
    disabled: button.disabled ? "disabled" : "enabled",
    namedBy: label === null ? "no aria-label" : `aria-label ${label}`,
    spokenAs: spoken.trim() === "" ? "nothing spoken" : `sr-only "${spoken.trim()}"`,
    focusable: button.disabled ? "out of the tab order" : "tabbable",
    glyph: button.querySelector("svg")
      ? "a glyph"
      : button.querySelector("[aria-hidden]")
        ? "spinner or overlay only"
        : "nothing",
    overlay: overlay ? "pinned" : "absent",
    badgeText:
      badge === null
        ? "—"
        : (badge.textContent ?? "").trim() === ""
          ? "no text"
          : (badge.textContent ?? "").trim(),
    badgeHidden:
      badge === null ? "—" : badge.getAttribute("aria-hidden") ?? "absent",
    corner: overlay ? offsetClasses(overlay.getAttribute("class") ?? "") : "—",
    width: wrapper.getAttribute("class")?.includes("w-full") ? "full width" : "shrunk to content",
  };
};

/** The stage. The frame is the page's; the control is the component's. */
const Stage: React.FC<PlaygroundPreviewProps> = ({ state, data }) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [report, setReport] = useState<Report>(EMPTY);

  useEffect(() => {
    const next = measure(hostRef.current);
    setReport((previous) =>
      JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
    );
  });

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="text-[10px] uppercase tracking-[0.3em] text-neutral-400">
        {STAGE_CAPTION}
      </div>
      {/* The frame the page has always had: a square, the control centred in it. */}
      <div className="flex h-40 w-40 items-center justify-center">
        <div data-badgeicon-stage="true" ref={hostRef}>
          <BadgeIcon
            icon={iconOf(state)}
            variant={variantOf(state) as ButtonVariant}
            color={colorOf(state) as ButtonColor}
            size={sizeOf(state) as ControlSize}
            rounded={roundedOf(state) as BadgeIconRounded}
            accent={accentOf(state)}
            active={activeOf(state)}
            loading={loadingOf(state)}
            iconColor={iconColorOf(state)}
            srLabel={srLabelOf(state)}
            tooltip={tooltipOf(state)}
            badgeCount={badgeCountOf(state)}
            badgeDot={badgeDotOf(state)}
            badgePosition={badgePositionOf(state) as BadgeIconCorner}
            fullWidth={fullWidthOf(state)}
            badgeProps={
              badgePropsOf(state) as React.ComponentProps<
                typeof BadgeIcon
              >["badgeProps"]
            }
            badgeContent={customOnOf(state) ? (data.custom as React.ReactNode) : undefined}
          />
        </div>
      </div>
      <span className="text-xs opacity-60">{captionOf(state)}</span>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[11px] leading-4 text-neutral-500 dark:text-neutral-400">
        <dt className="uppercase tracking-wider text-neutral-400">Control</dt>
        <dd data-badgeicon-control-report={report.control}>{report.control}</dd>
        <dt className="uppercase tracking-wider text-neutral-400">State</dt>
        <dd data-badgeicon-disabled-report={report.disabled}>{report.disabled}</dd>
        <dt className="uppercase tracking-wider text-neutral-400">Named by</dt>
        <dd data-badgeicon-named-report={report.namedBy}>{report.namedBy}</dd>
        <dt className="uppercase tracking-wider text-neutral-400">Spoken as</dt>
        <dd data-badgeicon-spoken-report={report.spokenAs}>{report.spokenAs}</dd>
        <dt className="uppercase tracking-wider text-neutral-400">Focus</dt>
        <dd data-badgeicon-focus-report={report.focusable}>{report.focusable}</dd>
        <dt className="uppercase tracking-wider text-neutral-400">Inside</dt>
        <dd data-badgeicon-glyph-report={report.glyph}>{report.glyph}</dd>
        <dt className="uppercase tracking-wider text-neutral-400">Badge</dt>
        <dd data-badgeicon-overlay-report={report.overlay}>{report.overlay}</dd>
        <dt className="uppercase tracking-wider text-neutral-400">Badge text</dt>
        <dd data-badgeicon-badgetext-report={report.badgeText}>{report.badgeText}</dd>
        <dt className="uppercase tracking-wider text-neutral-400">Badge hidden</dt>
        <dd data-badgeicon-badgehidden-report={report.badgeHidden}>{report.badgeHidden}</dd>
        <dt className="uppercase tracking-wider text-neutral-400">Corner</dt>
        <dd data-badgeicon-corner-report={report.corner}>{report.corner}</dd>
        <dt className="uppercase tracking-wider text-neutral-400">Width</dt>
        <dd data-badgeicon-width-report={report.width}>{report.width}</dd>
      </dl>
    </div>
  );
};
