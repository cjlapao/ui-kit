<script lang="ts">
import type { PanelProps } from "./Panel.vue";
import type { ToggleSize } from "./Toggle.vue";
import type { TrueColor, ToggleVariant } from "../theme/Theme";
import { collapsibleToggleVariant } from "../../../common/components/collapsibleToggle";

// Override specific props for CollapsiblePanel
export interface CollapsiblePanelProps
  extends Omit<PanelProps, "title" | "subtitle" | "actions"> {
  title?: string;
  subtitle?: string;

  /** Show an enable switch in the header. @default false */
  enableToggle?: boolean;
  /** Expand on an off-to-on transition. Controlled expansion emits update:expanded. @default false */
  expandOnEnable?: boolean;
  enabled?: boolean;
  defaultEnabled?: boolean;
  toggleSize?: ToggleSize;
  toggleTone?: TrueColor;
  toggleVariant?: ToggleVariant;
  toggleLabel?: string;
  defaultExpanded?: boolean;
  expanded?: boolean;
  minExpandedHeight?: number | string;

  contentClassName?: string;
  contentMaxHeight?: number;
  /** When true, the expanded content grows to fill available space instead of scrolling. */
  fillHeight?: boolean;
}
</script>

<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from "vue";
import classNames from "classnames";
import Panel, { paddingStyles } from "./Panel.vue";
import Toggle from "./Toggle.vue";
import { useIconRenderer } from "../contexts/IconContext";
import { THIN_SCROLLBAR } from "../theme/Theme";
import { useClassAttrs } from "../utils/attrsUtils";
import VNodeRenderer from "./internal/VNodeRenderer";

defineOptions({ name: "CollapsiblePanel", inheritAttrs: false });

const props = withDefaults(defineProps<CollapsiblePanelProps>(), {
  enableToggle: false,
  expandOnEnable: false,
  enabled: undefined,
  defaultEnabled: false,
  defaultExpanded: false,
  expanded: undefined,
  contentMaxHeight: 320,
  fillHeight: false,
  disabled: false,
  variant: "elevated",
  tone: "none",
  padding: "md",
  corner: "rounded-sm",
  hoverable: false,
  // Booleans passed through to Panel keep its own defaults when unset.
  fullWidth: undefined,
  flexBody: undefined,
  loading: undefined,
  hoverShadow: undefined,
  scrollable: undefined,
  specularHighlight: undefined,
});

const emit = defineEmits<{
  (e: "toggle", expanded: boolean): void;
  (e: "update:enabled", enabled: boolean): void;
  (e: "enabledChange", enabled: boolean): void;
  (e: "update:expanded", expanded: boolean): void;
}>();

const { classAttr, restAttrs } = useClassAttrs();
const renderIcon = useIconRenderer();

const id = useId();
const headerId = `${id}-header`;
const contentId = `${id}-content`;
const internalEnabled = ref(props.defaultEnabled);
const isEnabled = computed(() => !props.enableToggle || (props.enabled ?? internalEnabled.value));
const effectiveToggleSize = computed<ToggleSize>(() => props.toggleSize ?? (props.padding === "lg" || props.padding === "xl" ? "lg" : props.padding === "md" ? "md" : "sm"));
const effectiveToggleTone = computed(() => props.toggleTone ?? (props.tone === "none" ? "blue" : props.tone));
const effectiveToggleVariant = computed(() => props.toggleVariant ?? collapsibleToggleVariant(props.variant));
const handleEnabledChange = (next: boolean) => {
  if (props.disabled) return;
  if (props.enabled === undefined) internalEnabled.value = next;
  emit("update:enabled", next);
  emit("enabledChange", next);
};
const reconcileControlledSwitch = (event: Event) => {
  if (props.enabled === undefined) return;
  const input = event.target as HTMLInputElement;
  void nextTick(() => { input.checked = isEnabled.value; });
};
const internalExpanded = ref(props.defaultExpanded);
const isControlled = computed(() => typeof props.expanded === "boolean");
const isExpanded = computed(() =>
  isEnabled.value && (isControlled.value ? (props.expanded as boolean) : internalExpanded.value),
);

watch(isEnabled, (enabled, previouslyEnabled) => {
  if (!props.enableToggle || !props.expandOnEnable || !enabled || previouslyEnabled) return;
  const requestedExpanded = isControlled.value ? props.expanded : internalExpanded.value;
  if (requestedExpanded) return;
  if (!isControlled.value) internalExpanded.value = true;
  emit("update:expanded", true);
  emit("toggle", true);
});

const handleToggle = () => {
  if (props.disabled || !isEnabled.value) return;
  const next = !isExpanded.value;
  if (!isControlled.value) internalExpanded.value = next;
  emit("update:expanded", next);
  emit("toggle", next);
};

const handleKeyDown = (e: KeyboardEvent) => {
  if (e.key === "Enter" || e.key === " ") {
    if (e.target !== e.currentTarget) return;
    e.preventDefault();
    handleToggle();
  }
};

const computedContentMaxHeight = computed(
  () => `min(${props.contentMaxHeight ?? 320}px, 65vh)`,
);
const resolvedPadding = computed(
  () => paddingStyles[props.padding] || paddingStyles.md,
);

const panelBindings = computed(() => {
  const {
    enableToggle: _enableToggle, expandOnEnable: _expandOnEnable, enabled: _enabled, defaultEnabled: _defaultEnabled,
    toggleSize: _toggleSize, toggleTone: _toggleTone, toggleVariant: _toggleVariant, toggleLabel: _toggleLabel,
    title: _title,
    subtitle: _subtitle,
    defaultExpanded: _defaultExpanded,
    expanded: _expanded,
    minExpandedHeight: _minExpandedHeight,
    contentClassName: _contentClassName,
    contentMaxHeight: _contentMaxHeight,
    fillHeight,
    disabled,
    variant,
    tone,
    padding: _padding,
    corner,
    hoverable,
    ...panelProps
  } = props;
  const definedPanelProps = Object.fromEntries(
    Object.entries(panelProps).filter(([, value]) => value !== undefined),
  );
  return {
    class: classNames(
      "transition-all duration-300",
      fillHeight && isExpanded.value ? "flex flex-col min-h-0" : "shrink-0",
      classAttr.value,
    ),
    variant,
    tone,
    padding: "none" as const,
    corner,
    disabled,
    hoverable,
    scrollable: false,
    ...definedPanelProps,
    ...restAttrs.value,
  };
});

const bodyClass = computed(() =>
  classNames("flex flex-col w-full", props.fillHeight && isExpanded.value && "h-full"),
);

// Header — div with button roles keeps actions (which may render their own <button>) out of a native <button>.
const headerClass = computed(() =>
  classNames(
    "flex w-full items-start gap-3 text-left focus:outline-none transition-opacity",
    resolvedPadding.value,
    props.disabled || !isEnabled.value
      ? "cursor-not-allowed opacity-60"
      : "cursor-pointer hover:opacity-80 focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-lg",
  ),
);

const chevronClass = computed(() =>
  classNames(
    "transition-transform duration-300",
    isExpanded.value ? "rotate-180" : "rotate-0",
  ),
);

const contentWrapperClass = computed(() =>
  classNames(
    "overflow-hidden transition-[max-height,opacity,margin] duration-300 ease-in-out",
    props.fillHeight && isExpanded.value && "flex-1 min-h-0",
    isExpanded.value ? "opacity-100" : "max-h-0 opacity-0 m-0",
  ),
);

const minExpandedHeightValue = computed(() =>
  typeof props.minExpandedHeight === "number"
    ? `${props.minExpandedHeight}px`
    : props.minExpandedHeight,
);

const contentWrapperStyle = computed(() => ({
  maxHeight:
    isExpanded.value && !props.fillHeight
      ? `calc(${computedContentMaxHeight.value} + ${typeof props.minExpandedHeight === "number" ? props.minExpandedHeight + "px" : props.minExpandedHeight || "0px"} + 4rem)`
      : isExpanded.value
        ? undefined
        : "0px",
}));

const contentClass = computed(() =>
  classNames(
    "text-sm leading-relaxed",
    resolvedPadding.value,
    "pt-0",
    isExpanded.value && !props.fillHeight
      ? `overflow-y-auto ${THIN_SCROLLBAR}`
      : "overflow-hidden",
    props.contentClassName,
  ),
);

const contentStyle = computed(() => ({
  maxHeight:
    isExpanded.value && !props.fillHeight
      ? computedContentMaxHeight.value
      : undefined,
  minHeight: isExpanded.value ? minExpandedHeightValue.value : undefined,
}));
</script>

<template>
  <Panel v-bind="panelBindings">
    <div :class="bodyClass">
      <!-- Header — div with button roles keeps actions (which may render their own <button>) out of a native <button>. -->
      <div
        :id="enableToggle ? undefined : headerId"
        :role="enableToggle ? undefined : 'button'"
        :tabindex="enableToggle ? undefined : disabled ? -1 : 0"
        :aria-disabled="enableToggle ? undefined : disabled || undefined"
        :class="headerClass"
        :aria-expanded="enableToggle ? undefined : isExpanded"
        :aria-controls="enableToggle ? undefined : contentId"
        @click="handleToggle"
        @keydown="handleKeyDown"
      >
        <div class="flex min-w-0 flex-1 flex-col gap-0.5"
          :class="enableToggle && isEnabled && !disabled ? 'rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500' : undefined"
          :id="enableToggle ? headerId : undefined"
          :role="enableToggle ? 'button' : undefined"
          :tabindex="enableToggle ? (disabled || !isEnabled ? -1 : 0) : undefined"
          :aria-disabled="enableToggle ? disabled || !isEnabled || undefined : undefined"
          :aria-expanded="enableToggle ? isExpanded : undefined"
          :aria-controls="enableToggle ? contentId : undefined"
          @keydown="enableToggle ? handleKeyDown($event) : undefined"
        >
          <span class="text-sm font-semibold">
            <slot name="title">{{ title }}</slot>
          </span>
          <span v-if="subtitle || $slots.subtitle" class="text-xs opacity-70">
            <slot name="subtitle">{{ subtitle }}</slot>
          </span>
        </div>

        <div class="flex h-5 shrink-0 items-center gap-2">
        <div v-if="$slots.actions" @click.stop @keydown.stop>
          <slot name="actions" />
        </div>

        <div v-if="enableToggle" @click.stop @keydown.stop>
          <Toggle :model-value="isEnabled" :disabled="disabled" :size="effectiveToggleSize"
            :color="effectiveToggleTone" :variant="effectiveToggleVariant" padding="none"
            :aria-label="toggleLabel || title || undefined" :aria-labelledby="toggleLabel || title ? undefined : headerId"
            @update:model-value="handleEnabledChange" @change="reconcileControlledSwitch" />
        </div>
        <span v-if="!enableToggle || isEnabled" data-slot="collapsible-caret" :class="chevronClass" aria-hidden="true">
          <VNodeRenderer :nodes="renderIcon('ArrowDown', 'sm')" />
        </span>
        </div>
      </div>

      <!-- Content Wrapper -->
      <div
        :id="contentId"
        role="region"
        :aria-labelledby="headerId"
        :aria-hidden="!isExpanded || undefined"
        :inert="!isExpanded || undefined"
        :class="contentWrapperClass"
        :style="contentWrapperStyle"
      >
        <div :class="contentClass" :style="contentStyle">
          <slot />
        </div>
      </div>
    </div>
  </Panel>
</template>
