import React, { useLayoutEffect, useRef, useState } from "react";
import classNames from "classnames";
import { Link, useLocation } from "react-router-dom";
import SideMenu, {
  useSidebarIsMobile,
  type SideMenuItemLink,
  type SideMenuProps,
} from "./SideMenu";
import CustomIcon from "./CustomIcon";
import { renderSideMenuBadge } from "./SideMenuIconButton";
import { useKitT } from "../i18n";
import {
  getSidebarSurfaceTokens,
  type ComponentFormat,
  type SidebarSide,
} from "../theme/Theme";
import { SideMenuActionsProvider } from "../contexts/SideMenuActionsContext";

export interface SideMenuLayoutProps {
  /** Props passed to the SideMenu component (including color). */
  sideMenuProps: SideMenuProps;
  /**
   * A second SideMenu on the right edge (dual sidebars). Its collapse and
   * mobile-drawer state are managed by the layout.
   */
  rightSideMenuProps?: SideMenuProps;
  /**
   * Multi sidebars: an extra menu rendered next to the primary. While this is
   * set, the primary defaults to a hover rail. Use multiMenuMode="joined"
   * for a permanent icon rail next to an optionally hidden secondary panel.
   */
  secondarySideMenuProps?: SideMenuProps;
  /** Joined mode: show the secondary menu. No secondary props always hides it. */
  secondaryOpen?: boolean;
  /** Initial joined secondary visibility when uncontrolled. @default true */
  defaultSecondaryOpen?: boolean;
  /** Requested visibility change (Escape within the desktop secondary menu). */
  onSecondaryOpenChange?: (open: boolean) => void;
  /** Multi-menu presentation. Joined pins the primary to an icon rail and
   * combines the secondary and body in one responsive shell, even without secondary props.
   * @default "hover" */
  multiMenuMode?: "hover" | "joined";
  /** Which end of the mobile toggle bar the drawer buttons sit at. The kit's
   * shared edge vocabulary — the same `SidebarSide` the menu docks with.
   * @default "right" */
  mobileToggleAlign?: SidebarSide;
  /** Which edge of the main column the mobile toggle bar sticks to — the seam
   * hairline flips with it. The bar stays first in the DOM (tab order
   * unchanged); `order-last` drops it visually below the body.
   * @default "top" */
  mobileTogglePosition?: "top" | "bottom";
  /** Breathing room, in px, between the `toggleBar` tiles in the bar's
   * centred group.
   * @default 8 */
  mobileToggleGap?: number;
  /** Height, in px, of the mobile toggle bar. The drawer buttons and the
   * `toggleBar` tiles float centred inside it.
   * @default 44 */
  mobileToggleHeight?: number;
  /**
   * Pins the view ladder's rung instead of reading the viewport: `desktop`
   * and `tablet` dock every menu and drop the toggle bar (tablet wears the
   * same docked composition, the shell has no tighter look of its own);
   * `mobile` draws the offcanvas drawers and the toggle bar at any width —
   * its buttons follow `mobileToggleAlign` and `mobileTogglePosition`.
   * Forwarded to the unjoined menus; the joined rail keeps the layout-wide
   * drawer. Omitted, the viewport decides, exactly as before.
   */
  format?: ComponentFormat;
  /** Content rendered in the fixed header bar at the top of the main area */
  header?: React.ReactNode;
  /** Main scrollable body content */
  children?: React.ReactNode;
  /** Additional class name for the root container */
  className?: string;
  /** Additional class name for the header section */
  headerClassName?: string;
  /** Additional class name for the scrollable body */
  bodyClassName?: string;
  /**
   * Per-item actions from the list/sidebar (e.g. edit/delete buttons for the active item).
   * Consumed by the header via `useSideMenuActions`.
   */
  sideItemActions?: React.ReactNode;
  /**
   * Actions from the detail/side panel (e.g. PageHeader action buttons).
   * Consumed by the header via `useSideMenuActions`.
   */
  sidePanelActions?: React.ReactNode;
}

/** A link row tagged for the mobile toggle bar — it navigates to `path` and
 * the icon is the tile, so both must be there; the filter guarantees it. */
type ToggleBarItem = SideMenuItemLink & {
  icon: NonNullable<SideMenuItemLink["icon"]>;
  path: string;
};

/**
 * A `toggleBar` row's tile in the mobile toggle bar: the row's icon riding a
 * centred group of its own, navigating to `path` — `badge` on the tile's
 * corner, as in the icon rail. Its own component so the router hooks mount
 * only when the bar actually carries icons: a layout without tagged rows
 * never asks for a router.
 */
const ToggleBarIcon = ({ item }: { item: ToggleBarItem }) => {
  const location = useLocation();
  const active = location.pathname === item.path;
  return (
    <Link
      to={item.path}
      aria-label={item.label}
      aria-current={active ? "page" : undefined}
      title={item.label}
      className={classNames(
        "relative flex items-center justify-center p-1.5 rounded-lg",
        active
          ? "text-neutral-900 dark:text-white"
          : "text-neutral-500 hover:bg-neutral-100 hover:text-neutral-700 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-200",
      )}
    >
      <CustomIcon icon={item.icon} className="w-5 h-5" />
      {item.badge && (
        <span className="absolute -top-1 -right-1">
          {renderSideMenuBadge(item.badge)}
        </span>
      )}
    </Link>
  );
};

export const SideMenuLayout = ({
  sideMenuProps,
  rightSideMenuProps,
  secondarySideMenuProps,
  secondaryOpen,
  defaultSecondaryOpen = true,
  onSecondaryOpenChange,
  multiMenuMode = "hover",
  mobileToggleAlign = "right",
  mobileTogglePosition = "top",
  mobileToggleGap = 8,
  mobileToggleHeight = 44,
  format,
  header,
  children,
  className,
  headerClassName,
  bodyClassName,
  sideItemActions,
  sidePanelActions,
}: SideMenuLayoutProps) => {
  const t = useKitT();
  const viewportMobile = useSidebarIsMobile(sideMenuProps.responsive ?? true);
  // A pinned format pins the shell's rung: `mobile` draws the drawers and the
  // toggle bar at any width, the docked rungs never do.
  const isMobile = format === undefined ? viewportMobile : format === "mobile";
  const isMulti = !!secondarySideMenuProps;
  const isJoined = multiMenuMode === "joined";
  // Rows may lend their icon to the mobile toggle bar. The menu's own
  // contract decides: only link rows with a path and an icon join, and a
  // row the menu hides — by `hidden` or by guards — never shows in the bar.
  const toggleBarItems = sideMenuProps.items.filter(
    (item): item is ToggleBarItem =>
      item.type !== "group" &&
      item.type !== "divider" &&
      item.type !== "select" &&
      item.toggleBar === true &&
      typeof item.path === "string" &&
      !!item.icon &&
      !item.hidden &&
      (!sideMenuProps.guardEvaluator ||
        !item.guards ||
        sideMenuProps.guardEvaluator(item.guards)),
  );
  const [internalSecondaryOpen, setInternalSecondaryOpen] = useState(defaultSecondaryOpen);
  const secondaryVisible = Boolean(secondarySideMenuProps) && (secondaryOpen ?? internalSecondaryOpen);
  // Preserve outgoing content while its width closes, including when a section
  // removes its menu props. It remains inert until another menu is available.
  const lastSecondaryProps = useRef(secondarySideMenuProps);
  useLayoutEffect(() => {
    if (secondarySideMenuProps) lastSecondaryProps.current = secondarySideMenuProps;
  }, [secondarySideMenuProps]);
  const displayedSecondaryProps = secondarySideMenuProps ?? lastSecondaryProps.current;
  const secondaryRef = useRef<HTMLDivElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (!secondaryVisible && secondaryRef.current?.contains(document.activeElement)) {
      mainRef.current?.focus({ preventScroll: true });
    }
  }, [secondaryVisible]);
  const requestSecondaryOpen = (open: boolean) => {
    if (secondaryOpen === undefined) setInternalSecondaryOpen(open);
    onSecondaryOpenChange?.(open);
  };

  const [collapsed, setCollapsed] = useState(sideMenuProps.collapsed ?? false);
  const [rightCollapsed, setRightCollapsed] = useState(
    rightSideMenuProps?.collapsed ?? false,
  );
  const [secondaryCollapsed, setSecondaryCollapsed] = useState(
    secondarySideMenuProps?.collapsed ?? false,
  );
  const [mobileOpen, setMobileOpen] = useState(false);
  const [rightMobileOpen, setRightMobileOpen] = useState(false);

  const handleToggleCollapse = () => {
    if (sideMenuProps.onToggleCollapse) {
      sideMenuProps.onToggleCollapse();
    } else {
      setCollapsed((prev) => !prev);
    }
  };

  const isCollapsed = sideMenuProps.onToggleCollapse
    ? (sideMenuProps.collapsed ?? false)
    : collapsed;

  const handleCloseMobile = () => {
    if (sideMenuProps.onCloseMobile) {
      sideMenuProps.onCloseMobile();
    } else {
      setMobileOpen(false);
    }
  };

  const isMobileOpen = sideMenuProps.onCloseMobile
    ? (sideMenuProps.mobileOpen ?? false)
    : mobileOpen;

  // Right menu — its own collapse / drawer state, mirrored from the primary.
  const handleRightToggleCollapse = () => {
    if (rightSideMenuProps?.onToggleCollapse) {
      rightSideMenuProps.onToggleCollapse();
    } else {
      setRightCollapsed((prev) => !prev);
    }
  };

  const isRightCollapsed = rightSideMenuProps?.onToggleCollapse
    ? (rightSideMenuProps.collapsed ?? false)
    : rightCollapsed;

  const handleRightCloseMobile = () => {
    if (rightSideMenuProps?.onCloseMobile) {
      rightSideMenuProps.onCloseMobile();
    } else {
      setRightMobileOpen(false);
    }
  };

  const isRightMobileOpen = rightSideMenuProps?.onCloseMobile
    ? (rightSideMenuProps.mobileOpen ?? false)
    : rightMobileOpen;

  // Secondary (multi) menu — plain managed collapse.
  const handleSecondaryToggleCollapse = () => {
    if (secondarySideMenuProps?.onToggleCollapse) {
      secondarySideMenuProps.onToggleCollapse();
    } else {
      setSecondaryCollapsed((prev) => !prev);
    }
  };

  const isSecondaryCollapsed = secondarySideMenuProps?.onToggleCollapse
    ? (secondarySideMenuProps.collapsed ?? false)
    : secondaryCollapsed;

  const primaryProps: SideMenuProps = {
    ...sideMenuProps,
    side: "left",
    mobileOpen: isMobileOpen,
    onCloseMobile: handleCloseMobile,
    fullHeight: true,
    // Multi mode pins the primary to the hover rail: always collapsed,
    // expanding as an overlay on hover. `openOnHover` owns that state, so the
    // collapse wiring is not passed through — and since collapsing is opt-in
    // on SideMenu, the layout opts the rail in itself.
    ...(isJoined
      ? { joinedRole: "rail" as const, responsive: false, mobileOpen: false }
      : isMulti
        ? { collapsible: "icon" as const, openOnHover: true }
        : {
            collapsed: isCollapsed,
            onToggleCollapse: handleToggleCollapse,
          }),
    // The pinned rung reaches the menus that dock themselves; the joined rail
    // is desktop by construction — its drawer is the layout's whole-shell one.
    ...(format === undefined || isJoined ? {} : { format }),
  };

  const rightProps: SideMenuProps = {
    ...rightSideMenuProps!,
    side: "right",
    collapsed: isRightCollapsed,
    onToggleCollapse: handleRightToggleCollapse,
    mobileOpen: isRightMobileOpen,
    onCloseMobile: handleRightCloseMobile,
    fullHeight: true,
    ...(format === undefined ? {} : { format }),
  };

  const secondaryProps: SideMenuProps = {
    ...displayedSecondaryProps!,
    side: "left",
    collapsed: isSecondaryCollapsed,
    onToggleCollapse: handleSecondaryToggleCollapse,
    fullHeight: true,
    ...(format === undefined || isJoined ? {} : { format }),
    ...(isJoined ? {
      joinedRole: "panel" as const,
      responsive: false,
      mobileOpen: isMobileOpen,
      onCloseMobile: handleCloseMobile,
      // Surface family comes from the primary; content/accent remain independent.
      variant: sideMenuProps.variant,
    } : {}),
  };

  const joinedSurface = isJoined && (
    <div
      aria-hidden="true"
      data-joined-surface
      className={classNames(
        "pointer-events-none absolute inset-y-2 left-[68px] right-0 rounded-l-2xl",
        getSidebarSurfaceTokens(sideMenuProps.variant ?? "sidebar", sideMenuProps.color ?? "blue").fill,
      )}
    />
  );

  return (
    <SideMenuActionsProvider
      initialSideItemActions={sideItemActions}
      initialSidePanelActions={sidePanelActions}
    >
      <div
        className={classNames(
          "relative flex h-full w-full overflow-hidden",
          isJoined ? "bg-neutral-100 dark:bg-neutral-950" : "bg-neutral-50 dark:bg-neutral-950",
          className,
        )}
      >
        {isJoined && !isMobile && joinedSurface}
        {isJoined ? (
          <>
            {isMobile && isMobileOpen && (
              // Pointer backdrop; the close button and Escape provide keyboard dismissal.
              // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
              <div className="fixed inset-0 z-50 bg-black/20 backdrop-blur-sm" onClick={handleCloseMobile} />
            )}
            {/* One drawer on mobile keeps both navigation levels reachable. */}
            {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- Escape dismissal for native controls inside */}
            <div
              data-joined-menu
              inert={(isMobile && !isMobileOpen) || undefined}
              onKeyDown={(event) => {
                if (isMobile && event.key === "Escape") handleCloseMobile();
              }}
              className={classNames(
                "flex max-w-[calc(100vw-1rem)] shrink-0 transition-[width,transform] duration-250 ease-in-out motion-reduce:transition-none",
                isMobile
                  ? "fixed inset-y-0 left-0 z-[60] flex-col bg-neutral-100 dark:bg-neutral-950"
                  : "h-full",
                isMobile && !isMobileOpen && "-translate-x-full",
              )}
              style={{ width: secondaryVisible ? 324 : 68 }}
            >
              {isMobile && (
                // The rail centres its icons, so when the drawer is just the
                // rail the close button rides that same centre and floats in
                // the middle of the band it defines (symmetric padding, as in
                // the toggle bar). An open secondary widens the drawer into a
                // panel and the button earns its corner back.
                <div
                  className={classNames(
                    "flex shrink-0 px-3 py-2",
                    secondaryVisible ? "justify-end" : "justify-center",
                  )}
                >
                  <button type="button" onClick={handleCloseMobile} aria-label={t("kit.sidemenu.closeAria")}
                    className="flex items-center justify-center p-1.5 rounded-lg text-neutral-600 hover:bg-neutral-200 dark:text-neutral-300 dark:hover:bg-neutral-800">
                    <CustomIcon icon="Close" className="h-5 w-5" />
                  </button>
                </div>
              )}
              <div className="relative flex h-full min-h-0 min-w-0 flex-1">
                {isMobile && joinedSurface}
                <SideMenu {...primaryProps} />
                {/* Escape bubbles from the native controls inside; this layout
                    wrapper is not itself an interactive element or tab stop. */}
                {/* eslint-disable-next-line jsx-a11y/no-static-element-interactions -- delegates Escape from descendant controls */}
                <div
                  ref={secondaryRef}
                  data-joined-secondary
                  data-open={secondaryVisible}
                  inert={!secondaryVisible || undefined}
                  aria-hidden={!secondaryVisible || undefined}
                  className="h-full min-w-0 shrink-0 overflow-hidden transition-[width] duration-250 ease-in-out motion-reduce:transition-none"
                  style={{ width: secondaryVisible ? 256 : 0 }}
                  onKeyDown={(event) => {
                    if (!isMobile && event.key === "Escape" && !event.defaultPrevented) {
                      event.preventDefault();
                      requestSecondaryOpen(false);
                    }
                  }}
                >
                  <div className="flex h-full w-64">
                    {displayedSecondaryProps && <SideMenu {...secondaryProps} />}
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            <SideMenu {...primaryProps} />
            {secondarySideMenuProps && <SideMenu {...secondaryProps} />}
          </>
        )}

        {/* Main Content Area */}
        <div className={classNames(
          "relative flex min-w-0 flex-1 flex-col",
          isJoined && !isMobile ? "my-2 h-[calc(100%-1rem)]" : "h-full",
          isJoined && !isMobile && "overflow-hidden transition-[border-radius] duration-250 motion-reduce:transition-none",
          isJoined && !isMobile && !secondaryVisible && "rounded-l-2xl",
        )}>
          {/* Mobile menu toggle — same breakpoint as the menu's offcanvas mode */}
          {isMobile && (
            <div
              style={{ height: mobileToggleHeight }}
              className={classNames(
                "relative flex items-center gap-1 bg-white px-3 dark:bg-neutral-900",
                mobileTogglePosition === "bottom" && "order-last",
                mobileToggleAlign === "left" ? "justify-start" : "justify-end",
              )}
            >
              {/* Seam hairline as an overlay, not a border: a border eats a
                  pixel of the box the centring reads, and every button then
                  sits a hair under the bar's middle. As an overlay the bar's
                  full height is the centring box — and at common display
                  scales the glyphs land on whole device pixels. */}
              <span
                aria-hidden="true"
                data-toggle-seam
                className={classNames(
                  "pointer-events-none absolute inset-x-0 h-px bg-neutral-200 dark:bg-neutral-800",
                  mobileTogglePosition === "bottom" ? "top-0" : "bottom-0",
                )}
              />
              {toggleBarItems.length > 0 && (
                // Centred no matter which end the buttons sit at — the
                // bar's own flex keeps them at their edge, the icons hold
                // the middle.
                <div
                  data-toggle-bar
                  style={{ gap: mobileToggleGap }}
                  className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center"
                >
                  {toggleBarItems.map((item) => (
                    <ToggleBarIcon key={item.slug} item={item} />
                  ))}
                </div>
              )}
              <button
                onClick={() => setMobileOpen(true)}
                className="flex items-center justify-center p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-700 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
                aria-label="Open menu"
              >
                <CustomIcon icon="ViewRows" className="w-5 h-5" />
              </button>
              {rightSideMenuProps && (
                <button
                  onClick={() => setRightMobileOpen(true)}
                  className="flex items-center justify-center p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-700 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
                  aria-label="Open right menu"
                >
                  <CustomIcon icon="ViewRows" className="w-5 h-5 rotate-180" />
                </button>
              )}
            </div>
          )}

          {/* Header */}
          {header && (
            <div className={classNames("flex-shrink-0", headerClassName)}>
              {header}
            </div>
          )}

          {/* Scrollable Body */}
          <main ref={mainRef} tabIndex={-1} className={classNames("flex-1 overflow-y-auto", bodyClassName)}>
            {children}
          </main>
        </div>

        {/* Side Menu (right) */}
        {rightSideMenuProps && <SideMenu {...rightProps} />}
      </div>
    </SideMenuActionsProvider>
  );
};

export default SideMenuLayout;
