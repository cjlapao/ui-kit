import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { TabsBase as Tabs, type TabItem, type TabsProps } from "../Tabs";
import MenuButton, { type MenuButtonProps } from "../MenuButton";
import Badge from "../Badge";

/** Appearance and placement of the overflow popup. */
export type TabsOverflowMenuProps = Pick<MenuButtonProps,
  "menuVariant" | "menuTone" | "menuPadding" | "menuCorner" | "menuGlassOpacity" |
  "menuTransparency" | "menuVibrancy" | "menuSpecularMode" | "menuAlign" |
  "menuPlacement" | "menuWidth" | "menuMaxWidth" | "menuMaxHeight" |
  "itemTone" | "itemPadding" | "itemCorner" | "washSelected" | "menuClassName" | "menuStyle"
>;

/** A tab's text is also used for the overflow trigger and menu typeahead. */
export interface ResponsiveTabItem extends Omit<TabItem, "label" | "panel" | "actions"> {
  label: string;
  /** Optional rich label to render in the visible tab. */
  visualLabel?: ReactNode;
  /** An optional action for an item that is hidden in the overflow menu. */
  overflowAction?: { label: string; onClick: () => void };
  /** An attention state that does not have a numeric badge. */
  attention?: boolean;
}

export interface ResponsiveTabsProps {
  items: ResponsiveTabItem[];
  value: string;
  onChange: (id: string) => void;
  /** The active view. Selection stays with the caller when the bar resizes. */
  children: ReactNode;
  moreLabel?: string;
  /** Override the trigger's accessible name for localization. */
  getOverflowLabel?: (more: string, selected?: string) => string;
  /** Appearance and placement of the overflow menu. */
  overflowMenuProps?: TabsOverflowMenuProps;
  tabsProps?: Pick<TabsProps, "variant" | "size" | "color" | "hideUnderlineContainer" | "allowReselect" | "vibrancy" | "glassOpacity" | "specularMode" | "radius">;
  className?: string;
}

/** A measured, priority-ordered tab strip for narrow inspector panels. */
export function ResponsiveTabs({ items, value, onChange, children, moreLabel = "More", getOverflowLabel, overflowMenuProps, tabsProps, className }: ResponsiveTabsProps) {
  const id = useId().replace(/:/g, "");
  const panelId = `${id}-panel`;
  const tabPrefix = `${id}-tab`;
  const overflowId = `${id}-overflow`;
  const root = useRef<HTMLDivElement>(null);
  const measure = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLDivElement>(null);
  const focusOverflow = useRef(false);
  const [layout, setLayout] = useState<{ count: number; tabWidth: number; menuWidth: number; available: number } | null>(null);
  const count = layout?.count ?? 0;
  const hidden = items.slice(count);
  const selectedHidden = hidden.find(item => item.id === value);
  const attention = hidden.some(item => item.attention || (item.badge !== undefined && item.badge !== 0 && item.badge !== ""));
  const menuLabel = selectedHidden?.label ?? moreLabel;

  useLayoutEffect(() => {
    const container = root.current;
    const source = measure.current;
    if (!container || !source) return;
    let frame = 0;
    let active = true;
    const calculate = () => {
      const list = source.querySelector<HTMLElement>('[role="tablist"]');
      const menuSamples = Array.from(source.querySelectorAll<HTMLElement>('[data-overflow-measure]'));
      if (!list || !menuSamples.length) return;
      const tabs = Array.from(list.children) as HTMLElement[];
      const scale = container.clientWidth ? container.getBoundingClientRect().width / container.clientWidth : 1;
      const widths = tabs.map(tab => tab.getBoundingClientRect().width / scale);
      const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
      const menuWidth = Math.max(...menuSamples.map(node => node.getBoundingClientRect().width / scale));
      const available = container.getBoundingClientRect().width / scale;
      if (!available || !menuWidth || widths.length !== items.length) return;
      const total = widths.reduce((sum, width) => sum + width, 0) + gap * Math.max(0, widths.length - 1);
      let next = widths.length;
      let tabWidth = total;
      if (total > available) {
        next = 0;
        tabWidth = 0;
        for (const width of widths) {
          const candidate = tabWidth + (next ? gap : 0) + width;
          if (candidate + menuWidth > available) break;
          tabWidth = candidate;
          next++;
        }
      }
      const focused = document.activeElement as HTMLElement | null;
      if (focused && container.contains(focused)) {
        const focusedTab = focused.closest('[role="tab"]');
        const previousTabs = Array.from(container.querySelectorAll('[role="tab"]'));
        const index = focusedTab ? previousTabs.indexOf(focusedTab) : -1;
        if (index >= next && next < items.length) focusOverflow.current = true;
      }
      const menuAvailable = Math.min(available, menuWidth);
      setLayout(old => old?.count === next && old.tabWidth === tabWidth && old.menuWidth === menuWidth && old.available === menuAvailable ? old : { count: next, tabWidth, menuWidth, available: menuAvailable });
    };
    const schedule = () => { if (!active) return; cancelAnimationFrame(frame); frame = requestAnimationFrame(calculate); };
    calculate();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    observer?.observe(container);
    observer?.observe(source);
    source.querySelectorAll<HTMLElement>('[role="tab"], [data-overflow-measure]').forEach(node => observer?.observe(node));
    window.addEventListener("resize", schedule);
    document.fonts?.addEventListener("loadingdone", schedule);
    document.fonts?.ready.then(schedule);
    return () => { active = false; cancelAnimationFrame(frame); observer?.disconnect(); window.removeEventListener("resize", schedule); document.fonts?.removeEventListener("loadingdone", schedule); };
  }, [items, moreLabel, tabsProps, value]);

  useLayoutEffect(() => {
    if (focusOverflow.current) {
      focusOverflow.current = false;
      trigger.current?.querySelector<HTMLButtonElement>('button')?.focus();
    }
  }, [layout]);

  const menuItems = hidden.flatMap((item, index) => [
    { id: item.id, label: item.label, disabled: item.disabled, badge: item.badge ? <Badge count={item.badge} tone={item.badgeColor} /> : item.attention ? <Badge dot /> : undefined },
    ...(item.overflowAction ? [{ id: `${id}-action-${index}`, label: item.overflowAction.label, command: item.overflowAction.onClick }] : []),
  ]);
  const dot = <span aria-hidden="true" style={{ visibility: attention ? "visible" : "hidden" }}><Badge dot /></span>;
  const asTab = (item: ResponsiveTabItem): TabItem => ({
    ...item,
    controlsId: panelId,
    label: item.attention ? <span className="inline-flex items-center gap-1">{item.visualLabel ?? item.label}<Badge dot /></span> : item.visualLabel ?? item.label,
  });
  const control = (label: string, sample = false) => <MenuButton
    {...(sample ? undefined : overflowMenuProps)}
    id={sample ? undefined : overflowId}
    title={label}
    size={tabsProps?.size ?? "sm"}
    color={tabsProps?.color}
    variant="ghost"
    active={!sample && !!selectedHidden}
    pill={sample ? <span aria-hidden="true"><Badge dot /></span> : dot}
    items={sample ? [] : menuItems}
    selectedKey={value}
    onSelect={item => { if (hidden.some(tab => tab.id === item.id)) onChange(item.id); }}
    aria-label={sample ? undefined : getOverflowLabel?.(moreLabel, selectedHidden?.label) ?? (selectedHidden ? `${moreLabel}, ${selectedHidden.label} selected` : moreLabel)}
    aria-controls={sample ? undefined : panelId}
    width={sample ? undefined : layout?.menuWidth}
    className="shrink-0 whitespace-nowrap"
  />;
  const visible = items.slice(0, count).map(asTab);
  // When even the longest menu label is wider than the panel, scale the
  // complete control instead of truncating the selected view's name.
  const menuScale = layout ? Math.min(1, layout.available / layout.menuWidth) : 1;
  // The underline tab's extra bottom padding and border raise its text by 3px.
  const menuOffset = (tabsProps?.variant ?? "underline") === "underline" ? "-0.1875rem" : undefined;
  return <div className={className}>
    <div ref={root} className="relative flex min-w-0 items-center">
      {count > 0 && <div style={{ width: layout?.tabWidth, flex: "none" }}><Tabs {...tabsProps} items={visible} value={value} onChange={onChange} tabIdPrefix={tabPrefix} fullWidth={false} /></div>}
      {hidden.length > 0 && <div style={{ flex: "none", marginInlineStart: "auto", width: layout ? layout.menuWidth * menuScale : undefined }}><div ref={trigger} style={{ width: layout?.menuWidth, position: "relative", top: menuOffset, transform: `scale(${menuScale})`, transformOrigin: "left center" }}>{control(menuLabel)}</div></div>}
      <div ref={measure} aria-hidden="true" inert className="pointer-events-none invisible absolute left-0 top-0" style={{ width: "max-content", height: 0, overflow: "hidden" }}>
        <Tabs {...tabsProps} items={items.map(asTab)} value={value} tabIdPrefix={`${tabPrefix}-measure`} fullWidth={false} />
        <div className="flex">{[moreLabel, ...items.map(item => item.label)].map((label, index) => <div data-overflow-measure key={index}>{control(label, true)}</div>)}</div>
      </div>
    </div>
    <div role="tabpanel" id={panelId} aria-labelledby={selectedHidden ? overflowId : `${tabPrefix}-${value}`}>{children}</div>
  </div>;
}
