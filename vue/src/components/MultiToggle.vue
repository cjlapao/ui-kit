<script lang="ts">
import type { CSSProperties, VNode } from "vue";
import {
  DEFAULT_SEPARATOR_PADDING,
  getMultiToggleMotionStyle,
} from "../../../common/theme/multiToggleMotion";
import {
  CONTROL_SPRING_TOKENS,
  type ControlSpring,
} from "../../../common/theme/springs";
import {
  SURFACE_VARIANTS,
  type ControlSize,
  type SurfaceVariant,
  type TrueColor,
} from "../theme/Theme";

/**
 * The shared control scale. Was a component-local `sm | md | lg`, so a toggle
 * could not line up with the `xs` or `xl` Button beside it.
 */
export type MultiToggleSize = ControlSize;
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
 * actually describing, now separated from the track's surface.
 */
export const MULTI_TOGGLE_INDICATORS = ["solid", "soft", "tonal"] as const;
export type MultiToggleIndicator = (typeof MULTI_TOGGLE_INDICATORS)[number];

type LiteralUnion<T extends U, U = string> = T | (U & Record<never, never>);

export type MultiToggleOptionWidth = number | LiteralUnion<"auto">;
export type MultiToggleActiveWidthStrategy = "auto" | "max";

export interface MultiToggleOption {
  /** The radio's value. Required for a segment; ignored on a separator. */
  value?: string;
  label?: string | number | VNode;
  icon?: string | VNode;
  disabled?: boolean;
  /**
   * Takes the option out of the track entirely — no render, no measurement,
   * no tab stop, skipped by keyboard navigation. The group's `modelValue` is
   * never touched: a hidden option may stay the selected one, in which case
   * the indicator is withdrawn (it jumps, it never slides) until the option
   * or the selection comes back.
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

export interface MultiToggleProps {
  options: MultiToggleOption[];
  modelValue: string;
  rounded?: MultiToggleShape;

  size?: MultiToggleSize;
  color?: TrueColor;
  fullWidth?: boolean;
  /** Spring preset shared with ExpandableButton. @default "bouncy" */
  spring?: ControlSpring;
  /** Override the spring duration in milliseconds. */
  springDuration?: number;
  showOnlyActiveLabel?: boolean;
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
  /** Accent for the indicator, the active label and the focus ring. @default "blue" */
  tone?: TrueColor;
  /** Overrides the active option's text tone. */
  accentTone?: TrueColor;
  /** @deprecated Use `accentTone`. */
  accentColor?: TrueColor;
  disabled?: boolean;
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

const measurementContainerStyle: CSSProperties = {
  position: "absolute",
  visibility: "hidden",
  pointerEvents: "none",
  whiteSpace: "nowrap",
  height: 0,
  overflow: "hidden",
};
</script>

<script setup lang="ts">
import {
  computed,
  onMounted,
  onUnmounted,
  ref,
  watch,
  type ComponentPublicInstance,
} from "vue";
import classNames from "classnames";
import { useIconRenderer } from "../contexts/IconContext";
import {
  getMultiToggleVariantTokens,
  getSurfaceTextTokens,
  getSurfaceTriggerTokens,
  getSurfaceVariantClasses,
  getTrueColorDotClass,
} from "../theme/Theme";
import type { IconSize } from "../types/Icon";
import { useClassAttrs } from "../utils/attrsUtils";
import VNodeRenderer from "./internal/VNodeRenderer";
import TooltipWrapper from "./TooltipWrapper.vue";

defineOptions({ name: "MultiToggle", inheritAttrs: false });

const props = withDefaults(defineProps<MultiToggleProps>(), {
  size: "md",
  color: "blue",
  fullWidth: false,
  truncateOverflow: undefined,
  spring: "bouncy",
  showOnlyActiveLabel: false,
  adaptiveWidth: false,
  rounded: "lg",
  activeWidthStrategy: "auto",
  variant: "subtle",
  background: true,
  gap: undefined,
  separatorPadding: DEFAULT_SEPARATOR_PADDING,
  indicator: "solid",
});

const emit = defineEmits<{
  (e: "update:modelValue", value: string): void;
  (e: "change", value: string): void;
}>();

const { classAttr, restAttrs } = useClassAttrs();
const renderIconFn = useIconRenderer();

const containerRef = ref<HTMLDivElement | null>(null);
const optionRefs: Array<HTMLButtonElement | null> = [];
const measurementRefs: Array<HTMLDivElement | null> = [];

const setOptionRef = (
  el: Element | ComponentPublicInstance | null,
  index: number,
) => {
  optionRefs[index] = (el as HTMLButtonElement | null) ?? null;
};

const setMeasurementRef = (
  el: Element | ComponentPublicInstance | null,
  index: number,
) => {
  measurementRefs[index] = (el as HTMLDivElement | null) ?? null;
};

const hasCustomWidths = computed(
  () =>
    props.adaptiveWidth ||
    props.options.some(
      (option) =>
        !isSeparatorOption(option) &&
        !isHiddenOption(option) &&
        option.width !== undefined,
    ),
);
const indicatorInlineStyle = ref<CSSProperties | undefined>();
const overflowLabels = ref<Array<string | undefined>>([]);
const maxOptionWidth = ref<number | undefined>();
const parsedOptionMaxWidth = computed(() =>
  toCssDimension(props.optionMaxWidth),
);
const shouldLockToMaxWidth = computed(
  () => hasCustomWidths.value && props.activeWidthStrategy === "max",
);
const controlRounded = computed(() =>
  props.rounded === "none"
    ? ""
    : props.rounded === "xs"
      ? "rounded-xs"
      : props.rounded === "sm"
        ? "rounded-sm"
        : props.rounded === "md"
          ? "rounded-md"
          : props.rounded === "lg"
            ? "rounded-lg"
            : props.rounded === "xl"
              ? "rounded-xl"
              : "rounded-full",
);

// Inner indicator sits px-1/py-0.5 (4/2px) inside the track, so use one step smaller radius
// to preserve consistent visual gap between track edge and indicator corners.
const indicatorRounded = computed(() =>
  props.rounded === "none" || props.rounded === "xs"
    ? ""
    : props.rounded === "sm"
      ? "rounded-xs"
      : props.rounded === "md"
        ? "rounded-sm"
        : props.rounded === "lg"
          ? "rounded-md"
          : props.rounded === "xl"
            ? "rounded-lg"
            : "rounded-full",
);

const optionCount = computed(() => props.options.length ?? 0);
// Separators are not radios: they take no segment slot, no indicator maths
// and no keyboard step — they only occupy their own padded width. Hidden
// options are absent outright, so the indicator maths must count and index
// only what actually renders: a raw `options` index desyncs the pill the
// moment any option stops being one.
const separatorCount = computed(() =>
  props.options.reduce(
    (count, option) => count + (isSeparatorOption(option) ? 1 : 0),
    0,
  ),
);
const visibleRawIndices = computed(() => {
  const indices: number[] = [];
  props.options.forEach((option, index) => {
    if (!isSeparatorOption(option) && !isHiddenOption(option)) {
      indices.push(index);
    }
  });
  return indices;
});
const usesFreeFlowLayout = computed(
  () => separatorCount.value > 0 || props.gap !== undefined,
);
// A group of nothing but separators would divide by zero in the fallback pill
// maths below; it still has to render its rules, so clamp to one.
const segmentCount = computed(() =>
  Math.max(1, visibleRawIndices.value.length),
);
// The raw index of the selected option (-1 when the value matches nothing).
const activeRawIndex = computed(
  () =>
    props.options.findIndex(
      (option) =>
        !isSeparatorOption(option) && option.value === props.modelValue,
    ),
);
// The keyboard cursor keeps the old clamp-to-first semantics for values
// matching nothing — an unmoved arrow key needs somewhere to start from.
const keyboardActiveIndex = computed(() => Math.max(0, activeRawIndex.value));
const matchedVisible = computed(() =>
  visibleRawIndices.value.findIndex(
    (rawIndex) => props.options[rawIndex].value === props.modelValue,
  ),
);
const hasVisibleActive = computed(() => matchedVisible.value !== -1);
// The measured button the pill is positioned from: the match, or — for an
// unmatched value — the first rendered segment, as before.
const activeRefIndex = computed(() =>
  hasVisibleActive.value
    ? visibleRawIndices.value[matchedVisible.value]
    : visibleRawIndices.value.length > 0
      ? visibleRawIndices.value[0]
      : activeRawIndex.value,
);
// The selected option exists but is hidden ⇒ the pill is withdrawn; it must
// not freeze over the wrong segment (the old code's stale-geometry bail).
const pillVisible = computed(
  () =>
    hasVisibleActive.value ||
    (activeRawIndex.value === -1 && visibleRawIndices.value.length > 0),
);
// Index among rendered segments for the even-segment maths.
const visibleActiveIndex = computed(() =>
  hasVisibleActive.value ? matchedVisible.value : 0,
);
const sizeStyles = computed(() => sizeTokens[props.size] ?? sizeTokens.md);
// `color` is the old name for `tone`.
const resolvedTone = computed(() => props.tone ?? props.color ?? "blue");
// A selected option's own tone **owns the active state**: the pill, the
// active ink and the focus ring resolve through it, and each `indicator`
// mode keeps its identity — the tone simply swaps in for the group tone.
// The track surface, hover and every untone-bearing part stay on the group
// tone; an unmatched value or an untone option falls back to it.
const activeOptionTone = computed(() => {
  const active =
    activeRawIndex.value >= 0 ? props.options[activeRawIndex.value] : undefined;
  return active?.tone ?? resolvedTone.value;
});
const resolvedAccent = computed(
  () => props.accentTone ?? props.accentColor ?? activeOptionTone.value,
);
const variantTokens = computed(() =>
  getMultiToggleVariantTokens(resolvedTone.value),
);
// Only `softIndicator` is active-state territory on this record; `hover`
// stays group-toned, so the active tokens are a separate resolution.
const activeVariantTokens = computed(() =>
  getMultiToggleVariantTokens(activeOptionTone.value),
);
const trigger = computed(() =>
  getSurfaceTriggerTokens(activeOptionTone.value),
);
// The track is a surface, so its copy colour comes from the surface — a
// hardcoded `text-neutral-600` is unreadable on `glass` over a photo.
// With no track at all, the copy sits on the page, so it takes the solid pair.
const surfaceText = computed(() =>
  getSurfaceTextTokens(props.background === false ? "none" : props.variant),
);
const trackClasses = computed(() =>
  getSurfaceVariantClasses(props.variant, resolvedTone.value),
);

/**
 * The queue dot — an option's tone, permanently, before its icon. Fill is
 * the kit's shared `TrueColor` dot vocabulary (500 light / 400 dark), no
 * halo: the meaning is queued, not shouted. `data-multi-toggle-dot` is the
 * DOM fact the docs stage reads, parallel to `data-multi-toggle-label`.
 */
const toneDotClass = (option: MultiToggleOption): string | null =>
  option.tone
    ? classNames(
        "block shrink-0 rounded-full",
        sizeStyles.value.dot,
        getTrueColorDotClass(option.tone),
      )
    : null;

/**
 * The active pill. All three carry a tone-following edge: a white pill on a
 * light track with only a soft shadow is nearly invisible — the selection read
 * as "the blue label" rather than as a moved pill.
 *
 * `solid` is the crispest (a raised card with a full-strength hairline),
 * `soft` tints the fill, `tonal` is the most washed. The tone is the active
 * option's own when it has one, the group's otherwise.
 */
const indicatorClasses = computed(() => {
  const t = activeOptionTone.value;
  return {
    solid: `bg-white shadow-md border border-${t}-300 dark:bg-neutral-800 dark:border-${t}-500/50`,
    soft: `${activeVariantTokens.value.softIndicator} border border-${t}-300 dark:border-${t}-500/25`,
    tonal: `bg-${t}-500/15 dark:bg-${t}-400/20 border border-${t}-400/40 dark:border-${t}-300/20`,
  }[props.indicator];
});
const activeTextClass = computed(
  () => getMultiToggleVariantTokens(resolvedAccent.value).activeText,
);
// The even-segment maths only holds when nothing breaks the evenness: a
// separator or an item gap makes the segments unequal-spaced, so the pill is
// positioned from the measured segment instead — which is exact either way.
const usesSegmentLayout = computed(
  () =>
    props.fullWidth &&
    !hasCustomWidths.value &&
    !shouldLockToMaxWidth.value &&
    !usesFreeFlowLayout.value,
);

const indicatorStyle = computed<CSSProperties>(() => {
  const segmentExpression = `(100% - ${CONTAINER_HORIZONTAL_PADDING * 2}px) / ${segmentCount.value}`;
  const margin = INDICATOR_MARGIN;

  if (usesSegmentLayout.value) {
    return {
      width: `calc(${segmentExpression} - ${margin * 2}px)`,
      transform: `translateX(calc(${CONTAINER_HORIZONTAL_PADDING}px + ${visibleActiveIndex.value} * (${segmentExpression}) + ${margin}px))`,
      "--mt-opacity": pillVisible.value ? "1" : "0",
    };
  }

  const widthPercent = 100 / segmentCount.value;
  return {
    width: `calc(${widthPercent}% - ${margin * 2}px)`,
    transform: `translateX(calc(${visibleActiveIndex.value} * (100% / ${segmentCount.value}) + ${margin}px))`,
    "--mt-opacity": pillVisible.value ? "1" : "0",
  };
});

const updateIndicatorPosition = () => {
  const container = containerRef.value;

  if (!container) {
    return;
  }

  overflowLabels.value = optionRefs.map((button) => {
    const label = button?.querySelector<HTMLElement>("[data-multi-toggle-label]");
    return props.truncateOverflow !== false && label && label.scrollWidth > label.clientWidth
      ? label.textContent ?? undefined : undefined;
  });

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
  if (!pillVisible.value) {
    indicatorInlineStyle.value = getMultiToggleMotionStyle(
      0, 0, container.clientWidth, paddingLeft, paddingRight, 0, false,
    );
    return;
  }

  const activeButton = optionRefs[activeRefIndex.value];

  if (!activeButton) {
    return;
  }

  if (usesSegmentLayout.value) {
    const segmentWidth = containerInnerWidth / segmentCount.value;
    const inset = computeInset(segmentWidth);
    const indicatorWidth = Math.max(0, segmentWidth - inset * 2);
    const offset = paddingLeft + visibleActiveIndex.value * segmentWidth + inset;
    indicatorInlineStyle.value = getMultiToggleMotionStyle(
      offset, indicatorWidth, container.clientWidth, paddingLeft, paddingRight, inset,
    );
    return;
  }

  const baseWidth =
    shouldLockToMaxWidth.value && maxOptionWidth.value
      ? maxOptionWidth.value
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

  indicatorInlineStyle.value = getMultiToggleMotionStyle(
    offset, indicatorWidth, container.clientWidth, paddingLeft, paddingRight, inset,
  );
};

const optionsSignature = computed(() =>
  props.options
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
);

// The measuring and positioning watches re-run when anything that moves a
// segment changes: the options themselves, or the spacing between them.
const layoutSignature = computed(
  () =>
    `${optionsSignature.value}:${props.gap ?? ""}:${props.separatorPadding}:${props.background}`,
);

const measureMaxWidth = () => {
  optionRefs.length = optionCount.value;
  measurementRefs.length = optionCount.value;

  if (!shouldLockToMaxWidth.value) {
    maxOptionWidth.value = undefined;
    return;
  }

  const container = containerRef.value;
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

  const widths = measurementRefs.map((node) => node?.offsetWidth ?? 0);
  const largestWidth = widths.reduce(
    (currentMax, width) => (width > currentMax ? width : currentMax),
    0,
  );
  const constrainedWidth = Math.min(largestWidth, containerInnerWidth);

  maxOptionWidth.value = constrainedWidth || undefined;
};

let resizeObserver: ResizeObserver | undefined;

/**
 * A pill appearing or vanishing is a jump, not a journey: whichever way
 * `pillVisible` flips, that one render carries `data-mt-jump`, which kills
 * the custom-property transition so the geometry lands instantly instead of
 * sliding across the track (or sliding half-visible under a fade). Cleared
 * two frames later, once the snapped geometry has been committed.
 */
const indicatorJump = ref(false);

watch(pillVisible, (current, previous) => {
  if (previous !== undefined && previous !== current) {
    indicatorJump.value = true;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        indicatorJump.value = false;
      });
    });
  }
});

const handleWindowResize = () => {
  updateIndicatorPosition();
};

const attachResizeObserver = () => {
  resizeObserver?.disconnect();
  resizeObserver = undefined;

  if (typeof ResizeObserver === "undefined") {
    return;
  }

  resizeObserver = new ResizeObserver(() => {
    updateIndicatorPosition();
  });

  if (containerRef.value) {
    resizeObserver.observe(containerRef.value);
  }

  optionRefs.forEach((button) => {
    if (button) {
      resizeObserver?.observe(button);
    }
  });
};

watch(
  [
    shouldLockToMaxWidth,
    layoutSignature,
    () => props.size,
    () => props.optionMaxWidth,
  ],
  () => {
    measureMaxWidth();
  },
  { flush: "post" },
);

watch(
  [
    layoutSignature,
    () => props.optionMaxWidth,
    pillVisible,
    activeRefIndex,
    visibleActiveIndex,
    () => props.truncateOverflow,
    shouldLockToMaxWidth,
    maxOptionWidth,
    optionCount,
    usesSegmentLayout,
  ],
  () => {
    updateIndicatorPosition();
    attachResizeObserver();
  },
  { flush: "post" },
);

onMounted(() => {
  if (typeof window === "undefined") {
    return;
  }

  measureMaxWidth();
  updateIndicatorPosition();
  attachResizeObserver();
  window.addEventListener("resize", handleWindowResize);
});

onUnmounted(() => {
  if (typeof window !== "undefined") {
    window.removeEventListener("resize", handleWindowResize);
  }
  resizeObserver?.disconnect();
});

const shouldTruncate = computed(() => props.truncateOverflow ?? true);
const containerStyle = computed<CSSProperties>(() => {
  const config = CONTROL_SPRING_TOKENS[props.spring] ?? CONTROL_SPRING_TOKENS.bouncy;
  return {
    "--mt-spring-easing": config.easing,
    "--mt-spring-duration": `${props.springDuration ?? config.duration}ms`,
    // Flex gap never touches the outer edges — the first and last segments
    // keep the track's own padding alone.
    ...(props.gap !== undefined ? { columnGap: `${props.gap}px` } : undefined),
  };
});
const computedIndicatorStyle = computed(
  () => indicatorInlineStyle.value ?? indicatorStyle.value,
);

const containerClass = computed(() =>
  classNames(
    "multi-toggle relative inline-flex min-w-0 max-w-full box-border select-none items-center px-1 py-0.5",
    props.background && trackClasses.value,
    controlRounded.value,
    sizeStyles.value.track,
    props.fullWidth && "w-full",
    props.disabled && "opacity-60 cursor-not-allowed",
    classAttr.value,
  ),
);

const indicatorWrapperClass = computed(() =>
  classNames(
    "pointer-events-none absolute left-0 flex items-center justify-center multi-toggle-indicator",
    sizeStyles.value.indicatorInset,
    sizeStyles.value.paddingY,
  ),
);

const indicatorClass = computed(() =>
  classNames(
    "h-full w-full multi-toggle-indicator-fill",
    indicatorRounded.value,
    indicatorClasses.value,
  ),
);

/* No ref, no radio — just a hairline. Its own padding is the only space
 * around it: the item gap is cancelled on both sides so the neighbouring
 * segment never pays gap *plus* separator padding. */
const separatorClass = computed(() =>
  classNames(
    "multi-toggle-separator pointer-events-none flex shrink-0 items-stretch self-stretch",
    sizeStyles.value.separator,
  ),
);

const separatorRuleClass = computed(() =>
  classNames("w-0 border-l", surfaceText.value.divider),
);

const separatorStyle = computed<CSSProperties>(() => ({
  paddingLeft: `${props.separatorPadding}px`,
  paddingRight: `${props.separatorPadding}px`,
  ...(props.gap
    ? { marginLeft: `${-props.gap}px`, marginRight: `${-props.gap}px` }
    : undefined),
}));

const measurementStyle = (option: MultiToggleOption): CSSProperties => {
  const style: CSSProperties = {};
  if (option.width && option.width !== "auto") {
    const targetWidth = toCssDimension(option.width);
    if (targetWidth) {
      style.width = targetWidth;
    }
  }
  if (parsedOptionMaxWidth.value) {
    style.maxWidth = parsedOptionMaxWidth.value;
  }
  return style;
};

const isOptionDisabled = (option: MultiToggleOption) =>
  props.disabled || option.disabled;

const optionClass = (option: MultiToggleOption) => {
  const isActive = option.value === props.modelValue;
  const optionDisabled = isOptionDisabled(option);
  return classNames(
    "relative z-[1] flex min-w-0 items-center justify-center transition-colors duration-150",
    controlRounded.value,
    sizeStyles.value.cell,
    sizeStyles.value.gap,
    props.fullWidth && !hasCustomWidths.value ? "flex-1" : "flex-initial",
    trigger.value.focusRing,
    optionDisabled
      ? classNames(surfaceText.value.muted, "cursor-not-allowed opacity-60")
      : classNames(
          "cursor-pointer",
          isActive ? activeTextClass.value : surfaceText.value.body,
          variantTokens.value.hover,
        ),
  );
};

const optionStyle = (option: MultiToggleOption): CSSProperties | undefined => {
  const isActive = option.value === props.modelValue;
  const applyCustomWidth =
    hasCustomWidths.value && (!props.showOnlyActiveLabel || isActive);
  const customWidthValue =
    option.width !== undefined
      ? option.width
      : props.adaptiveWidth && applyCustomWidth
        ? "auto"
        : undefined;
  let buttonStyle: CSSProperties | undefined;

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

    if (parsedOptionMaxWidth.value) {
      buttonStyle.maxWidth = parsedOptionMaxWidth.value;
    }
  }

  if (shouldLockToMaxWidth.value && isActive && maxOptionWidth.value) {
    if (!buttonStyle) {
      buttonStyle = {
        flex: "0 0 auto",
        minWidth: 0,
      };
    } else {
      buttonStyle.flex = "0 0 auto";
    }
    buttonStyle.width = `${maxOptionWidth.value}px`;
    if (parsedOptionMaxWidth.value) {
      buttonStyle.maxWidth = parsedOptionMaxWidth.value;
    }
  }

  return buttonStyle;
};

/**
 * Arrow-key navigation. The component already used a roving tabindex (only the
 * active option is tabbable) but handled no keys, so a keyboard user could
 * reach the group and then had no way to change the selection — the one
 * interaction a radiogroup exists for.
 */
const handleKeyDown = (event: KeyboardEvent) => {
  const step =
    event.key === "ArrowRight" || event.key === "ArrowDown"
      ? 1
      : event.key === "ArrowLeft" || event.key === "ArrowUp"
        ? -1
        : 0;
  if (step === 0 && event.key !== "Home" && event.key !== "End") return;
  event.preventDefault();

  const selectable = props.options
    .map((option, index) => ({ option, index }))
    .filter(
      ({ option }) =>
        !isSeparatorOption(option) &&
        !isHiddenOption(option) &&
        !isOptionDisabled(option),
    );
  if (selectable.length === 0) return;

  const commit = (target: { option: MultiToggleOption; index: number }) => {
    if (target.option.value === undefined) return;
    emit("update:modelValue", target.option.value);
    emit("change", target.option.value);
    optionRefs[target.index]?.focus();
  };

  if (event.key === "Home" || event.key === "End") {
    commit(event.key === "Home" ? selectable[0] : selectable[selectable.length - 1]);
    return;
  }

  const current = selectable.findIndex(
    ({ index }) => index === keyboardActiveIndex.value,
  );
  // Wraps at both ends, which is what the radiogroup pattern specifies.
  commit(selectable[(current + step + selectable.length) % selectable.length]);
};

const handleSelect = (option: MultiToggleOption) => {
  if (
    isOptionDisabled(option) ||
    option.value === undefined ||
    option.value === props.modelValue
  ) {
    return;
  }
  emit("update:modelValue", option.value);
  emit("change", option.value);
};
</script>

<template>
  <div
    ref="containerRef"
    :class="containerClass"
    :style="containerStyle"
    role="radiogroup"
    :aria-disabled="disabled"
    v-bind="restAttrs"
  >
    <span
      :class="indicatorWrapperClass"
      :style="computedIndicatorStyle"
      :data-mt-jump="indicatorJump ? '' : undefined"
    >
      <span :class="indicatorClass" />
    </span>

    <div
      v-if="shouldLockToMaxWidth"
      aria-hidden="true"
      :style="measurementContainerStyle"
    >
      <template v-for="(option, index) in options">
        <div
          v-if="!isSeparatorOption(option) && !isHiddenOption(option)"
          :key="`measure-${option.value}`"
          :ref="(el) => setMeasurementRef(el, index)"
          :class="
            classNames(
              'inline-flex min-w-0 items-center justify-center rounded-full',
              sizeStyles.cell,
              sizeStyles.gap,
            )
          "
          :style="measurementStyle(option)"
        >
          <span
            :class="
              classNames(
                'flex min-w-0 max-w-full items-center justify-center',
                sizeStyles.gap,
              )
            "
          >
            <span
              v-if="option.tone && option.showToneDot !== false"
              :data-multi-toggle-dot="option.tone"
              :class="toneDotClass(option) ?? ''"
            />
            <VNodeRenderer
              v-if="option.icon"
              :nodes="
                renderIconFn(option.icon, size as IconSize, sizeStyles.icon)
              "
            />
            <span
              v-if="option.label"
              :class="classNames(sizeStyles.label, 'min-w-0')"
            >
              <VNodeRenderer :nodes="option.label" />
            </span>
          </span>
        </div>
      </template>
    </div>

    <template v-for="(option, index) in options">
      <span
        v-if="!isHiddenOption(option) && isSeparatorOption(option)"
        :key="`separator-${index}`"
        :ref="() => { optionRefs[index] = null; }"
        role="separator"
        aria-orientation="vertical"
        :class="separatorClass"
        :style="separatorStyle"
      >
        <span :class="separatorRuleClass" />
      </span>
      <TooltipWrapper
        v-else-if="!isHiddenOption(option)"
        :key="option.value ?? `option-${index}`"
        :text="overflowLabels[index]"
      >
      <button
        :ref="(el) => setOptionRef(el, index)"
        type="button"
        :class="optionClass(option)"
        :disabled="isOptionDisabled(option)"
        role="radio"
        :aria-checked="option.value === modelValue"
        :tabindex="
          isOptionDisabled(option) ? -1 : option.value === modelValue ? 0 : -1
        "
        :style="optionStyle(option)"
        @click="handleSelect(option)"
        @keydown="handleKeyDown"
      >
        <span
          :class="
            classNames('flex min-w-0 max-w-full items-center justify-center', sizeStyles.gap)
          "
        >
          <span
            v-if="option.tone && option.showToneDot !== false"
            :data-multi-toggle-dot="option.tone"
            :class="toneDotClass(option) ?? ''"
          />
          <VNodeRenderer
            v-if="option.icon"
            :nodes="renderIconFn(option.icon, size as IconSize, sizeStyles.icon)"
          />
          <span
            v-if="option.label && (!showOnlyActiveLabel || option.value === modelValue)"
            :class="
              classNames(
                sizeStyles.label,
                'min-w-0 px-1 text-center leading-tight block',
                shouldTruncate ? 'truncate' : 'whitespace-nowrap',
              )
            "
            data-multi-toggle-label=""
          >
            <VNodeRenderer :nodes="option.label" />
          </span>
        </span>
      </button>
      </TooltipWrapper>
    </template>
  </div>
</template>
