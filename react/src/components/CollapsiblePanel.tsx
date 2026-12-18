import { collapsibleToggleVariant } from "../../../common/components/collapsibleToggle";
import React, { useEffect, useId, useRef, useState } from "react";
import classNames from "classnames";
import Toggle, { type ToggleSize, type ToggleVariant } from "./Toggle";
import type { TrueColor } from "../theme/Theme";
import Panel, { resolvePanelTone, type PanelProps } from "./Panel";
import { useIconRenderer } from "../contexts/IconContext";
import { useSurfaceText } from "../contexts/SurfaceContext";
import {
  DEFAULT_SURFACE_CORNER,
  DEFAULT_SURFACE_PADDING,
  getSurfacePaddingClass,
  getSurfaceTriggerTokens,
} from "../theme/Theme";
import { THIN_SCROLLBAR } from "../theme/Theme";

export interface CollapsiblePanelProps
  extends Omit<
    PanelProps,
    "title" | "subtitle" | "actions" | "children" | "onToggle"
  > {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /**
   * Rendered at the right of the header, before the chevron. Clicks and key
   * presses inside it do not toggle the panel.
   */
  actions?: React.ReactNode;

  /** Show an enable switch in the header. @default false */
  enableToggle?: boolean;
  /** Expand on an off-to-on transition. Controlled expansion requests onToggle(true). @default false */
  expandOnEnable?: boolean;
  /** Controlled enable state; independent of expanded. */
  enabled?: boolean;
  /** Initial enable state when uncontrolled. @default false */
  defaultEnabled?: boolean;
  onEnabledChange?: (enabled: boolean) => void;
  toggleSize?: ToggleSize;
  toggleTone?: TrueColor;
  toggleVariant?: ToggleVariant;
  /** Accessible name for the switch; defaults to the panel title. */
  toggleLabel?: string;
  defaultExpanded?: boolean;
  expanded?: boolean;
  onToggle?: (expanded: boolean) => void;
  minExpandedHeight?: number | string;

  children: React.ReactNode;
  contentClassName?: string;
  /** Height at which the content starts scrolling instead of growing. @default 320 */
  contentMaxHeight?: number;
  /** When true, the expanded content grows to fill available space instead of scrolling. */
  fillHeight?: boolean;
  /** Accessible name for the header when `title` is not a plain string. */
  headerLabel?: string;
}

const SCROLLBAR = `overflow-y-auto ${THIN_SCROLLBAR}`;

interface CollapsibleBodyProps
  extends Pick<
    CollapsiblePanelProps,
    | "title"
    | "subtitle"
    | "actions"
    | "children"
    | "contentClassName"
    | "contentMaxHeight"
    | "minExpandedHeight"
    | "fillHeight"
    | "disabled"
    | "headerLabel"
    | "enableToggle"
    | "toggleSize"
    | "toggleTone"
    | "toggleVariant"
    | "toggleLabel"
  > {
  tone: NonNullable<PanelProps["tone"]>;
  padding: NonNullable<PanelProps["padding"]>;
  isExpanded: boolean;
  onToggle: () => void;
  contentId: string;
  headerId: string;
  enabled: boolean;
  onEnabledChange: (enabled: boolean) => void;
}

/**
 * Split out so it can read the surface context `Panel` publishes — a component
 * cannot consume a provider it renders itself.
 */
const CollapsibleBody: React.FC<CollapsibleBodyProps> = ({
  title,
  subtitle,
  actions,
  children,
  contentClassName,
  contentMaxHeight = 320,
  minExpandedHeight,
  fillHeight = false,
  disabled,
  headerLabel,
  enableToggle,
  enabled,
  onEnabledChange,
  toggleSize,
  toggleTone,
  toggleVariant,
  toggleLabel,
  tone,
  padding,
  isExpanded,
  onToggle,
  contentId,
  headerId,
}) => {
  const renderIcon = useIconRenderer();
  const surface = useSurfaceText();
  const trigger = getSurfaceTriggerTokens(tone);
  const inset = getSurfacePaddingClass(padding);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    // Only when the header itself has focus. Without this check, activating an
    // action button with Enter bubbled up here and toggled the panel too.
    if (event.target !== event.currentTarget) {
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onToggle();
    }
  };

  return (
    <div
      className={classNames(
        "flex w-full flex-col",
        fillHeight && isExpanded && "h-full",
      )}
    >
      {/* A div with a button role, not a native <button>: `actions` may render
          its own <button>, which is invalid nested inside one. */}
      <div
        id={enableToggle ? undefined : headerId}
        role={enableToggle ? undefined : "button"}
        tabIndex={enableToggle ? undefined : disabled ? -1 : 0}
        aria-expanded={enableToggle ? undefined : isExpanded}
        aria-controls={enableToggle ? undefined : contentId}
        aria-disabled={enableToggle ? undefined : disabled || undefined}
        aria-label={enableToggle ? undefined : headerLabel}
        onClick={disabled || (enableToggle && !enabled) ? undefined : onToggle}
        onKeyDown={disabled || (enableToggle && !enabled) ? undefined : handleKeyDown}
        className={classNames(
          // `items-start`, not `items-center`: with a subtitle the header is a
          // two-line stack, and centring floated the actions and chevron
          // between the lines, belonging to neither.
          "flex w-full items-start gap-3 rounded-[inherit] text-left transition",
          // The card continues below, so the header must not round off against
          // its own content.
          "rounded-b-none",
          inset,
          disabled
            ? "cursor-not-allowed opacity-60"
            : enableToggle && !enabled
              ? "cursor-default"
              : classNames("cursor-pointer", trigger.hover, trigger.focusRing),
        )}
      >
        <div className={classNames("flex min-w-0 flex-1 flex-col gap-0.5", enableToggle && enabled && !disabled && trigger.focusRing)}
          id={enableToggle ? headerId : undefined}
          role={enableToggle ? "button" : undefined}
          tabIndex={enableToggle ? (disabled || !enabled ? -1 : 0) : undefined}
          aria-expanded={enableToggle ? isExpanded : undefined}
          aria-controls={enableToggle ? contentId : undefined}
          aria-disabled={enableToggle ? disabled || !enabled || undefined : undefined}
          aria-label={enableToggle ? headerLabel : undefined}
          onKeyDown={enableToggle && !disabled && enabled ? handleKeyDown : undefined}
        >
          <span className={classNames("text-sm font-semibold", surface.heading)}>
            {title}
          </span>
          {subtitle && (
            <span className={classNames("text-xs", surface.muted)}>
              {subtitle}
            </span>
          )}
        </div>

        {/*
          One cluster, exactly the height of the title's line (`text-sm` →
          1.25rem) and centred within it, so the controls sit on the title row
          whether or not there is a subtitle underneath. A fixed height, not a
          minimum: anything taller than the line (the action button) centres by
          overflowing it evenly, which keeps the midpoints aligned.
        */}
        <div className="flex h-5 shrink-0 items-center gap-2">
          {actions && (
            // Stops both activation paths, not just the pointer one.
            // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- propagation guard for nested actions, not an interactive element
            <div
              onClick={(event) => event.stopPropagation()}
              onKeyDown={(event) => event.stopPropagation()}
            >
              {actions}
            </div>
          )}

          {enableToggle && (
            // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- guards the native switch from the header handler
            <div onClick={(event) => event.stopPropagation()} onKeyDown={(event) => event.stopPropagation()}>
              <Toggle checked={enabled} onChange={(event) => onEnabledChange(event.target.checked)}
                disabled={disabled} size={toggleSize} tone={toggleTone} variant={toggleVariant}
                padding="none" aria-label={toggleLabel ?? headerLabel ?? (typeof title === "string" ? title : undefined)} aria-labelledby={toggleLabel || headerLabel || typeof title === "string" ? undefined : headerId} />
            </div>
          )}
          {(!enableToggle || enabled) && <span
            data-slot="collapsible-caret"
            className={classNames(
              // `flex`, or the inline box picks up descender space and stops
              // matching the icon's own height.
              "flex shrink-0 items-center transition-transform duration-300",
              surface.muted,
              isExpanded ? "rotate-180" : "rotate-0",
            )}
            aria-hidden="true"
          >
            {renderIcon("ArrowDown", "sm")}
          </span>}
        </div>
      </div>

      {/*
        `grid-template-rows: 0fr → 1fr` animates to the content's natural height.
        The previous version transitioned `max-height` to
        `calc(min(320px, 65vh) + minExpandedHeight + 4rem)` — a guess with a
        magic 4rem of slack that either clipped tall content or left the panel
        coasting through empty space on the way open.
      */}
      <div
        className={classNames(
          "grid transition-[grid-template-rows,opacity] duration-300 ease-in-out motion-reduce:transition-none",
          fillHeight && isExpanded && "min-h-0 flex-1",
          isExpanded ? "opacity-100" : "opacity-0",
        )}
        style={{ gridTemplateRows: isExpanded ? "1fr" : "0fr" }}
      >
        <div
          id={contentId}
          role="region"
          aria-labelledby={headerId}
          aria-hidden={!isExpanded || undefined}
          // `hidden` would be `display: none` and kill the transition, so the
          // collapsed region is inert instead: not focusable, not announced,
          // still animatable. Spread rather than passed directly so it type-checks
          // against React 18, where `inert` is not a known prop.
          {...(isExpanded ? {} : ({ inert: true } as Record<string, unknown>))}
          className={classNames("min-h-0 overflow-hidden", fillHeight && "flex")}
        >
          <div
            className={classNames(
              "w-full text-sm leading-relaxed",
              surface.body,
              inset,
              "pt-0",
              !fillHeight ? SCROLLBAR : "overflow-hidden",
              contentClassName,
            )}
            style={{
              maxHeight:
                !fillHeight
                  ? `min(${contentMaxHeight}px, 65vh)`
                  : undefined,
              // Keep intrinsic content sizing stable throughout the grid
              // transition. Removing these bounds on collapse first expands
              // a scrollable body to its full content height.
              minHeight: minExpandedHeight,
            }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

const CollapsiblePanel: React.FC<CollapsiblePanelProps> = ({
  title,
  subtitle,
  actions,
  enableToggle = false,
  expandOnEnable = false,
  enabled,
  defaultEnabled = false,
  onEnabledChange,
  toggleSize,
  toggleTone,
  toggleVariant,
  toggleLabel,
  defaultExpanded = false,
  expanded,
  onToggle,
  children,
  contentClassName,
  contentMaxHeight = 320,
  minExpandedHeight,
  fillHeight = false,
  headerLabel,
  className,
  disabled,
  variant = "elevated",
  tone,
  padding,
  corner = DEFAULT_SURFACE_CORNER,
  color,
  hoverable = false,
  ...panelProps
}) => {
  // The surface defaults are Panel's own — resolved here, once, so the header
  // chrome (hover wash, focus ring) and the card can never disagree, including
  // when the deprecated `color` alias supplies the tone.
  const resolvedTone = resolvePanelTone(tone, color);
  const resolvedPadding = padding ?? DEFAULT_SURFACE_PADDING;
  const [internalEnabled, setInternalEnabled] = useState(defaultEnabled);
  const isEnabled = !enableToggle || (enabled ?? internalEnabled);
  const effectiveToggleSize = toggleSize ?? (resolvedPadding === "none" || resolvedPadding === "xs" ? "sm" : resolvedPadding);
  const effectiveToggleTone = toggleTone ?? (resolvedTone === "none" ? "blue" : resolvedTone);
  const effectiveToggleVariant = toggleVariant ?? collapsibleToggleVariant(variant);
  const handleEnabledChange = (next: boolean) => {
    if (disabled) return;
    if (enabled === undefined) setInternalEnabled(next);
    onEnabledChange?.(next);
  };
  const [internalExpanded, setInternalExpanded] = useState(defaultExpanded);
  const isControlled = typeof expanded === "boolean";
  const requestedExpanded = isControlled ? expanded : internalExpanded;
  const isExpanded = isEnabled && requestedExpanded;
  const previousEnabled = useRef(isEnabled);
  useEffect(() => {
    const justEnabled = !previousEnabled.current && isEnabled;
    previousEnabled.current = isEnabled;
    if (!enableToggle || !expandOnEnable || !justEnabled || requestedExpanded) return;
    if (!isControlled) setInternalExpanded(true);
    onToggle?.(true);
  }, [enableToggle, expandOnEnable, isEnabled, isControlled, requestedExpanded, onToggle]);

  // `useId`, not a constant. The ids were hardcoded strings, so two panels on
  // one page produced duplicate ids and every header's `aria-controls` pointed
  // at the first panel's content.
  const baseId = useId();
  const headerId = `${baseId}-header`;
  const contentId = `${baseId}-content`;

  const handleToggle = () => {
    if (disabled) return;
    const next = !isExpanded;
    if (!isControlled) setInternalExpanded(next);
    onToggle?.(next);
  };

  return (
    <Panel
      className={classNames(
        "transition-all duration-300",
        fillHeight && isExpanded ? "flex min-h-0 flex-col" : "shrink-0",
        className,
      )}
      variant={variant}
      tone={resolvedTone}
      padding="none"
      corner={corner}
      disabled={disabled}
      hoverable={hoverable}
      scrollable={false}
      {...panelProps}
    >
      <CollapsibleBody
        title={title}
        subtitle={subtitle}
        actions={actions}
        contentClassName={contentClassName}
        contentMaxHeight={contentMaxHeight}
        minExpandedHeight={minExpandedHeight}
        fillHeight={fillHeight}
        disabled={disabled}
        headerLabel={headerLabel}
        enableToggle={enableToggle}
        enabled={isEnabled}
        onEnabledChange={handleEnabledChange}
        toggleSize={effectiveToggleSize}
        toggleTone={effectiveToggleTone}
        toggleVariant={effectiveToggleVariant}
        toggleLabel={toggleLabel}
        tone={resolvedTone}
        padding={resolvedPadding}
        isExpanded={isExpanded}
        onToggle={handleToggle}
        contentId={contentId}
        headerId={headerId}
      >
        {children}
      </CollapsibleBody>
    </Panel>
  );
};

CollapsiblePanel.displayName = "CollapsiblePanel";

export default CollapsiblePanel;
