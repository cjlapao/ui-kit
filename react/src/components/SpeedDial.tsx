import React, { useEffect, useId, useRef, useState } from "react";
import classNames from "classnames";
import IconButton from "./IconButton";
import {
  type ButtonColor,
  type ButtonSize,
  type ButtonVariant,
} from "./Button";
import { type IconName } from "../icons/registry";
import {
  type GlassOpacity,
  type GlassVibrancy,
  type SpecularMode,
} from "../theme/glass";
import {
  COMPONENT_FORMATS,
  type ComponentFormat,
} from "../theme/Theme";

/**
 * The ladder is the theme's (`common/theme/ComponentFormat.ts`); these are the
 * names this component's docs and playground use, the way `StatCard` does.
 */
export const SPEED_DIAL_FORMATS = COMPONENT_FORMATS;
export type SpeedDialFormat = ComponentFormat;

export type SpeedDialType = "linear" | "semi-circle" | "quarter-circle" | "circle";
export type SpeedDialDirection =
  | "up"
  | "down"
  | "left"
  | "right"
  | "up-left"
  | "up-right"
  | "down-left"
  | "down-right";

export interface SpeedDialItem {
  icon: IconName | React.ReactElement;
  label?: string;
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  /** Overrides the dial-level `itemVariant` for this button. */
  variant?: ButtonVariant;
  /** Overrides the dial-level `itemColor` for this button. */
  color?: ButtonColor;
  /** Overrides the dial-level `itemSize` for this button. */
  size?: ButtonSize;
}

export interface SpeedDialProps
  extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  items: SpeedDialItem[];
  visible?: boolean;
  defaultVisible?: boolean;
  onVisibleChange?: (visible: boolean) => void;
  type?: SpeedDialType;
  direction?: SpeedDialDirection;
  radius?: number;
  transitionDelay?: number;
  mask?: boolean;
  disabled?: boolean;
  hideOnClickOutside?: boolean;
  showLabels?: boolean;
  mainIcon?: IconName | React.ReactElement;
  expandedIcon?: IconName | React.ReactElement;
  rotateAnimation?: boolean;
  variant?: ButtonVariant;
  color?: ButtonColor;
  size?: ButtonSize;
  itemVariant?: ButtonVariant;
  itemColor?: ButtonColor;
  itemSize?: ButtonSize;
  /**
   * Which rung of the theme's ladder the dial draws.
   *
   * `desktop` — the default — is today's composition verbatim: every button at
   * the size it was given, and a `circle` fan's labels hidden until the pointer
   * hovers the item. `tablet` renders no button below the `md` row (40px);
   * `mobile` renders none below `lg` (48px), the thumb floor — a `xs` item is a
   * 28px target, which is a toolbar's density and not a hand's.
   *
   * On both handheld rungs a `circle` fan's labels ride the open state instead
   * of the hover, because a thumb has no hover to borrow; the same happens on a
   * desktop rung on a device that reports `(hover: none)`, so a phone is never
   * left with nameless buttons just because nobody passed `format`. Nothing is
   * dropped at any rung — `mask`, `radius`, `direction`, `rotateAnimation` and
   * every per-item override still resolve; the rung raises sizes and reveals
   * labels, and the fan geometry (`radius` fallback, spacing) is computed from
   * the sizes it actually drew.
   * @default "desktop"
   */
  format?: SpeedDialFormat;
  /** Backdrop vibrancy of a glass main button. */
  vibrancy?: GlassVibrancy;
  /** Glass fill transparency of a glass main button. */
  glassOpacity?: GlassOpacity;
  /** Specular highlight of a glass main button. */
  specularMode?: SpecularMode;
}

const GAP = 8;
const SIZE_PX: Record<ButtonSize, number> = {
  xs: 28,
  sm: 32,
  md: 40,
  lg: 48,
  xl: 56,
};

/** Smallest → largest. The rung talks in rows of `SIZE_PX`, and this is the order. */
const SIZE_ORDER: ButtonSize[] = ["xs", "sm", "md", "lg", "xl"];

/**
 * The size a rung draws for a button: never below the caller's own choice,
 * never below the rung's floor.
 *
 * The rung climbs the table the component already has rather than inventing a
 * fourth size — `lg` is 48px, which clears a thumb, and `xs` is 28px, which is
 * a desktop toolbar's target. Both `size` and `itemSize` default to `lg`
 * already, so on the common path the rung has nothing to raise; it exists for
 * the host that pinned a stubby one and still ends up on a phone.
 */
function raiseItemSize(rung: SpeedDialFormat, size: ButtonSize): ButtonSize {
  const floor: ButtonSize | undefined =
    rung === "mobile" ? "lg" : rung === "tablet" ? "md" : undefined;
  if (!floor) return size;
  return SIZE_ORDER.indexOf(size) < SIZE_ORDER.indexOf(floor) ? floor : size;
}

/**
 * Can anything on this device hover?
 *
 * A `circle` fan hides each item's label behind `group-hover`, which is a
 * affordance a thumb cannot perform — so on a device that answers `(hover:
 * none)` the label has to ride the open state instead. `ExpandableButton` asks
 * the same question for the same reason.
 *
 * It starts `true` and is corrected in an effect: the first paint keeps the
 * desktop class list (which is what the byte-identical tests pin, and what
 * server markup renders), and a `change` listener covers the mouse that gets
 * unplugged. A missing `matchMedia` — jsdom, an old WebView — leaves it `true`,
 * which is why the rung, not the media query, is the dependable half.
 */
function useCanHover(): boolean {
  const [canHover, setCanHover] = useState(true);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const query = window.matchMedia("(hover: none)");
    const report = () => setCanHover(!query.matches);
    report();
    query.addEventListener?.("change", report);
    return () => query.removeEventListener?.("change", report);
  }, []);
  return canHover;
}

const VALID_DIRECTIONS: Record<SpeedDialType, SpeedDialDirection[]> = {
  linear: ["up", "down", "left", "right"],
  "semi-circle": ["up", "down", "left", "right"],
  "quarter-circle": ["up-left", "up-right", "down-left", "down-right"],
  circle: [
    "up",
    "down",
    "left",
    "right",
    "up-left",
    "up-right",
    "down-left",
    "down-right",
  ],
};

const FALLBACK_DIRECTIONS: Record<SpeedDialType, SpeedDialDirection> = {
  linear: "up",
  "semi-circle": "up",
  "quarter-circle": "up-right",
  circle: "up",
};

const toRad = (deg: number): number => (deg * Math.PI) / 180;
const fmt = (value: number): string => `${Math.round(value * 100) / 100}px`;

const arcFor = (
  type: SpeedDialType,
  direction: SpeedDialDirection,
): [number, number] => {
  if (type === "semi-circle") {
    if (direction === "down") return [180, 360];
    if (direction === "left") return [90, 270];
    if (direction === "right") return [270, 90];
    return [180, 0];
  }
  if (type === "quarter-circle") {
    if (direction === "up-left") return [90, 180];
    if (direction === "down-left") return [180, 270];
    if (direction === "down-right") return [0, -90];
    return [90, 0];
  }
  return [90, -270];
};

const autoRadius = (
  type: SpeedDialType,
  total: number,
  unit: number,
): number => {
  if (total <= 1) return unit;
  if (type === "circle") return (unit * 1.15) / (2 * Math.sin(Math.PI / total));
  const step = type === "semi-circle" ? Math.PI / (2 * (total - 1)) : Math.PI / (4 * (total - 1));
  return (unit * 1.15) / (2 * Math.sin(step));
};

const itemOffset = (
  index: number,
  total: number,
  type: SpeedDialType,
  direction: SpeedDialDirection,
  unit: number,
  radius?: number,
): { x: number; y: number } => {
  if (type === "linear") {
    const d = (index + 1) * unit;
    if (direction === "up") return { x: 0, y: -d };
    if (direction === "down") return { x: 0, y: d };
    if (direction === "left") return { x: -d, y: 0 };
    return { x: d, y: 0 };
  }

  const R = radius && radius > 0 ? radius : autoRadius(type, total, unit);
  let angle: number;
  if (type === "circle") {
    angle = 90 - (360 / total) * index;
  } else {
    const [start, end] = arcFor(type, direction);
    angle = total > 1 ? start + ((end - start) * index) / (total - 1) : (start + end) / 2;
  }
  return {
    x: R * Math.cos(toRad(angle)),
    y: -R * Math.sin(toRad(angle)),
  };
};

const SpeedDial: React.FC<SpeedDialProps> = ({
  items,
  visible,
  defaultVisible = false,
  onVisibleChange,
  type = "linear",
  direction = "up",
  radius = 0,
  transitionDelay = 30,
  mask = false,
  disabled = false,
  hideOnClickOutside = true,
  showLabels = true,
  mainIcon = "Add",
  expandedIcon,
  rotateAnimation = true,
  variant = "solid",
  color = "blue",
  size = "lg",
  itemVariant,
  itemColor,
  itemSize,
  format = "desktop",
  vibrancy,
  glassOpacity,
  specularMode,
  className,
  ...rest
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const mainButtonRef = useRef<HTMLButtonElement | null>(null);
  const menuId = useId();
  const { "aria-label": ariaLabel, ...divRest } = rest;

  const isControlled = visible !== undefined;
  const [internalVisible, setInternalVisible] = useState(defaultVisible);
  const expanded = isControlled ? visible : internalVisible;

  const setExpanded = (next: boolean) => {
    if (!isControlled) setInternalVisible(next);
    onVisibleChange?.(next);
  };

  const toggle = () => {
    if (disabled) return;
    setExpanded(!expanded);
  };

  const effectiveDirection = VALID_DIRECTIONS[type].includes(direction)
    ? direction
    : FALLBACK_DIRECTIONS[type];

  const canHover = useCanHover();
  // The rung raises the rows first, so the spacing below is driven by the
  // buttons the dial actually draws and not by the ones it no longer does — a
  // fan laid out for 28px buttons and then rendered at 48px collides.
  const mainSize = raiseItemSize(format, size);
  const resolvedItemSize = raiseItemSize(format, itemSize ?? size);
  // Spacing is driven by the largest button in play (main or any item) so a
  // single oversized item never collides with its neighbours.
  const unit =
    Math.max(
      SIZE_PX[mainSize] ?? SIZE_PX.lg,
      ...items.map(
        (item) =>
          SIZE_PX[raiseItemSize(format, item.size ?? size)] ?? SIZE_PX.lg,
      ),
    ) + GAP;
  // A `circle` fan's labels hang off a hover. With no hover to perform — on a
  // handheld rung, or on any device that reports it cannot hover — they show
  // while the fan is open instead. Every other type already reveals on
  // `expanded`, which is why this only branches for `circle`.
  const hoverOnlyLabels = type === "circle" && canHover && format === "desktop";
  const resolvedItemVariant = itemVariant ?? (variant === "glass" ? "glass" : "soft");
  const resolvedItemColor = itemColor ?? color;
  const labelOnTop = effectiveDirection === "left" || effectiveDirection === "right";

  useEffect(() => {
    if (!expanded || !hideOnClickOutside) return undefined;
    const onPointerDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setExpanded(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [expanded, hideOnClickOutside]);

  useEffect(() => {
    if (!expanded) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setExpanded(false);
        mainButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [expanded]);

  const mainIconClass =
    rotateAnimation && !expandedIcon
      ? classNames(
          "transition-transform duration-200",
          expanded && "rotate-45",
        )
      : undefined;

  // The root is the positioning context for the items, but a consumer that
  // places the dial (`absolute bottom-6 right-6`) must win over it.
  const positioned =
    className != null &&
    /(^|\s)(absolute|relative|fixed|sticky)(\s|$)/.test(className);

  return (
    <div
      ref={rootRef}
      className={classNames("z-50", !positioned && "relative", className)}
      {...divRest}
    >
      {mask && expanded && (
        <div
          className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[2px]"
          onClick={() => setExpanded(false)}
          aria-hidden="true"
        />
      )}

      <IconButton
        ref={mainButtonRef}
        icon={expanded && expandedIcon ? expandedIcon : mainIcon}
        size={mainSize}
        variant={variant}
        color={color}
        rounded="full"
        disabled={disabled}
        srLabel={ariaLabel ?? "Actions"}
        aria-haspopup="menu"
        aria-expanded={expanded}
        aria-controls={menuId}
        onClick={toggle}
        iconClassName={mainIconClass}
        vibrancy={vibrancy}
        glassOpacity={glassOpacity}
        specularMode={specularMode}
        className="relative z-20"
      />

      <div role="menu" id={menuId} className="absolute inset-0 pointer-events-none">
        {items.map((item, index) => {
          const { x, y } = itemOffset(
            index,
            items.length,
            type,
            effectiveDirection,
            unit,
            radius,
          );
          const delay = `${index * transitionDelay}ms`;
          const labelVisible = showLabels && !!item.label && (type === "circle" ? !hoverOnlyLabels && expanded : expanded);

          return (
            <div
              key={index}
              className="group absolute top-1/2 left-1/2"
              style={{
                transform: `translate(-50%, -50%) translate(${fmt(x)}, ${fmt(y)}) scale(${expanded ? 1 : 0})`,
                opacity: expanded ? 1 : 0,
                transition:
                  "transform 200ms cubic-bezier(0.34, 1.3, 0.5, 1), opacity 150ms ease",
                transitionDelay: expanded ? delay : "0ms",
                pointerEvents: expanded ? "auto" : "none",
              }}
            >
              <IconButton
                icon={item.icon}
                size={raiseItemSize(format, item.size ?? resolvedItemSize)}
                variant={item.variant ?? resolvedItemVariant}
                color={item.color ?? resolvedItemColor}
                rounded="full"
                disabled={item.disabled}
                srLabel={item.label ?? `Action ${index + 1}`}
                role="menuitem"
                onClick={(event) => {
                  item.onClick?.(event);
                  setExpanded(false);
                }}
                className="pointer-events-auto"
              />
              {showLabels && item.label && (
                <span
                  className={classNames(
                    "pointer-events-none absolute whitespace-nowrap rounded-md bg-white/95 px-2 py-1 text-xs font-medium text-neutral-700 shadow-sm ring-1 ring-black/5 transition-opacity duration-150 dark:bg-neutral-800/95 dark:text-neutral-200 dark:ring-white/10",
                    labelOnTop
                      ? "bottom-full left-1/2 -translate-x-1/2 mb-2"
                      : "right-full top-1/2 -translate-y-1/2 mr-2",
                    hoverOnlyLabels
                      ? "opacity-0 group-hover:opacity-100"
                      : labelVisible
                        ? "opacity-100"
                        : "opacity-0",
                  )}
                  style={{ transitionDelay: expanded ? delay : "0ms" }}
                >
                  {item.label}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SpeedDial;
