import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import classNames from "classnames";
import Panel, { type PanelProps } from "../Panel";
import { InspectorDock } from "../internal/InspectorDock";
import { InspectorResizeHandle, useInspectorResize } from "../internal/InspectorResize";
import { DEFAULT_SURFACE_PADDING, type SurfacePadding } from "../../theme";
import type { ButtonColor } from "../Button";
import type { ButtonVariant, ButtonWeight } from "../../theme/Theme";
import { useKitT } from "../../i18n";
import "./inspector.css";

/** The `inspectorWidth` default, matching the docked hosts. */
const INSPECTOR_WIDTH_DEFAULT = 280;
/** Root width in px below which the inspector stacks below the body, when
 * `stackBelow` is not given. The hosts measure their own breakpoint on the
 * root with a ResizeObserver; this component keeps one plain threshold. */
const STACK_BELOW_DEFAULT = 480;

/**
 * The public two-pane inspector: the consumer's content on the left inside a
 * Panel (body), a docked inspector on the right built on the kit's shared
 * `InspectorDock` — pinned eyebrow header with optional extra actions and the
 * center/close cluster, one edge-to-edge scroll body for `inspectorContent`,
 * and a pinned footer for `inspectorActions`. The split animates like the
 * built-in hosts (240 ms column + gap, aside 0fr→1fr reveal), stacks below a
 * width threshold, and the dock is pointer- and keyboard-resizable.
 *
 * The host owns selection: `open` is controlled, and the built-in close
 * button renders when `onClose` is given.
 */
export interface InspectorProps {
  /** Shows the docked inspector; the host owns this (e.g. row selected). */
  open: boolean;
  /** Renders the built-in close button when given. */
  onClose?: () => void;
  /** Root width in CSS pixels below which the inspector stacks below the body. @default 480 */
  stackBelow?: number;
  /** Fills a parent of defined height; body and inspector stretch together. @default false */
  fullHeight?: boolean;
  /** Stretches to the parent; `false` fits the content. @default true */
  fullWidth?: boolean;
  /** The consumer's content, rendered on the left inside a Panel. */
  children?: ReactNode;
  /** Accessible name for the body group. */
  bodyAriaLabel?: string;
  /** Panel surface variant of the body wrapper. @default "none" */
  bodyVariant?: PanelProps["variant"];
  bodyTone?: PanelProps["tone"];
  bodyCorner?: PanelProps["corner"];
  bodyGlassOpacity?: PanelProps["glassOpacity"];
  bodyVibrancy?: PanelProps["vibrancy"];
  bodySpecularMode?: PanelProps["specularMode"];
  bodyRaisedSurface?: PanelProps["raisedSurface"];
  /** Inset of the body Panel. @default "sm" */
  bodyPadding?: SurfacePadding;
  className?: string;
  style?: CSSProperties;
  /** Extras for the body Panel. */
  bodyClassName?: string;
  bodyStyle?: CSSProperties;
  /** Content of the inspector's scrollable body. */
  inspectorContent?: ReactNode;
  /** Eyebrow label pinned at the top-left of the inspector header. */
  inspectorTitle?: ReactNode;
  /** Host data anchors for the header element, e.g. `{"data-my-inspector-header": ""}`. */
  inspectorHeaderData?: Record<string, string>;
  /** Extra actions rendered before the center/close cluster. */
  inspectorHeaderExtra?: ReactNode;
  /** Renders the center button when given; it has no built-in behaviour — the host centres its own selection. */
  onInspectorCenter?: () => void;
  /** Accessible name (and tooltip) for the built-in center button. @default kit.inspector.center */
  inspectorCenterLabel?: string;
  /** Accessible name (and tooltip) for the built-in close button. @default kit.inspector.close */
  inspectorCloseLabel?: string;
  /** Variant for the built-in header buttons. @default "ghost" */
  inspectorButtonVariant?: ButtonVariant;
  /** Colour for the built-in header buttons. @default "neutral" */
  inspectorButtonTone?: ButtonColor;
  /** Font weight class hook for the built-in header buttons. */
  inspectorButtonWeight?: ButtonWeight;
  /** Pinned footer below the inspector scroll body; rendered only when given. */
  inspectorActions?: ReactNode;
  /**
   * Inset of the pinned header and footer, and the body's vertical padding —
   * the body content itself stays flush with the panel edges, left and right.
   * @default "sm"
   */
  inspectorPadding?: SurfacePadding;
  /** Accessible name for the inspector's scrollable body region. */
  inspectorBodyAriaLabel?: string;
  inspectorVariant?: PanelProps["variant"];
  inspectorTone?: PanelProps["tone"];
  inspectorCorner?: PanelProps["corner"];
  inspectorGlassOpacity?: PanelProps["glassOpacity"];
  inspectorVibrancy?: PanelProps["vibrancy"];
  inspectorSpecularMode?: PanelProps["specularMode"];
  inspectorRaisedSurface?: PanelProps["raisedSurface"];
  /** Inspector width in CSS pixels; defaults to the usual 280. */
  inspectorWidth?: number;
  /** Allow resizing the docked inspector using its edge handle. @default false */
  inspectorResizable?: boolean;
  /** Smallest allowed inspector width in CSS pixels. @default 180 */
  inspectorMinWidth?: number;
  /** Largest allowed inspector width in CSS pixels; the host can impose a smaller limit. @default 900 */
  inspectorMaxWidth?: number;
  /** Reports a width change made with the resize handle. */
  onInspectorWidthChange?: (width: number) => void;
  /** Disables both panes and hides the resize handle. */
  disabled?: boolean;
}

export function Inspector({
  open,
  onClose,
  stackBelow,
  fullHeight,
  fullWidth = true,
  children,
  bodyAriaLabel,
  bodyVariant,
  bodyTone,
  bodyCorner,
  bodyGlassOpacity,
  bodyVibrancy,
  bodySpecularMode,
  bodyRaisedSurface,
  bodyPadding,
  className,
  style,
  bodyClassName,
  bodyStyle,
  inspectorContent,
  inspectorTitle,
  inspectorHeaderData,
  inspectorHeaderExtra,
  onInspectorCenter,
  inspectorCenterLabel,
  inspectorCloseLabel,
  inspectorButtonVariant,
  inspectorButtonTone,
  inspectorButtonWeight,
  inspectorActions,
  inspectorPadding,
  inspectorBodyAriaLabel,
  inspectorVariant,
  inspectorTone,
  inspectorCorner,
  inspectorGlassOpacity,
  inspectorVibrancy,
  inspectorSpecularMode,
  inspectorRaisedSurface,
  inspectorWidth,
  inspectorResizable,
  inspectorMinWidth,
  inspectorMaxWidth,
  onInspectorWidthChange,
  disabled,
}: InspectorProps) {
  const t = useKitT();
  const rootRef = useRef<HTMLDivElement>(null);
  const [stacked, setStacked] = useState(false);
  const resize = useInspectorResize({ inspectorWidth, inspectorMinWidth, inspectorMaxWidth, onInspectorWidthChange }, INSPECTOR_WIDTH_DEFAULT, rootRef);
  useEffect(() => {
    const element = rootRef.current;
    if (!element) return;
    // Same technique as the hosts: width is the only input, observed on the root.
    const threshold = Number.isFinite(stackBelow ?? Number.NaN) ? Math.max(0, stackBelow!) : STACK_BELOW_DEFAULT;
    const measure = () => setStacked(element.getBoundingClientRect().width < threshold);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [stackBelow]);
  const handleTone = inspectorTone ?? bodyTone ?? "none";
  return (
    <div
      ref={rootRef}
      className={classNames(
        "cj-inspector",
        open && "cj-inspector--open",
        stacked && "cj-inspector--stacked",
        fullHeight && "cj-inspector--full-height",
        resize.dragging && "cj-inspector-resizing",
        fullWidth ? "cj-inspector--full-width" : "cj-inspector--intrinsic-width",
        className,
      )}
      style={{ ...style, "--cj-inspector-width": `${resize.width}px` } as CSSProperties}
    >
      <div className="cj-inspector__main">
        <Panel
          variant={bodyVariant ?? "none"}
          tone={bodyTone}
          corner={bodyCorner}
          glassOpacity={bodyGlassOpacity}
          vibrancy={bodyVibrancy}
          specularMode={bodySpecularMode}
          raisedSurface={bodyRaisedSurface}
          padding={bodyPadding ?? DEFAULT_SURFACE_PADDING}
          clickable={false}
          scrollable={false}
          flexBody={fullHeight || undefined}
          disabled={disabled}
          className={classNames("cj-inspector__body-panel", bodyClassName)}
          style={bodyStyle}
        >
          <div className="cj-inspector__body" role="group" aria-label={bodyAriaLabel}>
            {children}
          </div>
        </Panel>
      </div>
      <aside
        className="cj-inspector__aside"
        aria-hidden={!open || undefined}
        inert={!open || undefined}
      >
        {inspectorResizable && open && !stacked && !disabled && (
          <InspectorResizeHandle resize={resize} tone={handleTone} />
        )}
        <div className="cj-inspector__aside-inner">
          <InspectorDock
            className="cj-inspector__dock"
            style={{ minHeight: stacked ? 240 : undefined }}
            variant={inspectorVariant}
            tone={inspectorTone}
            corner={inspectorCorner}
            glassOpacity={inspectorGlassOpacity}
            vibrancy={inspectorVibrancy}
            specularMode={inspectorSpecularMode}
            raisedSurface={inspectorRaisedSurface}
            disabled={disabled}
            title={inspectorTitle}
            headerData={inspectorHeaderData}
            headerExtra={inspectorHeaderExtra}
            onCenter={onInspectorCenter}
            onClose={onClose}
            centerLabel={inspectorCenterLabel ?? t("kit.inspector.center")}
            closeLabel={inspectorCloseLabel ?? t("kit.inspector.close")}
            buttonVariant={inspectorButtonVariant}
            buttonTone={inspectorButtonTone}
            buttonWeight={inspectorButtonWeight}
            actions={inspectorActions}
            padding={inspectorPadding ?? DEFAULT_SURFACE_PADDING}
            bodyAriaLabel={inspectorBodyAriaLabel}
          >
            {inspectorContent}
          </InspectorDock>
        </div>
      </aside>
    </div>
  );
}

export default Inspector;
