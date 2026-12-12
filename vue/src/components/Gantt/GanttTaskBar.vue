<script lang="ts">
import type {
  GanttBarGeometry,
  GanttContinuationStyle,
  GanttLabels,
  GanttRow,
  GanttTask,
  TrueColor,
} from "../../../../common/gantt";
import type { VNodeChild } from "vue";
export interface GanttTaskBarProps {
  task: GanttTask;
  row: GanttRow;
  rangeStart: number;
  zoom: number;
  /** Right edge of the horizon-clamped window (clip target). */
  timelineWidth: number;
  /** How a bar clipped by the horizon marks its cut edge. */
  continuationStyle: GanttContinuationStyle;
  color: TrueColor;
  interactive: boolean;
  fanOut?: number[];
  fanIn?: number[];
  selected: boolean;
  labels: GanttLabels;
  /** Locale for date/aria strings. */
  locale?: string;
  isDraggingThis: boolean;
  liveDates: { start: number; end: number } | null;
  /** Live percent complete (0..1) while this bar's progress knob is dragged. */
  liveProgress?: number | null;
  /** Live group roll-up (0..1) while one of this group's descendants is dragged. */
  liveRollup?: number | null;
  renderBar?: (task: GanttTask, geo: GanttBarGeometry) => VNodeChild;
  selectionTokens: { ring: string };
}
export interface GanttTaskBarEmits {
  (e: "bar-pointer-down", task: GanttTask, ev: PointerEvent): void;
  (e: "resize-pointer-down", task: GanttTask, edge: "start" | "end", ev: PointerEvent): void;
  (e: "link-handle-pointer-down", task: GanttTask, side: 1 | -1, ev: PointerEvent, fromOffset?: number): void;
  (e: "progress-pointer-down", task: GanttTask, ev: PointerEvent): void;
  (e: "select", id: string): void;
  (e: "bar-keydown", ev: KeyboardEvent, task: GanttTask): void;
}
</script>

<script setup lang="ts">
import { computed } from "vue";
import classNames from "classnames";
import {
  clipSegmentToWindow,
  formatDateTime,
  formatDuration,
  getGanttBarTokens,
  fanHandleOffset,
  offWindowSide,
  toMs,
  dateToX,
} from "../../../../common/gantt";
import { useKitT } from "../../i18n";
import VNodeRenderer from "../internal/VNodeRenderer";

const BAR_HEIGHT = 24;
const MILESTONE_SIZE = 14;

defineOptions({ name: "GanttTaskBar" });
// Vue never appends `px` to numeric `:style` values — units must be explicit.
const px = (n: number): string => `${n}px`;

const props = defineProps<GanttTaskBarProps>();
const emit = defineEmits<GanttTaskBarEmits>();
const t = useKitT();

const milestone = computed(() => props.task.type === "milestone");
const barColor = computed(() => props.task.color ?? props.color);
const tokens = computed(() => getGanttBarTokens(barColor.value));

const startMs = computed(() => (props.liveDates ? props.liveDates.start : toMs(props.task.start)));
const endMs = computed(() => (props.liveDates ? props.liveDates.end : toMs(props.task.end)));
const rawLeft = computed(() => dateToX(startMs.value, props.rangeStart, props.zoom));
const fullWidth = computed(() =>
  milestone.value ? 0 : Math.max(6, dateToX(endMs.value, props.rangeStart, props.zoom) - rawLeft.value),
);
// Horizon-window clipping: the bar is cut at the window edge (never left to
// "finish" in the gutter), and an item fully off-window collapses to an edge
// chip so the row never reads as empty. A segment exactly flush with an edge
// is not treated as clipped on that side.
const clip = computed(() =>
  milestone.value ? null : clipSegmentToWindow(rawLeft.value, rawLeft.value + fullWidth.value, props.timelineWidth),
);
const chipSide = computed<"left" | "right" | null>(() =>
  milestone.value
    ? offWindowSide(rawLeft.value, props.timelineWidth)
    : clip.value == null
      ? rawLeft.value + fullWidth.value <= 0
        ? "left"
        : "right"
      : null,
);
const left = computed(() => (clip.value ? clip.value.left : rawLeft.value));
const width = computed(() => (clip.value ? clip.value.width : fullWidth.value));
// Progress knob drag: the fill, knob and % readout follow the pointer in
// real time (liveProgress); nothing commits until drop.
// Progress: a leaf is its own (draggable) value; a group has no progress of
// its own — it displays the (read-only) roll-up of its children, re-rolled
// live while one of them is edited.
const progress = computed(() =>
  props.row.isGroup
    ? (props.liveRollup ?? props.row.progress ?? 0)
    : (props.liveProgress ?? props.task.progress ?? 0),
);
const progressPct = computed(() => Math.round(progress.value * 100));
// Progress geometry stays TRUE TO THE FULL task span: the fill spans
// `progress × fullWidth` in BAR-LOCAL px, so a task clipped before — or
// past — its progress edge shows the fill reaching its true position, not
// 60 % of a visible sliver.
const progressInset = computed(
  () => progress.value * fullWidth.value - (clip.value ? clip.value.left - rawLeft.value : 0),
);
const fadeMask = computed(() => {
  const c = clip.value;
  if (!c || props.continuationStyle !== "fade" || (!c.clippedLeft && !c.clippedRight)) return undefined;
  return c.clippedLeft && c.clippedRight
    ? "linear-gradient(90deg, transparent, #000 14px, #000 calc(100% - 14px), transparent)"
    : c.clippedRight
      ? "linear-gradient(90deg, #000 calc(100% - 14px), transparent)"
      : "linear-gradient(90deg, transparent, #000 14px)";
});
const continuationSide = computed(() => {
  const c = clip.value;
  if (c == null || (!c.clippedLeft && !c.clippedRight)) return undefined;
  return c.clippedLeft && c.clippedRight ? "both" : c.clippedLeft ? "left" : "right";
});
// The un-done part of the bar is a light tint, so the label reads dark on
// it (low progress) and white on the dark progress fill (high progress).
const labelText = computed(
  () =>
    progress.value < 0.5
      ? "text-neutral-800/80 dark:text-neutral-100/90"
      : "text-white",
);

const top = computed(() => (props.row.height - BAR_HEIGHT) / 2);
const showName = computed(() => !milestone.value && width.value > 44);
const canEdit = computed(() => props.interactive && !props.task.locked);
// Port slot on each edge: the centre of the largest free gap, so a handle
// never sits on the static fan — and the rubber band departs from the same
// slot the handle occupies.
const inSlot = computed(() => fanHandleOffset(BAR_HEIGHT, props.fanIn ?? []));
const outSlot = computed(() => fanHandleOffset(BAR_HEIGHT, props.fanOut ?? []));

const ariaLabel = computed(() =>
  milestone.value
    ? t("kit.gantt.barAriaMilestone", {
        task: props.task.name,
        start: formatDateTime(startMs.value, props.locale),
        end: formatDateTime(endMs.value, props.locale),
      })
    : t("kit.gantt.barAria", {
        task: props.task.name,
        start: formatDateTime(startMs.value, props.locale),
        end: formatDateTime(endMs.value, props.locale),
        duration: formatDuration(startMs.value, endMs.value),
        pct: progressPct.value,
      }),
);

const barTitle = computed(
  () =>
    `${props.task.name} · ${formatDateTime(startMs.value, props.locale)} → ${formatDateTime(endMs.value, props.locale)} · ${progressPct.value}%`,
);

// Edge chips (fully off-window items) carry the dates in the title so the
// marker itself stays decorative.
const chipTitle = computed(() =>
  milestone.value
    ? `${props.task.name} — ${formatDateTime(startMs.value, props.locale)}`
    : `${props.task.name} · ${formatDateTime(startMs.value, props.locale)} → ${formatDateTime(endMs.value, props.locale)}`,
);
const chipGradient = computed(() =>
  chipSide.value === "right"
    ? `linear-gradient(90deg, var(--color-${barColor.value}-500), transparent)`
    : `linear-gradient(90deg, transparent, var(--color-${barColor.value}-500))`,
);
const HATCH =
  "repeating-linear-gradient(45deg, rgba(255,255,255,.85) 0 2px, transparent 2px 5px)";

const renderBarNode = computed(() => {
  if (!props.renderBar) return null;
  return props.renderBar(props.task, {
    taskId: props.task.id,
    left: left.value,
    width: width.value,
    top: top.value,
    height: props.row.height,
    milestone: false,
  });
});
</script>

<template>
  <!-- Fully off-window items render as an edge chip pinned just inside the
       row's window edge — decorative (title carries the dates). -->
  <div
    v-if="chipSide"
    aria-hidden="true"
    :data-gantt-edge-chip="chipSide"
    :data-gantt-edge-chip-kind="milestone ? 'milestone' : 'bar'"
    :title="chipTitle"
    :class="
      classNames(
        'pointer-events-none absolute z-10 flex items-center',
        chipSide === 'left' ? 'left-0.5' : 'right-0.5',
      )
    "
    :style="{ top: px((row.height - 14) / 2) }"
  >
    <span
      v-if="milestone"
      :class="classNames('h-3 w-3 rotate-45 rounded-[2px] shadow-sm', tokens.milestone)"
    />
    <span
      v-else-if="continuationStyle === 'fade'"
      class="h-3.5 w-4 rounded-[3px]"
      :style="{ background: chipGradient }"
    />
    <span
      v-else-if="continuationStyle === 'hatch'"
      class="h-3.5 w-3.5 rounded-[3px] shadow-sm"
      :style="{ backgroundColor: `var(--color-${barColor}-500)`, backgroundImage: HATCH }"
    />
    <span
      v-else
      :class="
        classNames(
          'flex h-3.5 w-3.5 items-center justify-center rounded-[3px] text-[9px] font-bold leading-none text-white shadow-sm',
          tokens.base,
        )
      "
    >
      {{ chipSide === "right" ? "»" : "«" }}
    </span>
  </div>
  <template v-else-if="milestone">
    <div
      role="button"
      tabindex="0"
      :aria-label="ariaLabel"
      :title="ariaLabel"
      :data-gantt-bar="task.id"
      :class="
        classNames(
          'absolute z-10 flex cursor-pointer items-center gap-1.5 outline-none',
          selected && selectionTokens.ring,
          'rounded',
        )
      "
      :style="{
        left: px(left - MILESTONE_SIZE / 2),
        top: px((row.height - MILESTONE_SIZE) / 2),
        width: px(MILESTONE_SIZE + 160),
        height: px(MILESTONE_SIZE),
      }"
      @pointerdown="canEdit && emit('bar-pointer-down', task, $event)"
      @click="emit('select', task.id)"
      @keydown="emit('bar-keydown', $event, task)"
    >
      <span :class="classNames('h-3.5 w-3.5 shrink-0 rotate-45 rounded-[2px] shadow-sm', tokens.milestone)" />
      <span class="truncate text-[11px] font-semibold text-neutral-700 dark:text-neutral-300">
        {{ task.name }}
      </span>
    </div>
  </template>
  <template v-else>
    <div
      role="button"
      tabindex="0"
      :aria-label="ariaLabel"
      :title="barTitle"
      :data-gantt-bar="task.id"
      :data-continuation="continuationSide"
      :class="
        classNames(
          'group/bar absolute z-10 cursor-grab touch-none shadow-sm outline-none transition-shadow active:cursor-grabbing',
          tokens.base,
          tokens.rim,
          'border',
          tokens.baseHover,
          selected && selectionTokens.ring,
          'hover:shadow-md',
          clip && (clip.clippedLeft || clip.clippedRight)
            ? classNames(!clip.clippedLeft && 'rounded-l-md', !clip.clippedRight && 'rounded-r-md')
            : 'rounded-md',
        )
      "
      :style="{
        left: px(left),
        top: px(top),
        width: px(width),
        height: px(BAR_HEIGHT),
        WebkitMaskImage: fadeMask,
        maskImage: fadeMask,
      }"
      @pointerdown="canEdit ? emit('bar-pointer-down', task, $event) : emit('select', task.id)"
      @click="emit('select', task.id)"
      @keydown="emit('bar-keydown', $event, task)"
    >
      <!-- Progress overlay (px-true to the full task span) -->
      <div
        v-if="progress > 0 && progressInset > 0"
        :class="
          classNames(
            'absolute inset-y-0 left-0',
            !(clip?.clippedLeft || progressInset >= width) && 'rounded-l-md',
            tokens.progress,
          )
        "
        :style="{ width: px(Math.min(width, progressInset)) }"
      />
      <!-- Continuation markers on clipped edges (fade is the container mask) -->
      <span
        v-if="clip?.clippedRight && continuationStyle === 'chevron'"
        aria-hidden="true"
        data-continuation-marker="chevron"
        class="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-[3px] text-[11px] font-bold leading-none text-white [text-shadow:0_1px_2px_rgba(0,0,0,.45)]"
      >
        &#187;
      </span>
      <span
        v-if="clip?.clippedLeft && continuationStyle === 'chevron'"
        aria-hidden="true"
        data-continuation-marker="chevron"
        class="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-[3px] text-[11px] font-bold leading-none text-white [text-shadow:0_1px_2px_rgba(0,0,0,.45)]"
      >
        &#171;
      </span>
      <span
        v-if="clip?.clippedRight && continuationStyle === 'hatch'"
        aria-hidden="true"
        data-continuation-marker="hatch"
        class="pointer-events-none absolute inset-y-0 right-0 w-3 border-l border-white/40"
        :style="{ backgroundImage: HATCH }"
      />
      <span
        v-if="clip?.clippedLeft && continuationStyle === 'hatch'"
        aria-hidden="true"
        data-continuation-marker="hatch"
        class="pointer-events-none absolute inset-y-0 left-0 w-3 border-r border-white/40"
        :style="{ backgroundImage: HATCH }"
      />
      <!-- Progress knob (drag to set progress) — groups are read-only roll-ups -->
      <div
        v-if="canEdit && !row.isGroup && progress > 0 && progress < 1"
        :class="
          classNames(
            'absolute inset-y-0 z-20 w-2 cursor-ew-resize touch-none opacity-0 transition-opacity group-hover/bar:opacity-100',
            liveProgress != null && 'opacity-100',
          )
        "
        :style="{ left: px(progressInset), marginLeft: px(-4) }"
        :title="labels.progress"
        aria-hidden="true"
        @pointerdown="emit('progress-pointer-down', task, $event)"
      >
        <div class="mx-auto h-full w-0.5 rounded-full bg-white/90" />
      </div>
      <!-- Live % readout while the knob is dragged -->
      <div
        v-if="liveProgress != null"
        class="pointer-events-none absolute -top-5 z-30 -translate-x-1/2 rounded-full bg-neutral-900/90 px-1.5 py-px text-[10px] font-semibold tabular-nums text-white shadow-md"
        :style="{ left: px(progressInset) }"
      >
        {{ progressPct }}%
      </div>
      <!-- Label -->
      <div
        v-if="showName && renderBar"
        :class="classNames('pointer-events-none absolute inset-0 flex items-center px-1.5 text-[11px] font-medium', labelText)"
      >
        <VNodeRenderer :nodes="renderBarNode" />
      </div>
      <span
        v-else-if="showName"
        :class="classNames('pointer-events-none absolute inset-0 flex items-center truncate px-1.5 text-[11px] font-medium', labelText)"
      >
        {{ task.name }}
      </span>
      <!-- Resize handles (hidden on clipped ends — they are off-window) -->
      <template v-if="canEdit">
        <div
          v-if="!clip?.clippedLeft"
          class="absolute inset-y-0 -left-1 z-20 w-2 cursor-ew-resize touch-none"
          :title="t('kit.gantt.resizeStart')"
          aria-hidden="true"
          @pointerdown="emit('resize-pointer-down', task, 'start', $event)"
        >
          <div class="mx-auto h-full w-1 rounded-full bg-white/0 opacity-0 transition-opacity group-hover/bar:opacity-100" />
        </div>
        <div
          v-if="!clip?.clippedRight"
          class="absolute inset-y-0 -right-1 z-20 w-2 cursor-ew-resize touch-none"
          :title="t('kit.gantt.resizeEnd')"
          aria-hidden="true"
          @pointerdown="emit('resize-pointer-down', task, 'end', $event)"
        >
          <div class="mx-auto h-full w-1 rounded-full bg-white/0 opacity-0 transition-opacity group-hover/bar:opacity-100" />
        </div>
      </template>
      <!-- Link handles (create dependencies) -->
      <template v-if="canEdit">
        <button
          v-if="!clip?.clippedLeft"
          type="button"
          class="absolute -left-1.5 z-30 h-2.5 w-2.5 -translate-y-1/2 rounded-full border border-neutral-400 bg-white opacity-0 shadow-sm transition-opacity hover:scale-125 group-hover/bar:opacity-100 focus-visible:opacity-100 dark:border-neutral-300 dark:bg-neutral-800"
          :style="{ top: `calc(50% + ${inSlot}px)` }"
          :title="labels.link"
          :aria-label="t('kit.gantt.linkFromStart', { task: task.name })"
          @pointerdown="emit('link-handle-pointer-down', task, -1, $event, inSlot)"
        />
        <button
          v-if="!clip?.clippedRight"
          type="button"
          class="absolute -right-1.5 z-30 h-2.5 w-2.5 -translate-y-1/2 rounded-full border border-neutral-400 bg-white opacity-0 shadow-sm transition-opacity hover:scale-125 group-hover/bar:opacity-100 focus-visible:opacity-100 dark:border-neutral-300 dark:bg-neutral-800"
          :style="{ top: `calc(50% + ${outSlot}px)` }"
          :title="labels.link"
          :aria-label="t('kit.gantt.linkFromEnd', { task: task.name })"
          @pointerdown="emit('link-handle-pointer-down', task, 1, $event, outSlot)"
        />
      </template>
    </div>
  </template>
</template>
