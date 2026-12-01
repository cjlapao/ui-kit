<script lang="ts">
import type { VNodeChild } from "vue";
import type { ControlSize, TrueColor } from "../../theme/Theme";
import type { PillSize, PillTone, PillVariant } from "../Pill.vue";

export type InfoRowCopyState = "idle" | "copied" | "failed";

/**
 * One resolved sub-item line. Empty on both halves is filtered out before
 * this ever reaches the template, and the classes are settled — the view
 * object carries decisions, not inputs.
 */
export interface InfoRowSubItemView {
  text?: string | number;
  /** Already localised for booleans ("Yes"/"No"). */
  value: string | number | null;
  hasText: boolean;
  hasValue: boolean;
  mono: boolean;
  lineClass: string;
  textClass: string;
  valueClass: string;
}

/**
 * Everything the row markup needs, already resolved.
 *
 * `InfoRow` renders this either as its own root (the `plain` variant) or inside
 * the `Panel` it drew — passing one settled view object keeps the markup in a
 * single place instead of once per branch, which is how the two copies would
 * have drifted.
 */
export interface InfoRowView {
  rowClass: string;
  labelClass: string;
  valueClass: string;
  spinnerClass: string;
  skeletonClass: string;
  copyButtonClass: string;
  /**
   * The copy reveal's spacer — the only copy-related thing in flow. It is an
   * empty div (zero pixels tall) the button's own box width, so the button
   * never decides the row's height; the button itself is absolutely centred
   * over this space.
   */
  copySpacerClass: string;
  label?: string;
  displayText: string | number | null;
  /** False only for an empty value with `emptyText: null` and no `#value` slot. */
  showValueSpan: boolean;
  /** Pill chrome on the value — decided in `InfoRow`, painted by `Pill`. */
  showPill: boolean;
  pillTone: PillTone;
  pillVariant: PillVariant;
  /** Derived from the row size so the pill never grows the row. */
  pillSize: PillSize;
  copyText: string | null;
  loading: boolean;
  loaderType: "skeleton" | "spinner";
  canTooltip: boolean;
  showCopy: boolean;
  copyState: InfoRowCopyState;
  copyLabel: string;
  error?: string;
  hasError: boolean;
  tone: TrueColor;
  iconSize: ControlSize;
  /** Off-scale copy button box (see `InfoRow`'s `SizeToken.copyBox`); `undefined` takes the scale's box. */
  copyBoxClass?: string;
  /** The main line — layout only, and the region's label anchor; the
   *  disclosure's toggle (role/tabindex) is bound on the row root. */
  headerId: string;
  contentId: string;
  mainLineClass: string;
  headerAria: Record<string, unknown>;
  iconNode: VNodeChild;
  /** Null unless the row is collapsible. */
  chevronClass: string | null;
  collapsible: boolean;
  subItems: InfoRowSubItemView[] | null;
  subItemsClass: string;
  hasBody: boolean;
  bodyOpen: boolean;
  bodyClass: string;
  bodyStyle: Record<string, string>;
  bodyRegionAttrs: Record<string, unknown>;
  bodyContentClass: string;
}
</script>

<script setup lang="ts">
import { defineComponent, h, ref } from "vue";
import { useKitT } from "../../i18n";
import TooltipWrapper from "../TooltipWrapper.vue";
import IconButton from "../IconButton.vue";
import Pill from "../Pill.vue";
import VNodeRenderer from "./VNodeRenderer";
import { useIconRenderer } from "../../contexts/IconContext";

// The frame around the value span: a `Pill` when the row asks for one, and
// the bare slot — a fragment, no added box — when it does not. This is why
// the value span stays written exactly once even with a second display mode;
// four copies of it (tooltip × pill) is exactly the drift the view object
// exists to prevent.
const ValueShell = defineComponent({
  name: "InfoRowValueShell",
  inheritAttrs: false,
  props: {
    pill: { type: Boolean, required: true },
    tone: { type: String, required: true },
    variant: { type: String, required: true },
    size: { type: String, required: true },
  },
  setup(shellProps, { slots }) {
    return () =>
      shellProps.pill
        ? h(
            Pill,
            {
              tone: shellProps.tone as PillTone,
              variant: shellProps.variant as PillVariant,
              size: shellProps.size as PillSize,
              // Load-bearing: Pill's own label span only truncates when a
              // maxWidth is set, and that truncate is what completes the
              // min-width-0 chain letting the inner value span shrink.
              maxWidth: "100%",
            },
            slots.default?.(),
          )
        : slots.default?.();
  },
});

const t = useKitT();
const renderIcon = useIconRenderer();

// `inheritAttrs: true` (the default) on purpose: `InfoRow` binds the caller's
// native attributes onto this component when the row is the root, and
// `inheritAttrs: false` would drop them on the floor.
defineOptions({ name: "InfoRowContent" });

const props = defineProps<{ view: InfoRowView }>();
const emit = defineEmits<{ copy: []; toggle: [] }>();

const valueRef = ref<HTMLSpanElement | null>(null);
const truncated = ref(false);

/**
 * Truncation lives here because the element being measured does. Measuring on
 * hover/focus rather than per render matters: `scrollWidth` forces layout, and
 * doing that for every row of a details panel on every render is what makes
 * one janky.
 */
const measure = () => {
  const el = valueRef.value;
  if (!props.view.canTooltip || !el) return;
  truncated.value = el.scrollWidth > el.offsetWidth;
};

/**
 * Handlers for the whole control, bound only while the row is collapsible —
 * the toggle is the entire row, so it lives on the root, not the main line.
 *
 * The click guard keeps real content clickable: a link, nested button, input
 * or editable region inside the row (the usual case for a rich sub-item)
 * activates itself and never folds the row. The keydown target guard is what
 * keeps Enter on the copy button from reaching the toggle — the keystroke
 * bubbles to the root, but it did not start there.
 */
const headerHandlers = {
  click: (event: MouseEvent) => {
    const target = event.target;
    if (target instanceof HTMLElement) {
      const interactive = target.closest(
        "a,button,input,select,textarea,summary,[role='button'],[contenteditable='true']",
      );
      if (interactive && interactive !== event.currentTarget) return;
    }
    emit("toggle");
  },
  keydown: (event: KeyboardEvent) => {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      emit("toggle");
    }
  },
};
// The value cluster (copy button, truncation tooltip) never toggles the row.
const clusterHandlers = {
  click: (event: Event) => event.stopPropagation(),
  keydown: (event: Event) => event.stopPropagation(),
};
// The body is the app's content — reading it, following its links or pressing
// keys in it must never fold the row; its activation stops at this wrapper.
const bodyHandlers = {
  click: (event: Event) => event.stopPropagation(),
  keydown: (event: Event) => event.stopPropagation(),
};
</script>

<template>
  <div
    :class="view.rowClass"
    :aria-busy="view.loading || undefined"
    v-bind="view.headerAria"
    v-on="view.collapsible ? headerHandlers : {}"
  >
    <!-- While the row is a disclosure, the whole control is the toggle:
         role, tab stop and activation live on the root above — the block the
         wash paints; the cluster and body handlers keep real content out of
         it. (The comment lives INSIDE the root: a comment beside it would
         make this template a fragment and break attribute fall-through.) -->
    <!-- The main line: label row normally, layout always — the disclosure's
         trigger is the whole control (bound on the root above); this keeps
         the region's `aria-labelledby` anchor id. -->
    <div :id="view.headerId" :class="view.mainLineClass">
      <span
        v-if="view.iconNode"
        class="flex shrink-0 items-center"
        aria-hidden="true"
      >
        <VNodeRenderer :nodes="view.iconNode" />
      </span>

      <span :class="view.labelClass">
        <slot name="label">{{ view.label }}</slot>
      </span>

      <div
        class="relative flex flex-1 items-center justify-end gap-1 min-w-0"
        v-on="view.collapsible ? clusterHandlers : {}"
      >
        <span
          v-if="view.loading && view.loaderType === 'spinner'"
          :class="view.spinnerClass"
          role="status"
          :aria-label="t('kit.inforow.loading')"
        />
        <span v-else-if="view.loading" :class="view.skeletonClass" />

        <ValueShell
          v-else-if="view.showValueSpan"
          :pill="view.showPill"
          :tone="view.pillTone"
          :variant="view.pillVariant"
          :size="view.pillSize"
        >
          <TooltipWrapper
            v-if="view.canTooltip && truncated && view.copyText"
            :text="view.copyText"
          >
            <span
              ref="valueRef"
              :class="view.valueClass"
              tabindex="0"
              @mouseenter="measure"
              @focus="measure"
            >
              <slot name="value">{{
                view.hasError
                  ? view.error
                  : (view.displayText ?? "")
              }}</slot>
            </span>
          </TooltipWrapper>

          <span
            v-else
            ref="valueRef"
            :class="view.valueClass"
            @mouseenter="measure"
            @focus="measure"
          >
            <slot name="value">{{
              view.hasError ? view.error : (view.displayText ?? "")
            }}</slot>
          </span>
        </ValueShell>

        <!-- The copy button is absolutely centred over a zero-height spacer
             so it never decides the row's height (see `copySpacerClass`);
             the spacer keeps reserving the width it always did. -->
        <div
          v-if="view.showCopy"
          :class="view.copySpacerClass"
          aria-hidden="true"
        />
        <div v-if="view.showCopy" class="absolute right-0 top-1/2 -translate-y-1/2">
          <IconButton
            :icon="view.copyState === 'copied' ? 'Check' : 'Copy'"
            variant="ghost"
            :size="view.iconSize"
            :custom-size-class="view.copyBoxClass"
            :color="view.copyState === 'copied' ? 'emerald' : view.tone"
            :sr-label="view.copyLabel"
            :tooltip="view.copyState === 'copied' ? 'Copied!' : view.copyLabel"
            :class="view.copyButtonClass"
            @click="$emit('copy')"
          />
        </div>

        <!-- Polite, so a copy confirmation never interrupts what is being read. -->
        <span class="sr-only" role="status">{{
          view.copyState === "idle" ? "" : view.copyLabel
        }}</span>
        <span v-if="view.hasError" class="sr-only" role="status">{{
          view.error
        }}</span>
      </div>

      <span v-if="view.chevronClass" :class="view.chevronClass" aria-hidden="true">
        <VNodeRenderer :nodes="renderIcon('ArrowDown', view.iconSize)" />
      </span>
    </div>

    <!-- Sub-items: muted lead-in + body-ink detail, indented under the
         title when an icon pushed the title right. -->
    <div v-if="view.subItems" :class="view.subItemsClass">
      <template v-for="(item, index) in view.subItems" :key="index">
        <slot name="sub-item" :item="item" :index="index">
          <div :class="item.lineClass">
            <span v-if="item.hasText" :class="item.textClass">{{
              item.text
            }}</span>
            <span v-if="item.hasValue" :class="item.valueClass">{{
              item.value
            }}</span>
          </div>
        </slot>
      </template>
    </div>

    <!-- Disclosure body: the grid-rows gesture, inert while collapsed so it
         is neither focusable nor announced without snapping the transition. -->
    <div
      v-if="view.hasBody"
      :class="view.bodyClass"
      :style="view.bodyStyle"
      v-on="view.collapsible ? bodyHandlers : {}"
    >
      <div v-bind="view.bodyRegionAttrs" class="min-h-0 overflow-hidden">
        <div :class="view.bodyContentClass">
          <slot name="body" />
        </div>
      </div>
    </div>
  </div>
</template>
