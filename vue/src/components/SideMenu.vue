<script lang="ts">
import type { VNodeChild } from "vue";
import { type IconName } from "../icons/registry";
import type { ComponentFormat, TrueColor } from "../theme";

export type SideMenuItemType = "link" | "group" | "divider";

export interface SideMenuGuardClaim {
  type: "claim";
  claim: string;
}
export interface SideMenuGuardAnyClaim {
  type: "anyClaim";
  claims: string[];
}
export interface SideMenuGuardAllClaims {
  type: "allClaims";
  claims: string[];
}
export interface SideMenuGuardRole {
  type: "role";
  role: string;
}
export interface SideMenuGuardAnyRole {
  type: "anyRole";
  roles: string[];
}
export interface SideMenuGuardModule {
  type: "module";
  module: string;
}
export interface SideMenuGuardAnyModule {
  type: "anyModule";
  modules: string[];
}
export interface SideMenuGuardCustom {
  type: "custom";
  fn: () => boolean;
}

export type SideMenuItemGuard =
  | SideMenuGuardClaim
  | SideMenuGuardAnyClaim
  | SideMenuGuardAllClaims
  | SideMenuGuardRole
  | SideMenuGuardAnyRole
  | SideMenuGuardModule
  | SideMenuGuardAnyModule
  | SideMenuGuardCustom;

export interface SideMenuItemBase {
  /** When true, the item is not rendered in the menu */
  hidden?: boolean;
  slug: string;
  /** Guard rules — ALL must pass (AND logic). */
  guards?: SideMenuItemGuard[];
}

export interface SideMenuSettings {
  /** When true, the menu is collapsed */
  collapsed?: boolean;
}

export interface SideMenuItemLink extends SideMenuItemBase {
  color?: TrueColor;
  type?: "link";
  label: string;
  path: string;
  icon?: IconName;
  groupName?: string;
  /** Optional badge rendered to the right of the label (e.g. active job count).
   *  A plain number renders as a kit `Badge`, capped at 99 ("99+"). In the
   *  icon rail it rides the tile's corner. */
  badge?: VNodeChild;
  /** The row's icon also rides the SideMenuLayout mobile toggle bar, centred
   *  among the drawer buttons — a tile that navigates to `path` and wears
   *  this row's badge on its corner. Rows without an icon cannot join;
   *  hidden and guards keep a row out of the bar as out of the menu. */
  toggleBar?: boolean;
}

export interface SideMenuItemGroup extends SideMenuItemBase {
  type: "group";
  label: string;
  /** When true, renders a divider line immediately before the group header. */
  hasDivider?: boolean;
}

export interface SideMenuItemDivider extends SideMenuItemBase {
  type: "divider";
  groupName?: string;
}

export type SideMenuItem =
  | SideMenuItemLink
  | SideMenuItemGroup
  | SideMenuItemDivider;

export interface SideMenuProps {
  color?: TrueColor;
  title?: string;
  /** Icon element shown in the logo area (always visible, collapsed or expanded) */
  logoIcon?: VNodeChild;
  /** Text element shown next to the logoIcon when expanded */
  logoText?: VNodeChild;
  items: SideMenuItem[];
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  /** When true, the desktop sidebar uses h-full instead of a fixed calc height. */
  fullHeight?: boolean;
  /** Called with item.guards; return true = show. Omit to show all. */
  guardEvaluator?: (guards: SideMenuItemGuard[]) => boolean;
  /**
   * Active module view filter (e.g. 'all' | 'host' | 'orchestrator').
   * When set to a non-'all' value, items whose module/anyModule guards reference
   * a module listed in `moduleViewOptions` must match this value to be shown.
   * Modules NOT in `moduleViewOptions` (e.g. 'reverse_proxy', 'api') are never
   * subject to the view filter and behave as before.
   * Items with no module guard are always shown.
   */
  activeModuleView?: string;
  /**
   * The set of module names that are treated as view-selectable
   * (e.g. ['host', 'orchestrator']). Only module guards whose value appears
   * in this list are subject to the activeModuleView filter.
   * Defaults to [] (no view filtering on any module).
   */
  moduleViewOptions?: readonly string[];
  /**
   * Pins the view ladder's rung instead of letting the viewport pick it:
   * `desktop` and `tablet` keep the docked panel (tablet wears the same
   * docked composition, the shell has no tighter look of its own); `mobile`
   * draws the offcanvas drawer — backdrop and close button included — at any
   * width. Omitted, the CSS media queries decide, exactly as before.
   */
  format?: ComponentFormat;
}

const getSideMenuColorTokens = (color: TrueColor): SideMenuColorTokens => {
  const tokens: Record<TrueColor, SideMenuColorTokens> = {
    red: {
      bg: "bg-red-50 dark:bg-red-500/10",
      text: "text-red-700 dark:text-red-400",
      hoverBg: "hover:bg-red-100 dark:hover:bg-red-500/20",
      hoverText: "hover:text-red-900 dark:hover:text-red-300",
      iconActive: "text-red-600 dark:text-red-400",
      iconHover: "group-hover:text-red-700 dark:group-hover:text-red-300",
    },
    orange: {
      bg: "bg-orange-50 dark:bg-orange-500/10",
      text: "text-orange-700 dark:text-orange-400",
      hoverBg: "hover:bg-orange-100 dark:hover:bg-orange-500/20",
      hoverText: "hover:text-orange-900 dark:hover:text-orange-300",
      iconActive: "text-orange-600 dark:text-orange-400",
      iconHover: "group-hover:text-orange-700 dark:group-hover:text-orange-300",
    },
    amber: {
      bg: "bg-amber-50 dark:bg-amber-500/10",
      text: "text-amber-700 dark:text-amber-400",
      hoverBg: "hover:bg-amber-100 dark:hover:bg-amber-500/20",
      hoverText: "hover:text-amber-900 dark:hover:text-amber-300",
      iconActive: "text-amber-600 dark:text-amber-400",
      iconHover: "group-hover:text-amber-700 dark:group-hover:text-amber-300",
    },
    yellow: {
      bg: "bg-yellow-50 dark:bg-yellow-500/10",
      text: "text-yellow-700 dark:text-yellow-400",
      hoverBg: "hover:bg-yellow-100 dark:hover:bg-yellow-500/20",
      hoverText: "hover:text-yellow-900 dark:hover:text-yellow-300",
      iconActive: "text-yellow-600 dark:text-yellow-400",
      iconHover: "group-hover:text-yellow-700 dark:group-hover:text-yellow-300",
    },
    lime: {
      bg: "bg-lime-50 dark:bg-lime-500/10",
      text: "text-lime-700 dark:text-lime-400",
      hoverBg: "hover:bg-lime-100 dark:hover:bg-lime-500/20",
      hoverText: "hover:text-lime-900 dark:hover:text-lime-300",
      iconActive: "text-lime-600 dark:text-lime-400",
      iconHover: "group-hover:text-lime-700 dark:group-hover:text-lime-300",
    },
    green: {
      bg: "bg-green-50 dark:bg-green-500/10",
      text: "text-green-700 dark:text-green-400",
      hoverBg: "hover:bg-green-100 dark:hover:bg-green-500/20",
      hoverText: "hover:text-green-900 dark:hover:text-green-300",
      iconActive: "text-green-600 dark:text-green-400",
      iconHover: "group-hover:text-green-700 dark:group-hover:text-green-300",
    },
    emerald: {
      bg: "bg-emerald-50 dark:bg-emerald-500/10",
      text: "text-emerald-700 dark:text-emerald-400",
      hoverBg: "hover:bg-emerald-100 dark:hover:bg-emerald-500/20",
      hoverText: "hover:text-emerald-900 dark:hover:text-emerald-300",
      iconActive: "text-emerald-600 dark:text-emerald-400",
      iconHover: "group-hover:text-emerald-700 dark:group-hover:text-emerald-300",
    },
    teal: {
      bg: "bg-teal-50 dark:bg-teal-500/10",
      text: "text-teal-700 dark:text-teal-400",
      hoverBg: "hover:bg-teal-100 dark:hover:bg-teal-500/20",
      hoverText: "hover:text-teal-900 dark:hover:text-teal-300",
      iconActive: "text-teal-600 dark:text-teal-400",
      iconHover: "group-hover:text-teal-700 dark:group-hover:text-teal-300",
    },
    cyan: {
      bg: "bg-cyan-50 dark:bg-cyan-500/10",
      text: "text-cyan-700 dark:text-cyan-400",
      hoverBg: "hover:bg-cyan-100 dark:hover:bg-cyan-500/20",
      hoverText: "hover:text-cyan-900 dark:hover:text-cyan-300",
      iconActive: "text-cyan-600 dark:text-cyan-400",
      iconHover: "group-hover:text-cyan-700 dark:group-hover:text-cyan-300",
    },
    sky: {
      bg: "bg-sky-50 dark:bg-sky-500/10",
      text: "text-sky-700 dark:text-sky-400",
      hoverBg: "hover:bg-sky-100 dark:hover:bg-sky-500/20",
      hoverText: "hover:text-sky-900 dark:hover:text-sky-300",
      iconActive: "text-sky-600 dark:text-sky-400",
      iconHover: "group-hover:text-sky-700 dark:group-hover:text-sky-300",
    },
    blue: {
      bg: "bg-blue-50 dark:bg-blue-500/10",
      text: "text-blue-700 dark:text-blue-400",
      hoverBg: "hover:bg-blue-100 dark:hover:bg-blue-500/20",
      hoverText: "hover:text-blue-900 dark:hover:text-blue-300",
      iconActive: "text-blue-600 dark:text-blue-400",
      iconHover: "group-hover:text-blue-700 dark:group-hover:text-blue-300",
    },
    indigo: {
      bg: "bg-indigo-50 dark:bg-indigo-500/10",
      text: "text-indigo-700 dark:text-indigo-400",
      hoverBg: "hover:bg-indigo-100 dark:hover:bg-indigo-500/20",
      hoverText: "hover:text-indigo-900 dark:hover:text-indigo-300",
      iconActive: "text-indigo-600 dark:text-indigo-400",
      iconHover: "group-hover:text-indigo-700 dark:group-hover:text-indigo-300",
    },
    violet: {
      bg: "bg-violet-50 dark:bg-violet-500/10",
      text: "text-violet-700 dark:text-violet-400",
      hoverBg: "hover:bg-violet-100 dark:hover:bg-violet-500/20",
      hoverText: "hover:text-violet-900 dark:hover:text-violet-300",
      iconActive: "text-violet-600 dark:text-violet-400",
      iconHover: "group-hover:text-violet-700 dark:group-hover:text-violet-300",
    },
    purple: {
      bg: "bg-purple-50 dark:bg-purple-500/10",
      text: "text-purple-700 dark:text-purple-400",
      hoverBg: "hover:bg-purple-100 dark:hover:bg-purple-500/20",
      hoverText: "hover:text-purple-900 dark:hover:text-purple-300",
      iconActive: "text-purple-600 dark:text-purple-400",
      iconHover: "group-hover:text-purple-700 dark:group-hover:text-purple-300",
    },
    fuchsia: {
      bg: "bg-fuchsia-50 dark:bg-fuchsia-500/10",
      text: "text-fuchsia-700 dark:text-fuchsia-400",
      hoverBg: "hover:bg-fuchsia-100 dark:hover:bg-fuchsia-500/20",
      hoverText: "hover:text-fuchsia-900 dark:hover:text-fuchsia-300",
      iconActive: "text-fuchsia-600 dark:text-fuchsia-400",
      iconHover: "group-hover:text-fuchsia-700 dark:group-hover:text-fuchsia-300",
    },
    rose: {
      bg: "bg-rose-50 dark:bg-rose-500/10",
      text: "text-rose-700 dark:text-rose-400",
      hoverBg: "hover:bg-rose-100 dark:hover:bg-rose-500/20",
      hoverText: "hover:text-rose-900 dark:hover:text-rose-300",
      iconActive: "text-rose-600 dark:text-rose-400",
      iconHover: "group-hover:text-rose-700 dark:group-hover:text-rose-300",
    },
    slate: {
      bg: "bg-slate-50 dark:bg-slate-500/10",
      text: "text-slate-700 dark:text-slate-400",
      hoverBg: "hover:bg-slate-100 dark:hover:bg-slate-500/20",
      hoverText: "hover:text-slate-900 dark:hover:text-slate-300",
      iconActive: "text-slate-600 dark:text-slate-400",
      iconHover: "group-hover:text-slate-700 dark:group-hover:text-slate-300",
    },
    gray: {
      bg: "bg-gray-50 dark:bg-gray-500/10",
      text: "text-gray-700 dark:text-gray-400",
      hoverBg: "hover:bg-gray-100 dark:hover:bg-gray-500/20",
      hoverText: "hover:text-gray-900 dark:hover:text-gray-300",
      iconActive: "text-gray-600 dark:text-gray-400",
      iconHover: "group-hover:text-gray-700 dark:group-hover:text-gray-300",
    },
    zinc: {
      bg: "bg-zinc-50 dark:bg-zinc-500/10",
      text: "text-zinc-700 dark:text-zinc-400",
      hoverBg: "hover:bg-zinc-100 dark:hover:bg-zinc-500/20",
      hoverText: "hover:text-zinc-900 dark:hover:text-zinc-300",
      iconActive: "text-zinc-600 dark:text-zinc-400",
      iconHover: "group-hover:text-zinc-700 dark:group-hover:text-zinc-300",
    },
    neutral: {
      bg: "bg-neutral-100 dark:bg-neutral-800/60",
      text: "text-neutral-900 dark:text-neutral-100",
      hoverBg: "hover:bg-neutral-200 dark:hover:bg-neutral-700/50",
      hoverText: "hover:text-neutral-900 dark:hover:text-neutral-100",
      iconActive: "text-neutral-900 dark:text-neutral-100",
      iconHover: "group-hover:text-neutral-900 dark:group-hover:text-neutral-100",
    },
    stone: {
      bg: "bg-stone-50 dark:bg-stone-500/10",
      text: "text-stone-700 dark:text-stone-400",
      hoverBg: "hover:bg-stone-100 dark:hover:bg-stone-500/20",
      hoverText: "hover:text-stone-900 dark:hover:text-stone-300",
      iconActive: "text-stone-600 dark:text-stone-400",
      iconHover: "group-hover:text-stone-700 dark:group-hover:text-stone-300",
    },
  };
  return tokens[color] ?? tokens.blue;
};

type SideMenuColorTokens = {
  bg: string;
  text: string;
  hoverBg: string;
  hoverText: string;
  iconActive: string;
  iconHover: string;
};

type SideMenuRenderEntry =
  | { kind: "divider"; key: string }
  | { kind: "group"; key: string; item: SideMenuItemGroup; first: boolean }
  | {
      kind: "link";
      key: string;
      item: SideMenuItemLink;
      active: boolean;
      tokens: SideMenuColorTokens;
    };
</script>

<script setup lang="ts">
import { computed, ref } from "vue";
import classNames from "classnames";
import {
  SIDE_MENU_HEADER_FILL,
  SIDE_MENU_HEADER_HEIGHT,
  SIDE_MENU_HEADER_SEAM,
  THIN_SCROLLBAR,
} from "../theme";
import { useKitT } from "../i18n";
import { RouterLink, useRoute } from "vue-router";
import CustomIcon from "./CustomIcon.vue";
import Badge from "./Badge.vue";
import { useClassAttrs } from "../utils/attrsUtils";
import VNodeRenderer from "./internal/VNodeRenderer";

defineOptions({ name: "SideMenu", inheritAttrs: false });

const t = useKitT();

const props = withDefaults(defineProps<SideMenuProps>(), {
  collapsed: false,
  mobileOpen: false,
  fullHeight: false,
  moduleViewOptions: () => [],
  color: "blue",
});

const { classAttr } = useClassAttrs();
const route = useRoute();
const internalCollapsed = ref(false);

const isCollapsed = computed(() =>
  props.onToggleCollapse ? props.collapsed : internalCollapsed.value,
);
// The shared header seam — `PageHeader` paints the same constants into the
// main column, so the line crossing the shell cannot drift between the two.
const logoHeaderClass = computed(() =>
  classNames(
    "relative z-50 flex items-center border-b px-4 py-4",
    SIDE_MENU_HEADER_HEIGHT,
    SIDE_MENU_HEADER_FILL,
    SIDE_MENU_HEADER_SEAM,
    isCollapsed.value && "justify-center",
  ),
);
const toggleCollapse = () => {
  if (props.onToggleCollapse) {
    props.onToggleCollapse();
  } else {
    internalCollapsed.value = !internalCollapsed.value;
  }
};

const isActive = (path: string) => {
  if (path === "/") return route.path === "/";
  return route.path.startsWith(path);
};

const visibleItems = computed(() => {
  const { items, guardEvaluator, activeModuleView, moduleViewOptions } = props;
  const isViewFiltered = !!activeModuleView && activeModuleView !== "all";

  const passesModuleViewFilter = (guards: SideMenuItemGuard[]): boolean => {
    if (!isViewFiltered || moduleViewOptions.length === 0) return true;
    for (const guard of guards) {
      if (guard.type === "module") {
        // Only view-filter this guard if the module is a known view option
        if (
          moduleViewOptions.includes(guard.module) &&
          guard.module !== activeModuleView
        )
          return false;
      } else if (guard.type === "anyModule") {
        // Only look at the subset of modules that are view options
        const viewModulesInGuard = guard.modules.filter((m) =>
          moduleViewOptions.includes(m),
        );
        if (
          viewModulesInGuard.length > 0 &&
          !viewModulesInGuard.includes(activeModuleView!)
        )
          return false;
      }
    }
    return true;
  };

  const passesGuard = (item: SideMenuItem): boolean => {
    if (item.hidden) return false;
    if (item.guards?.length) {
      if (!passesModuleViewFilter(item.guards)) return false;
      if (guardEvaluator) return guardEvaluator(item.guards);
    }
    return true;
  };

  // Which group slugs have ≥1 visible link?
  const groupsWithVisibleLinks = new Set<string>();
  items.forEach((item) => {
    if (item.type !== "group" && item.type !== "divider" && passesGuard(item)) {
      const link = item as SideMenuItemLink;
      if (link.groupName) groupsWithVisibleLinks.add(link.groupName);
    }
  });

  return items.filter((item) => {
    if (!passesGuard(item)) return false;
    if (item.type === "group") return groupsWithVisibleLinks.has(item.slug);
    // Standalone dividers: hide if groupName set but that group has no visible links
    if (item.type === "divider")
      return !item.groupName || groupsWithVisibleLinks.has(item.groupName);
    return true;
  });
});

const renderEntries = computed<SideMenuRenderEntry[]>(() =>
  visibleItems.value.map((item, index) => {
    if (item.type === "divider") {
      return { kind: "divider", key: `divider-${index}` };
    }
    if (item.type === "group") {
      return {
        kind: "group",
        key: `group-${index}-${item.label}`,
        item,
        first: index === 0,
      };
    }
    const linkItem = item as SideMenuItemLink;
    return {
      kind: "link",
      key: linkItem.path,
      item: linkItem,
      active: isActive(linkItem.path),
      tokens: getSideMenuColorTokens(linkItem.color || props.color),
    };
  }),
);

// A pinned format swaps the CSS viewport gate: `mobile` always draws the
// drawer aside (and its backdrop), the docked rungs never do; omitted keeps
// the `md:` queries deciding.
const drawerGate = computed(() =>
  props.format === "mobile" ? "" : props.format ? "hidden" : "md:hidden",
);
const dockedGate = computed(() =>
  props.format === "mobile" ? "hidden" : props.format ? "flex" : "hidden md:flex",
);

// Mobile Overlay Classes
const mobileClasses = computed(
  () => `
    fixed inset-y-0 left-0 z-[60] w-64 bg-white/90 dark:bg-neutral-900/95 backdrop-blur-xl transition-transform duration-300 ease-in-out ${drawerGate.value}
    ${props.mobileOpen ? "translate-x-0" : "-translate-x-full"}
  `,
);

// Desktop Classes
// NOTE: backdrop-blur is intentionally NOT on this element — it would create a CSS stacking
// context that scopes child z-indices, preventing the logo from escaping the overlay.
// The blur + background are applied via an inner absolute layer instead.
const desktopClasses = computed(
  () => `
    ${dockedGate.value} flex-col flex-shrink-0 relative ${props.fullHeight ? "h-full" : "sticky top-16 h-[calc(100vh-64px)]"}
    transition-all duration-300
    shadow-[10px_0_30px_-10px_rgba(0,0,0,0.1)] dark:shadow-[10px_0_30px_-10px_rgba(0,0,0,0.4)] overflow-hidden
    ${isCollapsed.value ? "w-[68px]" : "w-64"}
  `,
);

// Dither Noise Overlay
const noiseStyle = {
  backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
};

const handleLinkClick = () => {
  if (props.mobileOpen) props.onCloseMobile?.();
};
</script>

<template>
  <!-- Mobile Backdrop -->
  <div
    v-if="mobileOpen"
    :class="`fixed inset-0 z-50 bg-black/20 backdrop-blur-sm ${drawerGate}`"
    @click="onCloseMobile?.()"
  />

  <!-- Mobile Sidebar (isMobile = true) / Desktop Sidebar (isMobile = false) -->
  <aside
    v-for="isMobile in [true, false]"
    :key="isMobile ? 'mobile' : 'desktop'"
    :class="classNames(isMobile ? mobileClasses : desktopClasses, classAttr)"
  >
    <!-- Glass background — kept on a separate layer so the outer wrapper doesn't
         create a stacking context. This lets child elements use root-level z-indices. -->
    <div
      v-if="!isMobile"
      class="absolute inset-0 backdrop-blur-2xl bg-white/70 dark:bg-neutral-900/90 pointer-events-none"
    />
    <!-- Dither Noise Overlay -->
    <div
      class="absolute inset-0 opacity-[0.4] pointer-events-none mix-blend-overlay"
      :style="noiseStyle"
    />
    <div class="relative h-full flex flex-col w-full">
      <!-- Logo Header -->
      <div
        v-if="logoIcon || logoText || $slots.logoIcon || $slots.logoText"
        :class="logoHeaderClass"
      >
        <div v-if="logoIcon || $slots.logoIcon" class="shrink-0">
          <slot name="logoIcon"><VNodeRenderer :nodes="logoIcon" /></slot>
        </div>
        <div
          v-if="logoText || $slots.logoText"
          :class="`overflow-hidden transition-all duration-300 ${isCollapsed ? 'w-0 opacity-0 ml-0' : 'w-auto opacity-100 ml-3'}`"
        >
          <div class="whitespace-nowrap">
            <slot name="logoText"><VNodeRenderer :nodes="logoText" /></slot>
          </div>
        </div>
      </div>

      <!-- Title + Mobile Close -->
      <div
        v-if="title || isMobile"
        :class="`px-6 pt-4 pb-2 flex items-center ${isCollapsed && !isMobile ? 'justify-center px-3' : 'justify-between'}`"
      >
        <h2
          v-if="title && !(isCollapsed && !isMobile)"
          class="text-xs font-semibold text-gray-400 dark:text-neutral-500 uppercase tracking-wider whitespace-nowrap"
        >
          {{ title }}
        </h2>
        <!-- Mobile Close Button -->
        <button
          v-if="isMobile"
          class="flex items-center justify-center p-1 rounded-lg hover:bg-white/50 dark:hover:bg-neutral-700/50 text-gray-400 dark:text-neutral-500 hover:text-gray-700 dark:hover:text-neutral-200 transition-colors ml-auto"
          @click="onCloseMobile?.()"
        >
          <CustomIcon icon="Close" class="w-5 h-5" />
        </button>
      </div>

      <!-- Navigation Items. `overflow-x-hidden` is not decoration: with one
           axis `auto`, CSS computes the other — `visible` included — to `auto`
           too, so a row wider than the panel (a `shrink-0` badge, say) grew a
           native sideways bar. A nav list has one axis. -->
      <div
        :class="
          classNames(
            'flex-1 px-3 py-1 overflow-y-auto overflow-x-hidden w-full',
            THIN_SCROLLBAR,
          )
        "
      >
        <nav class="space-y-1 w-full">
          <template v-for="entry in renderEntries" :key="entry.key">
            <!-- Divider -->
            <div
              v-if="entry.kind === 'divider'"
              :class="`my-2 border-t border-gray-200/60 dark:border-neutral-700/60 ${isCollapsed && !isMobile ? 'mx-1' : 'mx-0'}`"
            />

            <!-- Group Header -->
            <template v-else-if="entry.kind === 'group'">
              <template v-if="!(isCollapsed && !isMobile)">
                <div
                  v-if="entry.item.hasDivider"
                  :class="`my-2 border-t border-gray-200/60 ${isCollapsed && !isMobile ? 'mx-1' : 'mx-0'}`"
                />
                <div
                  :class="`px-3 py-1 mb-1 text-xs font-semibold text-gray-400 dark:text-neutral-500 uppercase tracking-wider ${entry.first ? 'mt-1' : 'mt-4'}`"
                >
                  {{ entry.item.label }}
                </div>
              </template>
            </template>

            <!-- Link (Default) -->
            <RouterLink
              v-else
              :to="entry.item.path"
              :title="isCollapsed && !isMobile ? entry.item.label : undefined"
              :class="`relative group flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-150 ${
                entry.active
                  ? `${entry.tokens.bg} ${entry.tokens.text} shadow-sm`
                  : `text-gray-600 dark:text-neutral-400 ${entry.tokens.hoverBg} ${entry.tokens.hoverText}`
              } ${isCollapsed && !isMobile ? 'justify-center' : ''}`"
              @click="handleLinkClick"
            >
              <div
                v-if="entry.item.icon"
                :class="`flex items-center justify-center relative shrink-0 ${isCollapsed && !isMobile ? '' : 'mr-3'}`"
              >
                <CustomIcon
                  :icon="entry.item.icon"
                  :class="`h-5 w-5 transition-colors duration-150 ${entry.active ? entry.tokens.iconActive : `text-gray-400 dark:text-neutral-500 ${entry.tokens.iconHover}`}`"
                />
              </div>
              <!-- Badge in the rail: pinned to the tile's corner — the link
                   itself carries `relative`, so the disc sits at the tile
                   corner instead of over the 20px icon box, where an 18px
                   count covered most of the glyph. A plain number rides the
                   kit's `Badge`, capped at 99. -->
              <span
                v-if="isCollapsed && !isMobile && entry.item.badge"
                class="absolute -top-1 -right-1"
              >
                <Badge v-if="typeof entry.item.badge === 'number'" :count="entry.item.badge" />
                <VNodeRenderer v-else :nodes="entry.item.badge" />
              </span>
              <span
                v-if="!(isCollapsed && !isMobile)"
                class="whitespace-nowrap overflow-hidden text-ellipsis flex-1"
              >
                {{ entry.item.label }}
              </span>
              <!-- Badge in expanded mode: right-aligned next to label -->
              <span
                v-if="!(isCollapsed && !isMobile) && entry.item.badge"
                class="ml-auto shrink-0 pl-2"
              >
                <Badge v-if="typeof entry.item.badge === 'number'" :count="entry.item.badge" />
                <VNodeRenderer v-else :nodes="entry.item.badge" />
              </span>
            </RouterLink>
          </template>
        </nav>
      </div>

      <!-- Collapse Toggle (desktop only) -->
      <div
        v-if="!isMobile"
        class="shrink-0 border-t border-gray-200/60 dark:border-neutral-700/60 px-3 py-3"
      >
        <button
          :class="`flex items-center w-full px-3 py-2 text-sm font-medium rounded-lg text-gray-500 dark:text-neutral-400 hover:bg-gray-100 dark:hover:bg-neutral-700/50 hover:text-gray-700 dark:hover:text-neutral-200 transition-colors ${
            isCollapsed ? 'justify-center' : ''
          }`"
          :title="isCollapsed ? t('kit.sidemenu.expandSidebar') : t('kit.sidemenu.collapseSidebar')"
          @click="toggleCollapse"
        >
          <CustomIcon
            :icon="isCollapsed ? 'ArrowChevronRight' : 'ArrowChevronLeft'"
            class="w-4 h-4 shrink-0"
          />
          <span v-if="!isCollapsed" class="ml-3 whitespace-nowrap">Collapse</span>
        </button>
      </div>
    </div>
  </aside>
</template>
