<script lang="ts">
import type { GanttContinuationStyle, GanttLink, GanttLinkPath, TrueColor } from "../../../../common/gantt";
import type { GanttRubberPreview } from "./types";
export interface GanttLinkLayerProps {
  width: number;
  height: number;
  paths: GanttLinkPath[];
  color: TrueColor;
  selected: GanttLink | null;
  rubber: GanttRubberPreview | null;
  interactive: boolean;
  /** Right edge of the horizon-clamped window in timeline coords. Links
   *  with an endpoint beyond it are clipped to the window and get an edge
   *  stub in the `continuationStyle` vocabulary. Omit to never clip. */
  clipWindowPx?: number;
  /** Vocabulary for the off-window endpoint stubs. @default "chevron" */
  continuationStyle?: GanttContinuationStyle;
  /** Remove the currently-selected link (floating delete control / dbl-click). */
  onDeleteLink?: (link: GanttLink) => void;
}
export interface GanttLinkLayerEmits {
  (e: "select-link", link: GanttLink | null): void;
}
</script>

<script setup lang="ts">
import { computed, getCurrentInstance, ref } from "vue";
import { useKitT } from "../../i18n";
import { getGanttLinkTokens, offWindowSide, pickLinkAt, LINK_HIT_RADIUS } from "../../../../common/gantt";

/**
 * GanttLinkLayer — the SVG that draws dependency arrows. It is positioned by
 * the parent inside an absolutely-positioned overlay div (the timeline origin)
 * so the parent owns the ref used to resolve drag coordinates.
 *
 * Pointer model: the layer is `pointer-events: none`; each link gets a wide
 * transparent hit path (`pointer-events: stroke`, ~LINK_HIT_RADIUS px on each
 * side of the 1.5px stroke) so arrows can be selected without pixel-perfect
 * aiming. A click resolves to the NEAREST route within the radius (engine
 * `pickLinkAt`), so two close connectors never fight over the same pointer
 * and nothing blocks the bars underneath. Arrowheads are polygons computed in
 * the engine (no SVG markers).
 */
defineOptions({ name: "GanttLinkLayer" });
const props = defineProps<GanttLinkLayerProps>();
const t = useKitT();
const emit = defineEmits<GanttLinkLayerEmits>();
const svgRef = ref<SVGSVGElement | null>(null);
const uid = getCurrentInstance()?.uid ?? 0;
const clipId = `gantt-link-clip-${uid}`;
const hatchId = `gantt-link-hatch-${uid}`;

interface LinkStub {
  side: "left" | "right";
  y: number;
  colorName: TrueColor;
}

/** Off-window endpoints (horizon-clamped window): the whole route gets
 *  clipped to the window and each cut side is marked with a stub. Routes
 *  fully inside the window stay completely untouched. */
function stubsFor(p: GanttLinkPath): LinkStub[] {
  if (props.clipWindowPx == null) return [];
  const out: LinkStub[] = [];
  const a = offWindowSide(p.from.x, props.clipWindowPx);
  const b = offWindowSide(p.to.x, props.clipWindowPx);
  if (a) out.push({ side: a, y: p.from.y, colorName: p.color ?? props.color });
  if (b) out.push({ side: b, y: p.to.y, colorName: p.color ?? props.color });
  return out;
}
function stubEdgeX(side: "left" | "right"): number {
  return side === "left" ? 0 : (props.clipWindowPx ?? 0);
}
function stubPoints(st: LinkStub): string {
  const x = stubEdgeX(st.side);
  const dir = st.side === "right" ? 1 : -1;
  return `${x},${st.y - 5} ${x + 9 * dir},${st.y} ${x},${st.y + 5}`;
}

/** Resolve a pointer event to the link the pointer is aiming at (nearest within radius). */
function pickFromEvent(e: MouseEvent): GanttLinkPath | null {
  const svg = svgRef.value;
  if (!svg) return null;
  const rect = svg.getBoundingClientRect();
  return pickLinkAt(props.paths, e.clientX - rect.left, e.clientY - rect.top);
}

/**
 * Toggle selection of the aimed-at link (clicking the selected one clears
 * it). Falls back to the path that received the click when the pointer
 * resolves to no route (e.g. coordinate-less synthetic clicks).
 */
function handlePick(e: MouseEvent, clicked: GanttLinkPath) {
  e.stopPropagation();
  const pick = pickFromEvent(e) ?? clicked;
  emit("select-link", pick.link === props.selected ? null : pick.link);
}

/** Remove the aimed-at link (double-click). */
function handleDelete(e: MouseEvent, clicked: GanttLinkPath) {
  e.stopPropagation();
  const pick = pickFromEvent(e) ?? clicked;
  if (props.interactive && props.onDeleteLink) props.onDeleteLink(pick.link);
}

const selPath = computed(
  () => (props.selected ? props.paths.find((p) => p.link === props.selected) : undefined),
);
const selColor = computed(() => selPath.value?.color ?? props.color);
const selMid = computed(() =>
  selPath.value
    ? { x: (selPath.value.from.x + selPath.value.to.x) / 2, y: (selPath.value.from.y + selPath.value.to.y) / 2 }
    : null,
);
const canDelete = computed(() => Boolean(props.interactive && props.onDeleteLink && selPath.value));
</script>

<template>
  <svg ref="svgRef" :width="width" :height="height" class="block overflow-visible">
    <defs v-if="clipWindowPx != null">
      <clipPath :id="clipId">
        <rect x="0" y="0" :width="clipWindowPx" :height="height" />
      </clipPath>
      <pattern :id="hatchId" width="4" height="4" patternUnits="userSpaceOnUse">
        <path d="M-1,1 L1,-1 M0,4 L4,0 M3,5 L5,3" stroke="rgba(255,255,255,.85)" stroke-width="1" />
      </pattern>
    </defs>
    <g
      v-for="(p, i) in paths"
      :key="`${p.link.source}->${p.link.target}-${p.type}-${i}`"
    >
      <g
        :clip-path="stubsFor(p).length ? `url(#${clipId})` : undefined"
        :style="selected != null && p.link === selected ? { filter: `drop-shadow(0 0 3px var(--color-${p.color ?? color}-500))` } : undefined"
      >
      <!-- Wide invisible hit target: makes the 1.5px stroke selectable without
           pixel-perfect aiming. Clicks resolve to the NEAREST route within the
           radius (engine pickLinkAt), so close connectors never fight over a
           pointer. -->
      <path
        :d="p.d"
        data-gantt-link-hit
        data-gantt-keep-link-selection
        fill="none"
        stroke="transparent"
        stroke-linejoin="round"
        :stroke-width="LINK_HIT_RADIUS * 2"
        :style="{
          pointerEvents: interactive ? 'stroke' : 'none',
          cursor: interactive ? 'pointer' : 'default',
        }"
        @click="handlePick($event, p)"
        @dblclick="handleDelete($event, p)"
      >
        <title>{{ `${p.link.source} → ${p.link.target} (${p.type.toUpperCase()})` }}</title>
      </path>
      <path
        :d="p.d"
        data-gantt-keep-link-selection
        :class="getGanttLinkTokens(p.color ?? color).stroke"
        fill="none"
        stroke-linejoin="round"
        :stroke-width="selected != null && p.link === selected ? 2.5 : 1.5"
        :stroke-dasharray="p.type === 'ff' || p.type === 'sf' ? '4 3' : undefined"
        :style="{
          pointerEvents: interactive ? 'stroke' : 'none',
          cursor: interactive ? 'pointer' : 'default',
        }"
        @click="handlePick($event, p)"
        @dblclick="handleDelete($event, p)"
      >
        <title>{{ `${p.link.source} → ${p.link.target} (${p.type.toUpperCase()})` }}</title>
      </path>
      <polygon v-if="p.arrow" :points="p.arrow" :class="getGanttLinkTokens(p.color ?? color).fill" />
      <!-- Port (connection) nodes: a pale halo + a solid dot at each bar edge. -->
      <circle
        :cx="p.from.x"
        :cy="p.from.y"
        :r="(selected != null && p.link === selected ? 4.5 : 3.5) + 2.5"
        :class="getGanttLinkTokens(p.color ?? color).halo"
      />
      <circle
        :cx="p.from.x"
        :cy="p.from.y"
        :r="selected != null && p.link === selected ? 4.5 : 3.5"
        :class="getGanttLinkTokens(p.color ?? color).fill"
      />
      <circle
        :cx="p.to.x"
        :cy="p.to.y"
        :r="(selected != null && p.link === selected ? 4.5 : 3.5) + 2.5"
        :class="getGanttLinkTokens(p.color ?? color).halo"
      />
      <circle
        :cx="p.to.x"
        :cy="p.to.y"
        :r="selected != null && p.link === selected ? 4.5 : 3.5"
        :class="getGanttLinkTokens(p.color ?? color).fill"
      />
      </g>
      <!-- Off-window continuation stubs (same vocabulary as clipped bars). -->
      <g
        v-for="(st, j) in stubsFor(p)"
        :key="`stub-${j}`"
        :data-gantt-link-stub="st.side"
        aria-hidden="true"
      >
        <polygon
          v-if="continuationStyle !== 'fade' && continuationStyle !== 'hatch'"
          :points="stubPoints(st)"
          :style="{ fill: `var(--color-${st.colorName}-500)` }"
        />
        <template v-else-if="continuationStyle === 'fade'">
          <circle
            v-for="k in [0, 1, 2]"
            :key="k"
            :cx="stubEdgeX(st.side) + (3 + 3 * k) * (st.side === 'right' ? 1 : -1)"
            :cy="st.y"
            r="1.3"
            :style="{ fill: `var(--color-${st.colorName}-500)`, opacity: 0.75 - 0.25 * k }"
          />
        </template>
        <template v-else>
          <rect
            :x="st.side === 'right' ? stubEdgeX(st.side) : stubEdgeX(st.side) - 8"
            :y="st.y - 4"
            width="8"
            height="8"
            rx="1"
            :style="{ fill: `var(--color-${st.colorName}-500)` }"
          />
          <rect
            :x="st.side === 'right' ? stubEdgeX(st.side) : stubEdgeX(st.side) - 8"
            :y="st.y - 4"
            width="8"
            height="8"
            rx="1"
            :fill="`url(#${hatchId})`"
          />
        </template>
      </g>
    </g>
    <g v-if="rubber">
      <path
        :d="rubber.d"
        :class="getGanttLinkTokens(rubber.color).stroke"
        fill="none"
        stroke-linejoin="round"
        stroke-width="1.5"
        stroke-dasharray="5 3"
      />
      <polygon v-if="rubber.arrow" :points="rubber.arrow" :class="getGanttLinkTokens(rubber.color).fill" />
      <circle :cx="rubber.from.x" :cy="rubber.from.y" r="6" :class="getGanttLinkTokens(rubber.color).halo" />
      <circle :cx="rubber.from.x" :cy="rubber.from.y" r="3.5" :class="getGanttLinkTokens(rubber.color).fill" />
      <circle :cx="rubber.to.x" :cy="rubber.to.y" r="6" :class="getGanttLinkTokens(rubber.color).halo" />
      <circle :cx="rubber.to.x" :cy="rubber.to.y" r="3.5" :class="getGanttLinkTokens(rubber.color).fill" />
    </g>
    <!-- Floating delete control for the selected link (mouse affordance; the
         Delete/Backspace key also works once the chart has focus). -->
    <foreignObject
      v-if="canDelete && selMid"
      :x="selMid.x - 44"
      :y="selMid.y - 32"
      width="88"
      height="24"
      class="pointer-events-auto overflow-visible"
    >
      <button
        type="button"
        tabindex="-1"
        data-gantt-keep-link-selection
        class="pointer-events-auto absolute left-0 top-0 inline-flex items-center gap-1 rounded-full border px-2 py-[3px] text-[11px] font-semibold shadow-sm outline-none transition-transform hover:scale-105"
        :style="{
          backgroundColor: 'var(--color-white, #ffffff)',
          borderColor: `var(--color-${selColor}-300)`,
          color: `var(--color-${selColor}-700)`,
        }"
        :title="t('kit.gantt.removeDependency')"
        @click="selected && onDeleteLink && onDeleteLink(selected)"
      >
        <span aria-hidden="true">✕</span> {{ t("kit.gantt.delete") }}
      </button>
    </foreignObject>
  </svg>
</template>
