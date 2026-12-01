import { useEffect, useRef, useState } from "react";
import {
  Badge,
  Panel,
  type BadgeVariant,
  type ControlSize,
  type TrueColor,
} from "@cjlapao/ui-kit";
import { Playground } from "../../shared/playground/Playground";
import { usePlayground } from "../../shared/playground/state";
import type { PlaygroundPreviewProps } from "../../shared/playground/schema";
import { BADGE_CONFIG, BADGE_FILENAME, badgeCode } from "./badgePlayground";
import {
  STAGE_CAPTION,
  captionOf,
  countValueOf,
  customOnOf,
  decorativeOf,
  dotOf,
  labelOf,
  maxCountOf,
  onGlassOf,
  pulseOf,
  ringOf,
  showZeroOf,
  sizeOf,
  toneOf,
  variantOf,
} from "./badgeFixture";

/**
 * The Badge playground: the schema in `badgePlayground.ts` in, the controls
 * column, the panel the badge sits on and the Code view out.
 *
 * The stage is the frame the page has always had — a `Panel` whose variant and
 * tone follow the "On a glass panel" switch, the badge inside it, the line about
 * what it is showing beside it. Two things are new, and both are there because
 * the component does something the old panel papered over.
 *
 * The count starts blank. `count` has no default in the component, so the opening
 * preview is the empty pill a bare `<Badge />` really renders, and the Code view
 * agrees. The old panel opened at `count={7}`, which made the printed snippet
 * claim a number nobody had chosen.
 *
 * The readout under the badge is measured off the mounted node, not written from
 * the state: whether an element exists at all, what `role` and `aria-hidden` it
 * carries, what a reader would hear, and which box and fill tokens the size and
 * tone resolved to. The preview test asserts every line of it against the DOM, so
 * the readout cannot drift from the picture above it.
 */
export const BadgePlayground: React.FC = () => {
  const playground = usePlayground(BADGE_CONFIG);
  return (
    <Playground
      playground={playground}
      preview={Stage}
      code={badgeCode}
      filename={BADGE_FILENAME}
      hint={<Hint />}
    />
  );
};

/**
 * What the controls column says underneath itself. Every sentence here is a
 * behaviour the preview test measures: the fill each variant paints, the zero
 * that unmounts the badge, the name a label replaces the digits with, and the
 * halo that stops dead under a reduced-motion preference.
 */
const Hint: React.FC = () => (
  <div className="flex flex-col gap-2 text-xs leading-5 text-neutral-500 dark:text-neutral-400">
    <p>
      The three variants are not one recipe. <code>solid</code> is the
      badge&apos;s own token, a saturated fill with white text and a dark-mode
      step; <code>soft</code> and <code>outline</code> come from the shared pill
      tokens, and <code>outline</code> paints no fill at all — text colour and a
      rim, which is also what the ring&apos;s own border classes are painted
      against.
    </p>
    <p>
      A count of the number <code>0</code> unmounts the badge completely unless{" "}
      <code>showZero</code> is on; the string <code>&quot;0&quot;</code> renders,
      because the comparison is against the number.
    </p>
    <p>
      A count badge is announced and a bare dot is hidden, by the same expression.
      Give a count a <code>label</code> and it becomes <code>role=&quot;img&quot;</code>{" "}
      with that name, its own digits hidden so they are not read twice; a dot ignores
      the label until you also say it is not decoration, because the component settles
      the decorative question first.
    </p>
    <p>
      The pinging halo is decoration and stops moving under a reduced-motion
      preference. Nothing in here takes focus or answers a key.
    </p>
  </div>
);

/** The readout, read off the node the component actually mounted. */
interface Report {
  rendered: string;
  role: string;
  hidden: string;
  named: string;
  text: string;
  box: string;
  fill: string;
  motion: string;
}

const NOTHING: Report = {
  rendered: "unmounted",
  role: "—",
  hidden: "—",
  named: "—",
  text: "—",
  box: "—",
  fill: "—",
  motion: "—",
};

/** The class tokens the box and the fill come from, in the order they are written. */
const ALIGN = /^(text-center|text-left|text-right)$/;
const tokens = (classes: string, pattern: RegExp): string => {
  const found = classes
    .split(/\s+/)
    .filter((token) => pattern.test(token) && !ALIGN.test(token));
  return found.length > 0 ? found.join(" ") : "none";
};

const measure = (host: HTMLElement | null): Report => {
  const node = host?.firstElementChild;
  if (!node) return NOTHING;
  const classes = node.getAttribute("class") ?? "";
  const halo = node.firstElementChild;
  const haloClasses = halo?.getAttribute("class") ?? "";
  const pinging = haloClasses.includes("animate-ping");
  return {
    rendered: "mounted",
    role: node.getAttribute("role") ?? "none",
    hidden: node.getAttribute("aria-hidden") ?? "absent",
    named: node.getAttribute("aria-label") ?? "no name of its own",
    text: (node.textContent ?? "").trim() === "" ? "empty" : (node.textContent ?? "").trim(),
    box: tokens(classes, /^(min-h-|min-w-|h-|w-|text-\[|px-|rounded-full$|inline-)/),
    fill: tokens(classes, /^(bg-|dark:bg-|text-(?!center)|border-|dark:border-)/),
    motion: pinging
      ? `ping · ${haloClasses.includes("motion-reduce:animate-none") ? "halo stills under reduced motion" : "no reduced-motion step"}`
      : "still",
  };
};

/** The stage. The frame is the page's; the badge is the component's. */
const Stage: React.FC<PlaygroundPreviewProps> = ({ state, data }) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const [report, setReport] = useState<Report>(NOTHING);

  useEffect(() => {
    const next = measure(hostRef.current);
    setReport((previous) =>
      JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
    );
  });

  const glass = onGlassOf(state);
  const hasCustom = customOnOf(state);

  return (
    <div className="w-full">
      <Panel
        variant={glass ? "liquid-glass" : "outlined"}
        tone={glass ? (toneOf(state) as TrueColor) : "neutral"}
        padding="md"
      >
        <div className="flex flex-col gap-3">
          <div className="text-[10px] uppercase tracking-[0.3em] text-neutral-400">
            {STAGE_CAPTION}
          </div>
          <div className="flex items-center gap-4">
            {/* The preview handle the tests read the rendered badge through. Demo
                chrome, so it is a wrapper rather than a prop: the snippet prints
                the component with the attributes the reader actually chose. */}
            <div data-badge-stage="true" ref={hostRef}>
              <Badge
                count={countValueOf(state)}
                dot={dotOf(state)}
                maxCount={maxCountOf(state)}
                showZero={showZeroOf(state)}
                tone={toneOf(state) as TrueColor}
                variant={variantOf(state) as BadgeVariant}
                size={sizeOf(state) as ControlSize}
                ring={ringOf(state)}
                pulse={pulseOf(state)}
                label={labelOf(state)}
                decorative={decorativeOf(state)}
              >
                {hasCustom ? (data.custom as React.ReactNode) : undefined}
              </Badge>
            </div>
            <span className="text-xs opacity-60">{captionOf(state)}</span>
          </div>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[11px] leading-4 text-neutral-500 dark:text-neutral-400">
            <dt className="uppercase tracking-wider text-neutral-400">Element</dt>
            <dd data-badge-rendered-report={report.rendered}>{report.rendered}</dd>
            <dt className="uppercase tracking-wider text-neutral-400">Role</dt>
            <dd data-badge-role-report={report.role}>{report.role}</dd>
            <dt className="uppercase tracking-wider text-neutral-400">Hidden</dt>
            <dd data-badge-hidden-report={report.hidden}>{report.hidden}</dd>
            <dt className="uppercase tracking-wider text-neutral-400">Named by</dt>
            <dd data-badge-named-report={report.named}>{report.named}</dd>
            <dt className="uppercase tracking-wider text-neutral-400">Text</dt>
            <dd data-badge-text-report={report.text}>{report.text}</dd>
            <dt className="uppercase tracking-wider text-neutral-400">Box</dt>
            <dd data-badge-box-report={report.box}>{report.box}</dd>
            <dt className="uppercase tracking-wider text-neutral-400">Fill</dt>
            <dd data-badge-fill-report={report.fill}>{report.fill}</dd>
            <dt className="uppercase tracking-wider text-neutral-400">Motion</dt>
            <dd data-badge-motion-report={report.motion}>{report.motion}</dd>
          </dl>
        </div>
      </Panel>
    </div>
  );
};
