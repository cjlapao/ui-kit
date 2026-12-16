import TooltipWrapper from "./TooltipWrapper";
import {
  DEFAULT_SEPARATOR_PADDING,
  getMultiToggleMotionStyle,
} from "../../../common/theme/multiToggleMotion";
import {
  CONTROL_SPRING_TOKENS,
  type ControlSpring,
} from "../../../common/theme/springs";
import React, {
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import classNames from "classnames";
import { useIconRenderer } from "../contexts/IconContext";
import {
  SURFACE_VARIANTS,
  getMultiToggleVariantTokens,
  getSurfaceTextTokens,
  getSurfaceVariantClasses,
  getSurfaceTriggerTokens,
  getTrueColorDotClass,
  COMPONENT_FORMATS,
  type ComponentFormat,
  type ControlSize,
  type SurfaceVariant,
  type TrueColor,
} from "../theme/Theme";
import type { IconSize } from "../types/Icon";

/**
 * The shared control scale. Was a component-local `sm | md | lg`, so a toggle
 * could not line up with the `xs` or `xl` Button beside it.
 */
export type MultiToggleSize = ControlSize;
/**
 * The ladder is the theme's (`common/theme/ComponentFormat.ts`); these are the
 * names this component's docs and playground use, the way `StatCard` does.
 */
export const MULTI_TOGGLE_FORMATS = COMPONENT_FORMATS;
export type MultiToggleFormat = ComponentFormat;
export type MultiToggleShape =
  | "none"
  | "xs"
  | "sm"
  | "md"
  | "lg"
  | "xl"
  | "full";
/**
 * The track is a surface, so it takes the **Panel family** — the same eight
 * variants, reading identically beside a `Panel` at the same tone.
 *
 * This replaces a component-local `theme | solid | soft`, which described the
 * *indicator* rather than the track and had no relationship to anything else
 * in the kit.
 */
export const MULTI_TOGGLE_VARIANTS = SURFACE_VARIANTS;
export type MultiToggleVariant = SurfaceVariant;

/**
 * How the active segment is drawn. This is what the old `variant` union was
 * actually describing, now separated from the track's surface so the two can
 * be chosen independently.
 */
export const MULTI_TOGGLE_INDICATORS = ["solid", "soft", "tonal"] as const;
export type MultiToggleIndicator = (typeof MULTI_TOGGLE_INDICATORS)[number];

/** @deprecated The old indicator-shaped variant union. */
export type LegacyMultiToggleVariant = "theme" | "solid" | "soft";

type LiteralUnion<T extends U, U = string> = T | (U & Record<never, never>);

export type MultiToggleOptionWidth = number | LiteralUnion<"auto">;
export type MultiToggleActiveWidthStrategy = "auto" | "max";

export interface MultiToggleOption {
  /** The radio's value. Required for a segment; ignored on a separator. */
  value?: string;
  label?: ReactNode;
  icon?: string | React.ReactElement;
  disabled?: boolean;
  /**
   * Takes the option out of the track entirely — no render, no measurement,
   * no tab stop, skipped by keyboard navigation. The group's `value` is never
   * touched: a hidden option may stay the selected one, in which case the
   * indicator is withdrawn (it jumps, it never slides) until the option or
   * the selection comes back.
   */
  hidden?: boolean;
  width?: MultiToggleOptionWidth;
  /**
   * Semantic colour for this segment: a permanent tone dot queues what the
   * option does (green Allow, red Deny, amber Ask), and while it is the
   * selected one the pill, the active label ink and the focus ring resolve
   * through this tone instead of the group's. The track surface and hover
   * stay on the group tone. Ignored on separators; `hidden`/`disabled`
   * follow their existing rules.
   */
  tone?: TrueColor;
  /**
   * Set the permanent tone dot off. The option keeps its `tone` — while it
   * is the selected one the pill, the active label ink and the focus ring
   * still resolve through it — but nothing queues before the icon: the hue
   * is spent on selection instead of announced all the time. Only meaningful
   * together with `tone`; the default is `true`.
   */
  showToneDot?: boolean;
  /**
   * `"separator"` draws a vertical hairline at this position instead of a
   * segment. As many as you like; they are not radios, take no part in
   * selection or arrow-key navigation, and sit outside the indicator maths.
   */
  type?: "item" | "separator";
}

/** A separator option — a hairline between groups, not a radio. */
const isSeparatorOption = (option: MultiToggleOption): boolean =>
  option.type === "separator";

/** An option taken out of the track — absent from render, maths and keys. */
const isHiddenOption = (option: MultiToggleOption): boolean =>
  option.hidden === true;

export interface MultiToggleProps
  // The root element is the radiogroup `<div>`, not a button. These props used
  // to be `ButtonHTMLAttributes` spread onto *every option*, so a caller's
  // `onClick` replaced each option's own handler and an `id` was duplicated
  // once per option. They now land on the group, which is where an `id`,
  // `aria-label` or `data-*` belongs.
  extends Omit<
    React.HTMLAttributes<HTMLDivElement>,
    "onChange" | "defaultValue"
  > {
  /** Disables the whole group. */
  disabled?: boolean;
  options: MultiToggleOption[];
  value: string;
  rounded?: MultiToggleShape;

  onChange: (value: string) => void;
  size?: MultiToggleSize;
  /**
   * Which rung of the theme's ladder the track draws.
   *
   * `desktop` — the default — is today's composition: the caller's `size` row
   * of the geometry table, with nothing dropped. `tablet` renders the `sm` row
   * and up, so a `xs` group in a narrow pane stops being a 28px strip. `mobile`
   * renders the `lg` row and up — a 44px track carrying a 16px label — which is
   * the touch floor the kit holds itself to.
   *
   * The rung only ever *raises* the row a silent caller got; `lg` and `xl` draw
   * as pinned on all three rungs. Nothing is dropped at any rung — a segmented
   * control has no part to spare (labels, icons, tone dots, separators and the
   * pill all survive `mobile`), so this ladder sizes and never trims.
   * @default "desktop"
   */
  format?: MultiToggleFormat;
  /** Accent for the indicator, the active label and the focus ring. @default "blue" */
  tone?: TrueColor;
  /** @deprecated Use `tone`, which is what every other control calls it. */
  color?: TrueColor;
  fullWidth?: boolean;
  /** Spring preset shared with ExpandableButton. @default "bouncy" */
  spring?: ControlSpring;
  /** Override the spring duration in milliseconds. */
  springDuration?: number;
  className?: string;
  showOnlyActiveLabel?: boolean;
  /**
   * Ellipsize labels when their segments cannot fit the parent. Defaults to on.
   * Auto width grows to fit the labels up to the parent's available width.
   */
  truncateOverflow?: boolean;
  adaptiveWidth?: boolean;
  optionMaxWidth?: number | string;
  activeWidthStrategy?: MultiToggleActiveWidthStrategy;
  /** The track's surface, from the Panel family. @default "subtle" */
  variant?: MultiToggleVariant;
  /**
   * Paints the track at all. `false` drops the surface entirely — no fill,
   * border, shadow or blur — so the segments float on whatever is behind the
   * group, like a filter row on a page header. The geometry and the sliding
   * indicator are untouched. @default true
   */
  background?: boolean;
  /**
   * Space between adjacent segments, in px. Nothing is imposed on the outer
   * edges (flex gap never touches the first or last child), and nothing is
   * added around a separator — its own `separatorPadding` defines that space.
   */
  gap?: number;
  /**
   * Horizontal padding a separator keeps on each side of its hairline, in px.
   * This is the *only* space a separator leaves to its neighbours: the item
   * `gap` is cancelled on both sides of it. @default 8
   */
  separatorPadding?: number;
  /** How the active segment is drawn. @default "solid" */
  indicator?: MultiToggleIndicator;
  /** Overrides the active option's text tone. */
  accentTone?: TrueColor;
  /** @deprecated Use `accentTone`. */
  accentColor?: TrueColor;
}

const sizeTokens: Record<
  MultiToggleSize,
  {
    track: string;
    indicatorInset: string;
    cell: string;
    gap: string;
    label: string;
    icon: string;
    paddingY: string;
    /** Vertical inset of a separator's rule, so it reads as a hairline. */
    separator: string;
    /** Fill box of an option's tone dot — scales with the row, as glyphs do. */
    dot: string;
  }
> = {
  xs: {
    track: "h-7 text-[11px]",
    indicatorInset: "inset-y-[0px]",
    cell: "px-1.5 py-0.5",
    gap: "gap-1",
    label: "text-[11px]",
    icon: "h-3.5 w-3.5",
    paddingY: "py-0.5",
    separator: "my-0.5",
    dot: "h-1.5 w-1.5",
  },
  sm: {
    track: "h-8 text-xs",
    indicatorInset: "inset-y-[0px]",
    cell: "px-2 py-1",
    gap: "gap-1",
    label: "text-xs",
    icon: "h-4 w-4",
    paddingY: "py-0.5",
    separator: "my-1",
    dot: "h-[7px] w-[7px]",
  },
  md: {
    track: "h-9 text-sm",
    indicatorInset: "inset-y-[0px]",
    cell: "px-2.5 py-1.5",
    gap: "gap-1.5",
    label: "text-sm",
    icon: "h-5 w-5",
    paddingY: "py-0.5",
    separator: "my-1.5",
    dot: "h-[7px] w-[7px]",
  },
  lg: {
    track: "h-11 text-base",
    indicatorInset: "inset-y-[0px]",
    cell: "px-3.5 py-2",
    gap: "gap-2",
    label: "text-base",
    icon: "h-6 w-6",
    paddingY: "py-0.5",
    separator: "my-2",
    dot: "h-2 w-2",
  },
  xl: {
    track: "h-12 text-lg",
    indicatorInset: "inset-y-[0px]",
    cell: "px-4 py-2.5",
    gap: "gap-2.5",
    label: "text-lg",
    icon: "h-7 w-7",
    paddingY: "py-0.5",
    separator: "my-2.5",
    dot: "h-2 w-2",
  },
};

/**
 * The row of `sizeTokens` a rung draws.
 *
 * Both handheld rungs work by *wearing a taller row of the table above* rather
 * than by inventing classes: the `lg` row is `h-11 text-base` — 44px tall, 16px
 * label — which is already the thumb floor and already drawn on desktop, and
 * the `xs` row is 28px at 11px type, a desktop toolbar's density and not a
 * hand's. So a rung here is a pointer into a geometry the kit already ships,
 * not a second set of literals to keep in step.
 *
 * A rung lifts a row and never pushes one down: `lg` and `xl` stay exactly as
 * pinned on every rung, because making an `xl` track *shorter* to reach 44px
 * would be the opposite of what the rung is for.
 */
function resolveRungSize(
  rung: MultiToggleFormat,
  size: MultiToggleSize,
): MultiToggleSize {
  if (rung === "mobile")
    return size === "xs" || size === "sm" || size === "md" ? "lg" : size;
  if (rung === "tablet") return size === "xs" ? "sm" : size;
  return size;
}

// Must match the track's px-1 — the fallback indicator geometry reads it.
const CONTAINER_HORIZONTAL_PADDING = 4;
const INDICATOR_MARGIN = 1;

const computeInset = (segmentWidth: number) => {
  if (segmentWidth <= 0) {
    return 0;
  }
  const proportional = segmentWidth / 16;
  return Math.min(INDICATOR_MARGIN, proportional);
};

const toCssDimension = (value?: number | string | null): string | undefined => {
  if (value === null || value === undefined) {
    return undefined;
  }

  if (typeof value === "number") {
    return `${value}px`;
  }

  return value;
};

const MultiToggle: React.FC<MultiToggleProps> = ({
  options,
  value,
  onChange,
  size = "md",
  format = "desktop",
  tone,
  color,
  fullWidth = false,
  spring = "bouncy",
  springDuration,
  className,
  showOnlyActiveLabel = false,
  truncateOverflow,
  adaptiveWidth = false,
  optionMaxWidth,
  disabled,
  rounded = "lg",
  style: sharedButtonStyle,
  activeWidthStrategy = "auto",
  variant = "subtle",
  background = true,
  gap,
  separatorPadding = DEFAULT_SEPARATOR_PADDING,
  indicator = "solid",
  accentTone,
  accentColor,
  ...buttonProps
}) => {
  const renderIcon = useIconRenderer();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const measurementRefs = useRef<Array<HTMLDivElement | null>>([]);
  const hasCustomWidths =
    adaptiveWidth ||
    options.some(
      (option) =>
        !isSeparatorOption(option) &&
        !isHiddenOption(option) &&
        option.width !== undefined,
    );
  const [indicatorInlineStyle, setIndicatorInlineStyle] =
    useState<React.CSSProperties>();
  const [overflowLabels, setOverflowLabels] = useState<Array<string | undefined>>([]);
  const [maxOptionWidth, setMaxOptionWidth] = useState<number>();
  const parsedOptionMaxWidth = toCssDimension(optionMaxWidth);
  const shouldLockToMaxWidth = hasCustomWidths && activeWidthStrategy === "max";
  const controlRounded =
    rounded === "none"
      ? ""
      : rounded === "xs"
        ? "rounded-xs"
        : rounded === "sm"
          ? "rounded-sm"
          : rounded === "md"
            ? "rounded-md"
            : rounded === "lg"
              ? "rounded-lg"
              : rounded === "xl"
                ? "rounded-xl"
                : "rounded-full";

  // Inner indicator sits px-1/py-0.5 (4/2px) inside the track, so use one step smaller radius
  // to preserve consistent visual gap between track edge and indicator corners.
  const indicatorRounded =
    rounded === "none" || rounded === "xs"
      ? ""
      : rounded === "sm"
        ? "rounded-xs"
        : rounded === "md"
          ? "rounded-sm"
          : rounded === "lg"
            ? "rounded-md"
            : rounded === "xl"
              ? "rounded-lg"
              : "rounded-full";

  const optionCount = options.length ?? 0;
  // Separators are not radios: they take no segment slot, no indicator maths
  // and no keyboard step — they only occupy their own padded width. Hidden
  // options are absent outright, so the indicator maths must count and index
  // only what actually renders: a raw `options` index desyncs the pill the
  // moment any option stops being one.
  const separatorCount = options.reduce(
    (count, option) => count + (isSeparatorOption(option) ? 1 : 0),
    0,
  );
  const visibleRawIndices: number[] = [];
  options.forEach((option, index) => {
    if (!isSeparatorOption(option) && !isHiddenOption(option)) {
      visibleRawIndices.push(index);
    }
  });
  const usesFreeFlowLayout = separatorCount > 0 || gap !== undefined;
  // A group of nothing but separators would divide by zero in the fallback
  // pill maths below; it still has to render its rules, so clamp to one.
  const segmentCount = Math.max(1, visibleRawIndices.length);
  // The raw index of the selected option (-1 when the value matches nothing).
  const activeRawIndex = options.findIndex(
    (option) => !isSeparatorOption(option) && option.value === value,
  );
  // The keyboard cursor keeps the old clamp-to-first semantics for values
  // matching nothing — an unmoved arrow key needs somewhere to start from.
  const keyboardActiveIndex = Math.max(0, activeRawIndex);
  const matchedVisible = visibleRawIndices.findIndex(
    (rawIndex) => options[rawIndex].value === value,
  );
  const hasVisibleActive = matchedVisible !== -1;
  // The measured button the pill is positioned from: the match, or — for an
  // unmatched value — the first rendered segment, as before.
  const activeRefIndex = hasVisibleActive
    ? visibleRawIndices[matchedVisible]
    : visibleRawIndices.length > 0
      ? visibleRawIndices[0]
      : activeRawIndex;
  // The selected option exists but is hidden ⇒ the pill is withdrawn; it must
  // not freeze over the wrong segment (the old code's stale-geometry bail).
  const pillVisible =
    hasVisibleActive ||
    (activeRawIndex === -1 && visibleRawIndices.length > 0);
  // Index among rendered segments for the even-segment maths.
  const visibleActiveIndex = hasVisibleActive ? matchedVisible : 0;
  const resolvedSize = resolveRungSize(format, size);
  const sizeStyles = sizeTokens[resolvedSize] ?? sizeTokens.md;
  // `color` is the old name for `tone`.
  const resolvedTone = tone ?? color ?? "blue";
  // A selected option's own tone **owns the active state**: the pill, the
  // active ink and the focus ring resolve through it, and each `indicator`
  // mode keeps its identity — the tone simply swaps in for the group tone.
  // The track surface, hover and every untone-bearing part stay on the
  // group tone; an unmatched value or an untone option falls back to it.
  const activeOptionTone: TrueColor =
    activeRawIndex >= 0 && options[activeRawIndex].tone
      ? options[activeRawIndex].tone
      : resolvedTone;
  const resolvedAccent = accentTone ?? accentColor ?? activeOptionTone;
  const variantTokens = getMultiToggleVariantTokens(resolvedTone);
  // Only `softIndicator` is active-state territory on this record; `hover`
  // stays group-toned, so the active tokens are a separate resolution.
  const activeVariantTokens = getMultiToggleVariantTokens(activeOptionTone);
  const trigger = getSurfaceTriggerTokens(activeOptionTone);
  // The track is a surface, so its copy colour comes from the surface — a
  // hardcoded `text-neutral-600` is unreadable on `glass` over a photo.
  // With no track at all, the copy sits on the page, so it takes the solid pair.
  const surfaceText = getSurfaceTextTokens(background ? variant : "none");
  const trackClasses = getSurfaceVariantClasses(variant, resolvedTone);
  const activeTextClass =
    getMultiToggleVariantTokens(resolvedAccent).activeText;

  /**
   * The queue dot — an option's tone, permanently, before its icon. Fill is
   * the kit's shared `TrueColor` dot vocabulary (500 light / 400 dark), no
   * halo: the meaning is queued, not shouted. `data-multi-toggle-dot` is the
   * DOM fact the docs stage reads, parallel to `data-multi-toggle-label`.
   * `showToneDot: false` takes the dot away while leaving the tone itself
   * intact — the hue is then spent only while the option is selected.
   */
  const renderToneDot = (option: MultiToggleOption): ReactNode =>
    option.tone && option.showToneDot !== false ? (
      <span
        data-multi-toggle-dot={option.tone}
        className={classNames(
          "block shrink-0 rounded-full",
          sizeStyles.dot,
          getTrueColorDotClass(option.tone),
        )}
      />
    ) : null;

  /**
   * The active pill. All three carry a tone-following edge: a white pill on a
   * light track with only a soft shadow is nearly invisible — the selection
   * read as "the blue label" rather than as a moved pill.
   *
   * `solid` is the crispest (a raised card with a full-strength hairline),
   * `soft` tints the fill, `tonal` is the most washed. The tone is the active
   * option's own when it has one, the group's otherwise.
   */
  const indicatorClasses = {
    solid: `bg-white shadow-md border border-${activeOptionTone}-300 dark:bg-neutral-800 dark:border-${activeOptionTone}-500/50`,
    soft: `${activeVariantTokens.softIndicator} border border-${activeOptionTone}-300 dark:border-${activeOptionTone}-500/25`,
    tonal: `bg-${activeOptionTone}-500/15 dark:bg-${activeOptionTone}-400/20 border border-${activeOptionTone}-400/40 dark:border-${activeOptionTone}-300/20`,
  }[indicator];
  // The even-segment maths only holds when nothing breaks the evenness: a
  // separator or an item gap makes the segments unequal-spaced, so the pill is
  // positioned from the measured segment instead — which is exact either way.
  const usesSegmentLayout =
    fullWidth &&
    !hasCustomWidths &&
    !shouldLockToMaxWidth &&
    !usesFreeFlowLayout;
  optionRefs.current.length = optionCount;
  measurementRefs.current.length = optionCount;

  const indicatorStyle = useMemo(() => {
    const segmentExpression = `(100% - ${CONTAINER_HORIZONTAL_PADDING * 2}px) / ${segmentCount}`;
    const margin = INDICATOR_MARGIN;

    if (usesSegmentLayout) {
      return {
        width: `calc(${segmentExpression} - ${margin * 2}px)`,
        transform: `translateX(calc(${CONTAINER_HORIZONTAL_PADDING}px + ${visibleActiveIndex} * (${segmentExpression}) + ${margin}px))`,
        "--mt-opacity": pillVisible ? "1" : "0",
      } as React.CSSProperties;
    }

    const widthPercent = 100 / segmentCount;
    return {
      width: `calc(${widthPercent}% - ${margin * 2}px)`,
      transform: `translateX(calc(${visibleActiveIndex} * (100% / ${segmentCount}) + ${margin}px))`,
      "--mt-opacity": pillVisible ? "1" : "0",
    } as React.CSSProperties;
  }, [pillVisible, segmentCount, usesSegmentLayout, visibleActiveIndex]);

  const updateIndicatorPosition = useCallback(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    const labels = optionRefs.current.map((button) => {
      const label = button?.querySelector<HTMLElement>("[data-multi-toggle-label]");
      return truncateOverflow !== false && label && label.scrollWidth > label.clientWidth
        ? label.textContent ?? undefined
        : undefined;
    });
    setOverflowLabels((previous) =>
      previous.length === labels.length && previous.every((text, index) => text === labels[index])
        ? previous : labels,
    );

    const containerStyles = window.getComputedStyle(container);
    const paddingLeft = parseFloat(containerStyles?.paddingLeft ?? "0") || 0;
    const paddingRight = parseFloat(containerStyles?.paddingRight ?? "0") || 0;
    const containerInnerWidth = Math.max(
      0,
      container.clientWidth - paddingLeft - paddingRight,
    );

    // The selected option is hidden (or everything is): withdraw the pill —
    // geometry collapsed, alpha off. The old code bailed on the missing
    // button here and left the stale pill frozen over the wrong segment.
    if (!pillVisible) {
      setIndicatorInlineStyle(getMultiToggleMotionStyle(
        0, 0, container.clientWidth, paddingLeft, paddingRight, 0, false,
      ) as React.CSSProperties);
      return;
    }

    const activeButton = optionRefs.current[activeRefIndex];

    if (!activeButton) {
      return;
    }

    if (usesSegmentLayout) {
      const segmentWidth = containerInnerWidth / segmentCount;
      const inset = computeInset(segmentWidth);
      const indicatorWidth = Math.max(0, segmentWidth - inset * 2);
      const offset = paddingLeft + visibleActiveIndex * segmentWidth + inset;
      setIndicatorInlineStyle(getMultiToggleMotionStyle(
        offset, indicatorWidth, container.clientWidth, paddingLeft, paddingRight, inset,
      ) as React.CSSProperties);
      return;
    }

    const baseWidth =
      shouldLockToMaxWidth && maxOptionWidth
        ? maxOptionWidth
        : activeButton.offsetWidth;
    const inset = computeInset(baseWidth);
    const indicatorWidth = Math.max(
      0,
      Math.min(baseWidth, containerInnerWidth) - inset * 2,
    );
    // offsetLeft is relative to the container's border-box edge (same as `absolute left-0`),
    // so do NOT subtract paddingLeft — that would shift the pill left and create unequal gutters.
    let offset = activeButton.offsetLeft + inset;
    const maxOffset = Math.max(
      inset,
      container.clientWidth - indicatorWidth - inset,
    );
    offset = Math.min(Math.max(offset, inset), maxOffset);

    setIndicatorInlineStyle(getMultiToggleMotionStyle(
      offset, indicatorWidth, container.clientWidth, paddingLeft, paddingRight, inset,
    ) as React.CSSProperties);
  }, [
    activeRefIndex,
    pillVisible,
    shouldLockToMaxWidth,
    maxOptionWidth,
    segmentCount,
    usesSegmentLayout,
    visibleActiveIndex,
    truncateOverflow,
  ]);

  const optionsSignature = useMemo(
    () =>
      options
        .map((option) => {
          const labelSignature =
            typeof option.label === "string"
              ? option.label
              : option.label !== undefined
                ? "node"
                : "";
          return `${option.value ?? ""}:${option.type ?? ""}:${option.width ?? ""}:${option.hidden ? "h" : ""}:${labelSignature}`;
        })
        .join("|"),
    [options],
  );

  // The layout effect re-measures when anything that moves a segment changes:
  // the options themselves, or the spacing that sits between them.
  const layoutSignature = useMemo(
    () =>
      `${optionsSignature}:${gap ?? ""}:${separatorPadding}:${background}`,
    [optionsSignature, gap, separatorPadding, background],
  );

  useLayoutEffect(() => {
    if (!shouldLockToMaxWidth) {
      setMaxOptionWidth(undefined);
      return;
    }

    const container = containerRef.current;
    if (!container) {
      return;
    }

    const containerStyles = window.getComputedStyle(container);
    const paddingLeft = parseFloat(containerStyles?.paddingLeft ?? "0") || 0;
    const paddingRight = parseFloat(containerStyles?.paddingRight ?? "0") || 0;
    const containerInnerWidth = Math.max(
      0,
      container.clientWidth - paddingLeft - paddingRight,
    );

    const widths = measurementRefs.current.map(
      (node) => node?.offsetWidth ?? 0,
    );
    const largestWidth = widths.reduce(
      (currentMax, width) => (width > currentMax ? width : currentMax),
      0,
    );
    const constrainedWidth = Math.min(largestWidth, containerInnerWidth);

    setMaxOptionWidth(constrainedWidth || undefined);
  }, [shouldLockToMaxWidth, layoutSignature, resolvedSize, optionMaxWidth]);

  useLayoutEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    updateIndicatorPosition();

    const handleWindowResize = () => {
      updateIndicatorPosition();
    };

    let resizeObserver: ResizeObserver | undefined;

    if (typeof ResizeObserver !== "undefined") {
      resizeObserver = new ResizeObserver(() => {
        updateIndicatorPosition();
      });

      if (containerRef.current) {
        resizeObserver.observe(containerRef.current);
      }

      optionRefs.current.forEach((button) => {
        if (button) {
          resizeObserver?.observe(button);
        }
      });
    }

    window.addEventListener("resize", handleWindowResize);

    return () => {
      window.removeEventListener("resize", handleWindowResize);
      resizeObserver?.disconnect();
    };
  }, [
    layoutSignature,
    optionMaxWidth,
    updateIndicatorPosition,
    shouldLockToMaxWidth,
    maxOptionWidth,
  ]);

  /**
   * A pill appearing or vanishing is a jump, not a journey: whichever way
   * `pillVisible` flips, that one render carries `data-mt-jump`, which kills
   * the custom-property transition so the geometry lands instantly instead of
   * sliding across the track (or sliding half-visible under a fade). Cleared
   * two frames later, once the snapped geometry has been committed.
   */
  const [indicatorJump, setIndicatorJump] = useState(false);
  const previousPillVisibleRef = useRef<boolean | undefined>(undefined);

  useLayoutEffect(() => {
    const previous = previousPillVisibleRef.current;
    if (previous !== undefined && previous !== pillVisible) {
      setIndicatorJump(true);
    }
    previousPillVisibleRef.current = pillVisible;
  }, [pillVisible]);

  useEffect(() => {
    if (!indicatorJump || typeof window === "undefined") {
      return;
    }
    let secondFrame = 0;
    const firstFrame = window.requestAnimationFrame(() => {
      secondFrame = window.requestAnimationFrame(() => setIndicatorJump(false));
    });
    return () => {
      window.cancelAnimationFrame(firstFrame);
      window.cancelAnimationFrame(secondFrame);
    };
  }, [indicatorJump]);

  /**
   * Arrow-key navigation. The component already used a roving tabindex (only
   * the active option is tabbable) but handled no keys, so a keyboard user
   * could reach the group and then had no way to change the selection — the
   * one interaction a radiogroup exists for.
   */
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      const step =
        event.key === "ArrowRight" || event.key === "ArrowDown"
          ? 1
          : event.key === "ArrowLeft" || event.key === "ArrowUp"
            ? -1
            : 0;
      if (step === 0 && event.key !== "Home" && event.key !== "End") return;
      event.preventDefault();

      const selectable = options
        .map((option, index) => ({ option, index }))
        .filter(
          ({ option }) =>
            !isSeparatorOption(option) &&
            !isHiddenOption(option) &&
            !option.disabled &&
            !disabled,
        );
      if (selectable.length === 0) return;

      const commit = (target: { option: MultiToggleOption; index: number }) => {
        if (target.option.value === undefined) return;
        onChange(target.option.value);
        optionRefs.current[target.index]?.focus();
      };

      if (event.key === "Home" || event.key === "End") {
        commit(
          event.key === "Home"
            ? selectable[0]
            : selectable[selectable.length - 1],
        );
        return;
      }

      const current = selectable.findIndex(
        ({ index }) => index === keyboardActiveIndex,
      );
      // Wraps at both ends, which is what the radiogroup pattern specifies.
      commit(selectable[(current + step + selectable.length) % selectable.length]);
    },
    [options, disabled, keyboardActiveIndex, onChange],
  );

  // Auto width grows to the labels until the parent constrains the track.
  // Segments then shrink and ellipsize, just as they do in full-width mode.
  const shouldTruncate = truncateOverflow ?? true;
  const computedIndicatorStyle = indicatorInlineStyle ?? indicatorStyle;
  const springConfig = CONTROL_SPRING_TOKENS[spring] ?? CONTROL_SPRING_TOKENS.bouncy;

  return (
    <div
      ref={containerRef}
      className={classNames(
        "multi-toggle relative inline-flex min-w-0 max-w-full box-border select-none items-center px-1 py-0.5",
        background && trackClasses,
        controlRounded,
        sizeStyles.track,
        fullWidth && "w-full",
        disabled && "opacity-60 cursor-not-allowed",
        className,
      )}
      style={
        {
          "--mt-spring-easing": springConfig.easing,
          "--mt-spring-duration": `${springDuration ?? springConfig.duration}ms`,
          // Flex gap never touches the outer edges — the first and last
          // segments keep the track's own padding alone.
          ...(gap !== undefined ? { columnGap: `${gap}px` } : undefined),
        } as React.CSSProperties
      }
      role="radiogroup"
      aria-disabled={disabled}
      {...buttonProps}
    >
      <span
        className={classNames(
          "pointer-events-none absolute left-0 flex items-center justify-center multi-toggle-indicator",
          sizeStyles.indicatorInset,
          sizeStyles.paddingY,
        )}
        style={computedIndicatorStyle ?? indicatorStyle}
        data-mt-jump={indicatorJump ? "" : undefined}
      >
        <span
          className={classNames(
            "h-full w-full multi-toggle-indicator-fill",
            indicatorRounded,
            indicatorClasses,
          )}
        />
      </span>

      {shouldLockToMaxWidth && (
        <div
          aria-hidden
          style={{
            position: "absolute",
            visibility: "hidden",
            pointerEvents: "none",
            whiteSpace: "nowrap",
            height: 0,
            overflow: "hidden",
          }}
        >
          {options.map((option, index) => {
            if (isSeparatorOption(option)) {
              return null;
            }
            // A hidden label must not feed `maxOptionWidth` — its measurement
            // slot is nulled so the widest *rendered* segment wins.
            if (isHiddenOption(option)) {
              measurementRefs.current[index] = null;
              return null;
            }
            const measurementStyle: React.CSSProperties = {};
            if (option.width && option.width !== "auto") {
              const targetWidth = toCssDimension(option.width);
              if (targetWidth) {
                measurementStyle.width = targetWidth;
              }
            }
            if (parsedOptionMaxWidth) {
              measurementStyle.maxWidth = parsedOptionMaxWidth;
            }

            return (
              <div
                key={`measure-${option.value}`}
                ref={(node) => {
                  measurementRefs.current[index] = node;
                }}
                className={classNames(
                  "inline-flex min-w-0 items-center justify-center rounded-full",
                  sizeStyles.cell,
                  sizeStyles.gap,
                )}
                style={measurementStyle}
              >
                <span
                  className={classNames(
                    "flex min-w-0 max-w-full items-center justify-center",
                    sizeStyles.gap,
                  )}
                >
                  {renderToneDot(option)}
                  {option.icon &&
                    renderIcon(option.icon, size as IconSize, sizeStyles.icon)}
                  {option.label && (
                    <span className={classNames(sizeStyles.label, "min-w-0")}>
                      {option.label}
                    </span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {options.map((option, index) => {
        if (isHiddenOption(option)) {
          // Absent outright — separators included: no button, no rule, no
          // tooltip, no ref. The segments close ranks and the keyboard never
          // meets it.
          optionRefs.current[index] = null;
          return null;
        }

        if (isSeparatorOption(option)) {
          // No ref, no radio — just a hairline. Its own padding is the only
          // space around it: the item gap is cancelled on both sides so the
          // neighbouring segment never pays gap *plus* separator padding.
          optionRefs.current[index] = null;
          return (
            <span
              key={`separator-${index}`}
              role="separator"
              aria-orientation="vertical"
              className={classNames(
                "multi-toggle-separator pointer-events-none flex shrink-0 items-stretch self-stretch",
                sizeStyles.separator,
              )}
              style={{
                paddingLeft: separatorPadding,
                paddingRight: separatorPadding,
                ...(gap ? { marginLeft: -gap, marginRight: -gap } : undefined),
              }}
            >
              <span className={classNames("w-0 border-l", surfaceText.divider)} />
            </span>
          );
        }

        const isActive = option.value == value;
        const optionDisabled = disabled || option.disabled;
        const applyCustomWidth =
          hasCustomWidths && (!showOnlyActiveLabel || isActive);
        const customWidthValue =
          option.width !== undefined
            ? option.width
            : adaptiveWidth && applyCustomWidth
              ? "auto"
              : undefined;
        let buttonStyle: React.CSSProperties | undefined;

        if (applyCustomWidth) {
          buttonStyle = {
            flex: "0 1 auto",
            minWidth: 0,
          };

          if (customWidthValue && customWidthValue !== "auto") {
            const targetWidth = toCssDimension(customWidthValue);
            if (targetWidth) {
              buttonStyle.flex = "0 0 auto";
              buttonStyle.width = targetWidth;
            }
          }

          if (parsedOptionMaxWidth) {
            buttonStyle.maxWidth = parsedOptionMaxWidth;
          }
        }

        if (shouldLockToMaxWidth && isActive && maxOptionWidth) {
          if (!buttonStyle) {
            buttonStyle = {
              flex: "0 0 auto",
              minWidth: 0,
            };
          } else {
            buttonStyle.flex = "0 0 auto";
          }
          buttonStyle.width = `${maxOptionWidth}px`;
          if (parsedOptionMaxWidth) {
            buttonStyle.maxWidth = parsedOptionMaxWidth;
          }
        }

        const mergedStyle =
          sharedButtonStyle || buttonStyle
            ? {
                ...(sharedButtonStyle ?? {}),
                ...(buttonStyle ?? {}),
              }
            : undefined;

        return (
          <TooltipWrapper
            key={option.value ?? `option-${index}`}
            text={overflowLabels[index]}
          >
          <button
            ref={(node) => {
              optionRefs.current[index] = node;
            }}
            key={option.value ?? `option-${index}`}
            type="button"
            className={classNames(
              "relative z-[1] flex min-w-0 items-center justify-center transition-colors duration-150",
              controlRounded,
              sizeStyles.cell,
              sizeStyles.gap,
              fullWidth && !hasCustomWidths ? "flex-1" : "flex-initial",
              trigger.focusRing,
              optionDisabled
                ? classNames(surfaceText.muted, "cursor-not-allowed opacity-60")
                : classNames(
                    "cursor-pointer",
                    isActive ? activeTextClass : surfaceText.body,
                    variantTokens.hover,
                  ),
            )}
            onClick={() => {
              if (
                optionDisabled ||
                option.value === undefined ||
                option.value === value
              ) {
                return;
              }
              onChange(option.value);
            }}
            disabled={optionDisabled}
            // `role="radio"` takes `aria-checked`. It also carried
            // `aria-pressed`, which belongs to a toggle button — a screen
            // reader announced the state twice, in two different vocabularies.
            role="radio"
            aria-checked={isActive}
            tabIndex={optionDisabled ? -1 : isActive ? 0 : -1}
            onKeyDown={handleKeyDown}
            style={mergedStyle}
          >
            <span
              className={classNames(
                "flex min-w-0 max-w-full items-center justify-center",
                sizeStyles.gap,
              )}
            >
              {renderToneDot(option)}
              {option.icon &&
                renderIcon(option.icon, size as IconSize, sizeStyles.icon)}
              {option.label && (!showOnlyActiveLabel || isActive) && (
                <span
                  className={classNames(
                    sizeStyles.label,
                    "min-w-0 px-1 text-center leading-tight block",
                    shouldTruncate ? "truncate" : "whitespace-nowrap",
                  )}
                  data-multi-toggle-label=""
                >
                  {option.label}
                </span>
              )}
            </span>
          </button>
          </TooltipWrapper>
        );
      })}
    </div>
  );
};

MultiToggle.displayName = "MultiToggle";

export default MultiToggle;
