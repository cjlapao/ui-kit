<script lang="ts">
import type { VNodeChild } from "vue";
import type { SideMenuProps } from "./SideMenu.vue";
import type { ComponentFormat, SidebarSide } from "../theme/Theme";

export interface SideMenuLayoutProps {
  /** Props passed to the SideMenu component (including color). */
  sideMenuProps: SideMenuProps;
  /** Which end of the mobile toggle bar the drawer button sits at. The kit's
   * shared edge vocabulary — the same `SidebarSide` the menu docks with.
   * @default "right" */
  mobileToggleAlign?: SidebarSide;
  /** Which edge of the main column the mobile toggle bar sticks to — the seam
   * hairline flips with it. The bar stays first in the DOM (tab order
   * unchanged); `order-last` drops it visually below the body.
   * @default "top" */
  mobileTogglePosition?: "top" | "bottom";
  /**
   * Pins the view ladder's rung instead of reading the viewport: `desktop`
   * and `tablet` dock the menu and drop the toggle bar (tablet wears the same
   * docked composition, the shell has no tighter look of its own); `mobile`
   * draws the offcanvas drawer and the toggle bar at any width — its button
   * follows `mobileToggleAlign` and `mobileTogglePosition`. Forwarded to the
   * menu. Omitted, the CSS media queries decide, exactly as before.
   */
  format?: ComponentFormat;
  /** Breathing room, in px, between the `toggleBar` tiles in the bar's
   * centred group.
   * @default 8 */
  mobileToggleGap?: number;
  /** Height, in px, of the mobile toggle bar. The drawer button and the
   * `toggleBar` tiles float centred inside it.
   * @default 44 */
  mobileToggleHeight?: number;
  /** Additional class name for the header section */
  headerClassName?: string;
  /** Additional class name for the scrollable body */
  bodyClassName?: string;
  /**
   * Per-item actions from the list/sidebar (e.g. edit/delete buttons for the active item).
   * Consumed by the header via `useSideMenuActions`.
   */
  sideItemActions?: VNodeChild;
  /**
   * Actions from the detail/side panel (e.g. PageHeader action buttons).
   * Consumed by the header via `useSideMenuActions`.
   */
  sidePanelActions?: VNodeChild;
}
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import { RouterLink, useRoute } from "vue-router";
import classNames from "classnames";
import SideMenu from "./SideMenu.vue";
import type { SideMenuItemLink } from "./SideMenu.vue";
import CustomIcon from "./CustomIcon.vue";
import Badge from "./Badge.vue";
import VNodeRenderer from "./internal/VNodeRenderer";
import { SideMenuActionsProvider } from "../contexts/SideMenuActionsContext";
import { useClassAttrs } from "../utils/attrsUtils";

defineOptions({ name: "SideMenuLayout", inheritAttrs: false });

const props = defineProps<SideMenuLayoutProps>();

const { classAttr } = useClassAttrs();

const collapsed = ref(props.sideMenuProps.collapsed ?? false);
const mobileOpen = ref(false);

const handleToggleCollapse = () => {
  if (props.sideMenuProps.onToggleCollapse) {
    props.sideMenuProps.onToggleCollapse();
  } else {
    collapsed.value = !collapsed.value;
  }
};

const isCollapsed = computed(() =>
  props.sideMenuProps.onToggleCollapse
    ? (props.sideMenuProps.collapsed ?? false)
    : collapsed.value,
);

const handleCloseMobile = () => {
  if (props.sideMenuProps.onCloseMobile) {
    props.sideMenuProps.onCloseMobile();
  } else {
    mobileOpen.value = false;
  }
};

const isMobileOpen = computed(() =>
  props.sideMenuProps.onCloseMobile
    ? (props.sideMenuProps.mobileOpen ?? false)
    : mobileOpen.value,
);

// Mirrors the React `{...sideMenuProps}` spread with explicit overrides —
// computed as a single object so overrides replace (not chain with) any
// callbacks already present in `sideMenuProps`.
const mergedSideMenuProps = computed<SideMenuProps>(() => ({
  ...props.sideMenuProps,
  collapsed: isCollapsed.value,
  onToggleCollapse: handleToggleCollapse,
  mobileOpen: isMobileOpen.value,
  onCloseMobile: handleCloseMobile,
  fullHeight: true,
  ...(props.format !== undefined ? { format: props.format } : {}),
}));

const rootClass = computed(() =>
  classNames("flex h-full w-full overflow-hidden bg-gray-50", classAttr.value),
);

// Rows may lend their icon to the mobile toggle bar. The menu's own contract
// decides: only link rows with a path and an icon join, and a row the menu
// hides — by `hidden` or by guards — never shows in the bar.
const route = useRoute();
const toggleBarItems = computed(
  () =>
    props.sideMenuProps.items.filter(
      (
        item,
      ): item is SideMenuItemLink & {
        icon: NonNullable<SideMenuItemLink["icon"]>;
      } =>
        item.type !== "group" &&
        item.type !== "divider" &&
        item.toggleBar === true &&
        typeof item.path === "string" &&
        !!item.icon &&
        !item.hidden &&
        (!props.sideMenuProps.guardEvaluator ||
          !item.guards ||
          props.sideMenuProps.guardEvaluator(item.guards)),
    ),
);
const toggleBarActive = (item: SideMenuItemLink) => route.path === item.path;

const toggleBarClass = computed(() =>
  classNames(
    // A pinned format overrides the CSS gate: the mobile rung always shows
    // the bar, the docked rungs never; omitted leaves `md:` to the window.
    props.format === "mobile"
      ? "flex"
      : props.format
        ? "hidden"
        : "md:hidden flex",
    "relative items-center bg-white px-3",
    props.mobileTogglePosition === "bottom" && "order-last",
    props.mobileToggleAlign === "left" ? "justify-start" : "justify-end",
  ),
);
</script>

<template>
  <SideMenuActionsProvider
    :initial-side-item-actions="sideItemActions"
    :initial-side-panel-actions="sidePanelActions"
  >
    <div :class="rootClass">
      <!-- Side Menu -->
      <SideMenu v-bind="mergedSideMenuProps" />

      <!-- Main Content Area -->
      <div class="flex flex-1 flex-col min-w-0 h-full">
        <!-- Mobile menu toggle -->
        <div
          :class="toggleBarClass"
          :style="{ height: `${props.mobileToggleHeight ?? 44}px` }"
        >
          <!-- Seam hairline as an overlay, not a border: a border eats a
               pixel of the box the centring reads, and every button then
               sits a hair under the bar's middle. -->
          <span
            aria-hidden="true"
            data-toggle-seam
            :class="
              classNames(
                'pointer-events-none absolute inset-x-0 h-px bg-gray-200',
                props.mobileTogglePosition === 'bottom' ? 'top-0' : 'bottom-0',
              )
            "
          />
          <!-- Tagged rows ride the centre, no matter which end the buttons
               sit at — the bar's flex keeps them at their edge. -->
          <div
            v-if="toggleBarItems.length"
            data-toggle-bar
            :style="{ gap: `${props.mobileToggleGap ?? 8}px` }"
            class="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center"
          >
            <RouterLink
              v-for="item in toggleBarItems"
              :key="item.slug"
              :to="item.path"
              :aria-label="item.label"
              :title="item.label"
              :aria-current="toggleBarActive(item) ? 'page' : undefined"
              :class="
                classNames(
                  'relative flex items-center justify-center p-1.5 rounded-lg',
                  toggleBarActive(item)
                    ? 'text-gray-900'
                    : 'text-gray-500 hover:bg-gray-100',
                )
              "
            >
              <CustomIcon :icon="item.icon" class="w-5 h-5" />
              <span v-if="item.badge" class="absolute -top-1 -right-1">
                <Badge v-if="typeof item.badge === 'number'" :count="item.badge" />
                <VNodeRenderer v-else :nodes="item.badge" />
              </span>
            </RouterLink>
          </div>
          <button
            class="flex items-center justify-center p-1.5 rounded-lg hover:bg-gray-100 text-gray-500"
            aria-label="Open menu"
            @click="mobileOpen = true"
          >
            <CustomIcon icon="ViewRows" class="w-5 h-5" />
          </button>
        </div>

        <!-- Header -->
        <div
          v-if="$slots.header"
          :class="classNames('flex-shrink-0', headerClassName)"
        >
          <slot name="header" />
        </div>

        <!-- Scrollable Body -->
        <main :class="classNames('flex-1 overflow-y-auto', bodyClassName)">
          <slot />
        </main>
      </div>
    </div>
  </SideMenuActionsProvider>
</template>
