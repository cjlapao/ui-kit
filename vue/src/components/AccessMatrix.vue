<script lang="ts">
import { getSurfaceAccentColor } from "../theme/Theme";
import { h, type VNode, type VNodeChild } from "vue";
import type { TableVariant } from "./Table.vue";
import type { PanelTone } from "./Panel.vue";
import type { TableDensity, SurfaceCorner } from "../theme";

export interface AccessMatrixPermission {
  group: string;
  resource: string;
  action: string;
  enabled: boolean;
  /**
   * A word that stands in for the tick or the dash in this cell. `enabled`
   * stays the source of truth — a granted entry's word is tinted `checkTone`'s,
   * a refused entry's `dashTone`'s (muted neutral when unset) — and the word,
   * not the colour, has to say which state it is. Absent, empty or
   * whitespace-only: the icon shows.
   */
  value?: string;
}

export interface AccessMatrixProps {
  permissions: AccessMatrixPermission[];
  /** Number of groups visible before the "Show more" button appears. Defaults to 5. */
  limit?: number;
  variant?: TableVariant;
  tone?: PanelTone;
  /**
   * The hue the enabled checkmark wears when it should disagree with `tone` —
   * the mark, not the card. Omitted, it follows the surface's accent, as it
   * always has; `"none"` is the neutral accent, as everywhere else in the kit.
   */
  checkTone?: PanelTone;
  /**
   * The hue the disabled dash wears when it should disagree with the shipped
   * slate. Omitted, it stays `slate-300` / `dark:slate-600`; set, it takes the
   * tone's 300 and 600 steps. `"none"` is the neutral accent.
   */
  dashTone?: PanelTone;
  /** Forwards to Table: row-height density scale. */
  density?: TableDensity;
  /** Forwards to Table: draw the vertical grid lines between columns. */
  bordered?: boolean;
  /** Forwards to Table: the panel corner radius. */
  corner?: SurfaceCorner;
  striped?: boolean;
  /** Forwards to Table: remove inner row borders/dividers. */
  noBorders?: boolean;
  /** Forwards to Table: make the table fill parent height and scroll internally. */
  fullHeight?: boolean;
  hoverable?: boolean;
  /** Forwards to Table: show a loading skeleton shaped like the matrix. */
  loading?: boolean;
  /** Forwards to Table: the message shown while `loading`. */
  loadingMessage?: string;
  /**
   * Forwards to Table: the node shown when there are no permissions. Defaults to
   * `"No permissions to display"` when omitted.
   */
  emptyState?: VNodeChild;
  /**
   * Background Tailwind class(es) applied to the sticky Resource column cells so they remain
   * opaque over scrolled action columns. Defaults to `'bg-white dark:bg-neutral-900'`.
   * Pass `'bg-transparent'` when the table sits inside a container whose background should
   * show through (e.g. a tinted panel or card).
   */
  stickyBackground?: string;
}

interface MatrixRow {
  _key: string;
  _group: string;
  _resource: string;
  _isGroupHeader?: boolean;
  _groupCount?: number;
  [actionKey: string]: boolean | string | number | undefined;
}

function ChevronSvg({ expanded }: { expanded: boolean }): VNode {
  return h(
    "svg",
    {
      viewBox: "0 0 16 16",
      fill: "none",
      width: "14",
      height: "14",
      class: `flex-shrink-0 text-current transition-transform duration-200${expanded ? " rotate-90" : ""}`,
      "aria-hidden": "true",
    },
    [
      h("path", {
        d: "M6 4l4 4-4 4",
        stroke: "currentColor",
        "stroke-width": "1.5",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      }),
    ],
  );
}

const EnabledCell = (tone: PanelTone): VNode =>
  h(
    "span",
    { class: "flex items-center justify-center", "aria-label": "Enabled" },
    [
      h(
        "svg",
        {
          viewBox: "0 0 20 20",
          fill: "none",
          class: `h-5 w-5 text-${tone}-500 dark:text-${tone}-400`,
        },
        [
          h("circle", {
            cx: "10",
            cy: "10",
            r: "9",
            fill: "currentColor",
            "fill-opacity": "0.12",
          }),
          h("path", {
            d: "M6.5 10.5l2.5 2.5 4.5-5",
            stroke: "currentColor",
            "stroke-width": "1.75",
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
          }),
        ],
      ),
    ],
  );

const DisabledCell = (tone?: PanelTone): VNode =>
  h(
    "span",
    { class: "flex items-center justify-center", "aria-label": "Disabled" },
    [
      h(
        "svg",
        {
          viewBox: "0 0 20 20",
          fill: "none",
          // The shipped colour stays one literal — a static class pair beside
          // a same-specificity dynamic one resolves by emission order.
          class: tone
            ? `h-5 w-5 text-${tone}-300 dark:text-${tone}-600`
            : "h-5 w-5 text-slate-300 dark:text-slate-600",
        },
        [
          h("path", {
            d: "M6 10h8",
            stroke: "currentColor",
            "stroke-width": "1.75",
            "stroke-linecap": "round",
          }),
        ],
      ),
    ],
  );

// A word standing where the tick or the dash would be. The word is the cell's
// whole accessible name, so it — not the colour — must say which state it is.
const TextCell = (
  text: string,
  granted: boolean,
  checkAccent: PanelTone,
  dashAccent?: PanelTone,
): VNode =>
  h(
    "span",
    { class: "flex items-center justify-center", "data-access-cell": "value" },
    [
      h(
        "span",
        {
          title: text,
          // 10rem on the spacing scale, so a long word cannot blow out a centred
          // action column; `title` keeps the full text. Words are type, not
          // stroke: the granted step sits one rung heavier than the tick's 500,
          // and a refused word never wears the dash's deliberately faint 300.
          class: granted
            ? `max-w-40 truncate text-sm text-${checkAccent}-600 dark:text-${checkAccent}-400`
            : dashAccent
              ? `max-w-40 truncate text-sm text-${dashAccent}-500 dark:text-${dashAccent}-400`
              : "max-w-40 truncate text-sm text-neutral-500 dark:text-neutral-400",
        },
        text,
      ),
    ],
  );
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import classNames from "classnames";
import Table from "./Table.vue";
import type { TableColumn } from "./Table.vue";
import Button from "./Button.vue";
import Badge from "./Badge.vue";
import { useClassAttrs } from "../utils/attrsUtils";

defineOptions({ name: "AccessMatrix", inheritAttrs: false });

const props = withDefaults(defineProps<AccessMatrixProps>(), {
  limit: 5,
  // Keep in step with React AccessMatrix and Table's own default ("outlined").
  variant: "outlined",
  tone: "none",
  bordered: false,
  striped: false,
  noBorders: false,
  fullHeight: false,
  hoverable: false,
  loading: false,
  // VNodeChild includes `boolean`, so an absent emptyState would otherwise be
  // cast to `false` by withDefaults (which `??` would then keep) — force
  // `undefined` so the fallback string below applies.
  emptyState: undefined,
});

const { classAttr, restAttrs } = useClassAttrs();

const expanded = ref(false);
const collapsedGroups = ref<Set<string>>(new Set());

// Unique actions in insertion order → become the action columns
const actions = computed(() => {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const p of props.permissions) {
    if (!seen.has(p.action)) {
      seen.add(p.action);
      result.push(p.action);
    }
  }
  return result;
});

// Unique groups in insertion order → used for slicing (limit)
const allGroups = computed(() => {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const p of props.permissions) {
    if (!seen.has(p.group)) {
      seen.add(p.group);
      result.push(p.group);
    }
  }
  return result;
});

const visibleGroups = computed(() =>
  expanded.value ? allGroups.value : allGroups.value.slice(0, props.limit),
);
const resolvedAccentTone = computed(() => getSurfaceAccentColor(props.tone ?? "none"));
// The marks may disagree with the card: the tick falls back to the surface's
// own accent (exactly the shipped behaviour), the dash falls back to nothing
// — its shipped slate is the literal branch of `DisabledCell`.
const resolvedCheckTone = computed(() =>
  getSurfaceAccentColor(props.checkTone ?? props.tone ?? "none"),
);
const resolvedDashTone = computed(() =>
  props.dashTone === undefined ? undefined : getSurfaceAccentColor(props.dashTone),
);
// The word standing in for a cell's icon, keyed like the boolean lookup.
// A blank string is no value at all, so the icon shows.
const cellValues = computed(() => {
  const map = new Map<string, string>();
  for (const p of props.permissions) {
    if (p.value !== undefined && p.value.trim().length > 0) {
      map.set(`${p.group}::${p.resource}::${p.action}`, p.value);
    }
  }
  return map;
});
const hiddenCount = computed(() => allGroups.value.length - props.limit);

// Build rows: group header pseudo-rows + data rows, with collapsed groups omitted
const rows = computed((): MatrixRow[] => {
  const lookup = new Map<string, boolean>();
  for (const p of props.permissions) {
    lookup.set(`${p.group}::${p.resource}::${p.action}`, p.enabled);
  }

  const groupResources = new Map<string, string[]>();
  for (const p of props.permissions) {
    if (!groupResources.has(p.group)) groupResources.set(p.group, []);
    const res = groupResources.get(p.group)!;
    if (!res.includes(p.resource)) res.push(p.resource);
  }

  const result: MatrixRow[] = [];
  for (const group of visibleGroups.value) {
    const resources = groupResources.get(group) ?? [];

    // Group header pseudo-row
    result.push({
      _key: `__group__${group}`,
      _group: group,
      _resource: group,
      _isGroupHeader: true,
      _groupCount: resources.length,
    });

    // Data rows — omitted when the group is collapsed
    if (!collapsedGroups.value.has(group)) {
      for (const resource of resources) {
        const row: MatrixRow = {
          _key: `${group}::${resource}`,
          _group: group,
          _resource: resource,
        };
        for (const action of actions.value) {
          row[action] = lookup.get(`${group}::${resource}::${action}`) ?? false;
        }
        result.push(row);
      }
    }
  }
  return result;
});

const toggleGroup = (group: string) => {
  const next = new Set(collapsedGroups.value);
  if (next.has(group)) next.delete(group);
  else next.add(group);
  collapsedGroups.value = next;
};

// Group-header (collapsible) rows sit a shade darker than striped data rows
// so the headers stay distinguishable when striping is on.
const groupHeaderBaseBg = computed(() =>
  props.striped ? "bg-neutral-100" : "bg-neutral-50"
);
const groupHeaderBg = computed(() =>
  props.striped
    ? "bg-neutral-100 hover:bg-neutral-200"
    : "bg-neutral-50 hover:bg-neutral-100"
);

const columns = computed((): TableColumn<MatrixRow>[] => {
  // Resource column — sticky left, no expand-spacer sibling so it lands at left-0
    const resourceCol: TableColumn<MatrixRow> = {
      id: "_resource",
      header: "Resource",
      minWidth: 140,
      sticky: "left",
      sortable: false,
      resizable: false,
      hideable: false,
      // Normal rows use this (falls back to Table's opaque default when omitted);
      // group-header rows override it via stickyBackgroundFn below.
      stickyBackground: props.stickyBackground,
      stickyBackgroundFn: (row) =>
        row._isGroupHeader
          ? `${groupHeaderBaseBg.value} dark:bg-neutral-800/40`
          : undefined,
    render: (row) => {
      if (row._isGroupHeader) {
        return h("span", { class: "inline-flex items-center gap-2" }, [
          ChevronSvg({ expanded: !collapsedGroups.value.has(row._group) }),
          h(
            "span",
            {
              class: "font-semibold text-neutral-700 dark:text-neutral-200",
            },
            row._resource,
          ),
          h(Badge, { count: row._groupCount as number, tone: resolvedAccentTone.value }),
        ]);
      }
      return h(
        "span",
        { class: "pl-2 text-sm text-neutral-700 dark:text-neutral-200" },
        row._resource,
      );
    },
  };

  // One column per unique action
  const actionCols: TableColumn<MatrixRow>[] = actions.value.map((action) => ({
    id: action,
    header: action,
    align: "center" as const,
    sortable: false,
    resizable: false,
    hideable: false,
    render: (row: MatrixRow) => {
      if (row._isGroupHeader) return null;
      const text = cellValues.value.get(`${row._group}::${row._resource}::${action}`);
      if (text !== undefined) {
        return TextCell(
          text,
          row[action] === true,
          resolvedCheckTone.value,
          resolvedDashTone.value,
        );
      }
      return row[action] === true
        ? EnabledCell(resolvedCheckTone.value)
        : DisabledCell(resolvedDashTone.value);
    },
  }));

  return [resourceCol, ...actionCols];
});

const rowKeyFn = (row: MatrixRow) => row._key;

const onRowClick = (row: MatrixRow) => {
  if (row._isGroupHeader) toggleGroup(row._group);
};

const rowClassNameFn = (row: MatrixRow) =>
  row._isGroupHeader
    ? `cursor-pointer select-none border-b border-neutral-100 ${groupHeaderBg.value} dark:border-neutral-800 dark:bg-neutral-800/40 dark:hover:bg-neutral-700/50`
    : "";
</script>

<template>
  <div
    :class="classNames(fullHeight && 'h-full flex flex-col', classAttr)"
    v-bind="restAttrs"
  >
    <Table
      :columns="columns"
      :data="rows"
      :variant="variant"
      :tone="resolvedAccentTone"
      :density="density"
      :bordered="bordered"
      :corner="corner"
      :row-key="rowKeyFn"
      :striped="striped"
      :no-borders="noBorders"
      :hoverable="hoverable"
      :full-height="fullHeight"
      :class="fullHeight ? 'flex-1 min-h-0' : undefined"
      sticky-header
      :loading="loading"
      :loading-message="loadingMessage"
      :empty-state="emptyState ?? 'No permissions to display'"
      :row-class-name="rowClassNameFn"
      @row-click="onRowClick"
    />
    <div v-if="hiddenCount > 0" class="mt-3 flex justify-center">
      <Button
        variant="ghost"
        :color="resolvedAccentTone"
        size="sm"
        :trailing-icon="expanded ? 'ArrowUp' : 'ArrowDown'"
        @click="expanded = !expanded"
      >
        {{
          expanded
            ? "Show less"
            : `Show ${hiddenCount} more ${hiddenCount === 1 ? "group" : "groups"}`
        }}
      </Button>
    </div>
  </div>
</template>
