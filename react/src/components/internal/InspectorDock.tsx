import type { CSSProperties, ReactNode } from "react";
import classNames from "classnames";
import Panel, { type PanelProps } from "../Panel";
import IconButton from "../IconButton";
import { ScrollArea } from "../ScrollArea";
import { DEFAULT_SURFACE_PADDING, getSurfacePaddingPx, type SurfacePadding } from "../../theme";
import type { ButtonColor } from "../Button";
import type { ButtonVariant, ButtonWeight } from "../../theme/Theme";
import "./inspector-dock.css";

/** The pinned-footer inset at the `sm:` step of the surface padding scale —
 * the pixel twin of the `sm:` bump Tailwind applies to the padded classes. */
const INSET_BUMP_PX: Record<SurfacePadding, number> = {
  none: 0,
  xs: 10,
  sm: 20,
  md: 32,
  lg: 40,
  xl: 48,
};

/**
 * The inspector shell shared by every docked inspector in the kit —
 * NetworkGraph, DiagramFlow, AgentMap and KnowledgeExplorer's memory detail.
 * One `Panel` with a pinned header (eyebrow title, optional extra actions,
 * the center/close cluster), a single edge-to-edge `ScrollArea` body whose
 * content is flush with the panel edges, and a pinned footer that never
 * scrolls away. Hosts own only the content; the chrome lives here once.
 */
export interface InspectorDockProps {
  /** Eyebrow label pinned at the top-left of the header. */
  title?: ReactNode;
  /** Host data anchors for the header element, e.g. `{"data-network-inspector-header": ""}`. */
  headerData?: Record<string, string>;
  /** Extra actions rendered before the center/close cluster. */
  headerExtra?: ReactNode;
  /** Renders the center button when given; the built-in one centres the selection. */
  onCenter?: () => void;
  /** Renders the close button when given; the built-in one clears the selection. */
  onClose?: () => void;
  /** Accessible name (and tooltip) for the built-in center button. */
  centerLabel?: string;
  /** Accessible name (and tooltip) for the built-in close button. */
  closeLabel?: string;
  /** Variant for the built-in header buttons. @default "ghost" */
  buttonVariant?: ButtonVariant;
  /** Colour for the built-in header buttons. @default "neutral" */
  buttonTone?: ButtonColor;
  /** Font weight class hook for the built-in header buttons. */
  buttonWeight?: ButtonWeight;
  /** Pinned footer below the scroll area, kept free of `padding`-inset content; rendered only when given. */
  actions?: ReactNode;
  /**
   * Inset of the pinned header and footer, and the body's vertical padding —
   * the body content itself stays flush with the panel edges, left and right.
   * @default "sm"
   */
  padding?: SurfacePadding;
  /** Accessible name for the scrollable body region. */
  bodyAriaLabel?: string;
  variant?: PanelProps["variant"];
  tone?: PanelProps["tone"];
  corner?: PanelProps["corner"];
  glassOpacity?: PanelProps["glassOpacity"];
  vibrancy?: PanelProps["vibrancy"];
  specularMode?: PanelProps["specularMode"];
  raisedSurface?: PanelProps["raisedSurface"];
  disabled?: boolean;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export function InspectorDock({
  title,
  headerData,
  headerExtra,
  onCenter,
  onClose,
  centerLabel,
  closeLabel,
  buttonVariant = "ghost",
  buttonTone = "neutral",
  buttonWeight,
  actions,
  padding = DEFAULT_SURFACE_PADDING,
  bodyAriaLabel,
  variant,
  tone,
  corner,
  glassOpacity,
  vibrancy,
  specularMode,
  raisedSurface,
  disabled,
  className,
  style,
  children,
}: InspectorDockProps) {
  const inset = getSurfacePaddingPx(padding);
  const insetSm = INSET_BUMP_PX[padding] ?? inset;
  const buttonClassName = buttonWeight ? `font-${buttonWeight}` : undefined;
  const hasHeader = title !== undefined || !!headerExtra || !!onCenter || !!onClose;
  return (
    <Panel
      variant={variant}
      tone={tone}
      corner={corner}
      glassOpacity={glassOpacity}
      vibrancy={vibrancy}
      specularMode={specularMode}
      raisedSurface={raisedSurface}
      disabled={disabled}
      padding="none"
      scrollable={false}
      flexBody
      clickable={false}
      className={classNames("cj-inspector-dock", className)}
      style={{
        ...style,
        "--cj-inspector-dock-inset": `${inset}px`,
        "--cj-inspector-dock-inset-sm": `${insetSm}px`,
      } as CSSProperties}
    >
      {hasHeader && (
        <div className="cj-inspector-dock__header" {...headerData}>
          <div className="cj-inspector-dock__eyebrow min-w-0">{title}</div>
          <div className="cj-inspector-dock__header-actions">
            {headerExtra}
            {onCenter && (
              <IconButton
                icon="Target"
                size="sm"
                variant={buttonVariant}
                color={buttonTone}
                className={buttonClassName}
                aria-label={centerLabel}
                tooltip={centerLabel}
                onClick={onCenter}
              />
            )}
            {onClose && (
              <IconButton
                icon="Close"
                size="sm"
                variant={buttonVariant}
                color={buttonTone}
                className={buttonClassName}
                aria-label={closeLabel}
                tooltip={closeLabel}
                onClick={onClose}
              />
            )}
          </div>
        </div>
      )}
      <ScrollArea
        variant="auto"
        horizontal={false}
        gutter={false}
        viewportClassName="[overscroll-behavior:contain]"
        className="cj-inspector-dock__body"
        aria-label={bodyAriaLabel}
      >
        <div className="cj-inspector-dock__content">{children}</div>
      </ScrollArea>
      {actions !== undefined && actions !== null && actions !== false && (
        <div data-inspector-footer className="cj-inspector-dock__footer">
          {actions}
        </div>
      )}
    </Panel>
  );
}

export default InspectorDock;
