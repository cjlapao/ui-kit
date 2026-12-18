import { getSurfaceAccentColor } from "../theme/Theme";
import type { TrueColor } from "../theme/Theme";
import React, { useMemo, useState } from "react";
import classNames from "classnames";
import Table, {
  TableColumn,
  getGroupHeaderClass,
  getGroupHeaderBorderClass,
  getGroupHeaderBaseBg,
  getGroupHeaderStickyRuleClass,
  getGroupRowHoverClass,
} from "./Table";
import Button from "./Button";
import Badge from "./Badge";
import { CustomIcon } from "./CustomIcon";
import { resolveIcon, type IconComponent } from "../icons/customRegistry";
import type { IconName } from "../icons/registry";
import type { TableVariant, TableLoaderType } from "./Table";
import type { PanelTone } from "./Panel";
import type { TableDensity, SurfaceCorner } from "../theme";

/**
 * What one cell reports. `yes` and `no` are the shipped two states behind
 * `enabled`; `partial` says "yes, but not all of it" and `na` says "this does
 * not apply here" — the two a comparison grid lives on.
 */
export type MatrixState = "yes" | "partial" | "no" | "na";

const SHIPPED_STATE_LABELS: Record<MatrixState, string> = {
  yes: "Enabled",
  partial: "Partial",
  no: "Disabled",
  na: "Not applicable",
};

export interface AccessMatrixPermission {
  group: string;
  resource: string;
  action: string;
  enabled: boolean;
  /**
   * A word that stands in for the tick or the dash in this cell. `enabled`
   * stays the source of truth — a granted entry's word is tinted
   * `checkTone`'s, a refused entry's `dashTone`'s (muted neutral when unset)
   * — and the word, not the colour, has to say which state it is. Absent,
   * empty or whitespace-only: the icon shows.
   */
  value?: string;
  /**
   * The state this cell reports when `enabled` cannot say it: partly granted,
   * or not applicable. Present, it picks the mark and the accessible word and
   * wins over `enabled`; absent, `enabled` decides exactly as shipped.
   */
  state?: MatrixState;
  /**
   * The hue this cell's mark wears when it should disagree with the
   * component-level knob for its state. `"none"` is the neutral accent, as
   * everywhere in the kit; absent, the cell follows the component.
   */
  tone?: PanelTone;
}

export interface AccessMatrixProps {
  permissions: AccessMatrixPermission[];
  /** Number of groups visible before the "Show more" button appears. Defaults to 5. */
  limit?: number;
  /** Forwards to Table: the container surface (panel family). */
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
  /**
   * The hue the partial mark wears. Omitted, it follows the tick's resolved
   * accent — a "yes, but" is nearer yes than no.
   */
  partialTone?: PanelTone;
  /**
   * The hue the N/A dot wears. Omitted, it follows the dash's resolved
   * accent — the shipped slate when `dashTone` is unset too.
   */
  naTone?: PanelTone;
  /**
   * A registry glyph replacing the shipped tick in every enabled cell. Custom
   * names from `registerIcons` resolve too; an unresolvable name keeps the
   * shipped mark — a typo must never leave a blank cell that still says it is
   * enabled. Sizing, tint and the accessible name stay the component's.
   */
  checkIcon?: IconName;
  /** Registry glyph replacing the shipped dash. Same fallback rules as `checkIcon`. */
  dashIcon?: IconName;
  /** Registry glyph replacing the partial tilde. Same fallback rules as `checkIcon`. */
  partialIcon?: IconName;
  /** Registry glyph replacing the N/A dot. Same fallback rules as `checkIcon`. */
  naIcon?: IconName;
  /**
   * The words assistive tech hears per state. Shipped: Enabled / Partial /
   * Disabled / Not applicable — pass `{ yes: "Yes", partial: "Limited",
   * no: "No", na: "—" }` for a comparison grid. Word cells keep announcing
   * the word itself; labels never reach them.
   */
  stateLabels?: Partial<Record<MatrixState, string>>;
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
  className?: string;
  hoverable?: boolean;
  /** Forwards to Table: show the loading state. */
  loading?: boolean;
  /** Forwards to Table: the message shown while `loading`. */
  loadingMessage?: string;
  /**
   * Forwards to Table: how the loading state is shown — a `"spinner"` or
   * `"progress"` overlay pinned to the card, or a `"skeleton"` of pulsing
   * placeholders shaped like the matrix.
   * @default "spinner"
   */
  loaderType?: TableLoaderType;
  /** Forwards to Table: progress percentage for the `"progress"` loader. */
  loaderProgress?: number;
  /**
   * Forwards to Table: the node shown when there are no permissions. Defaults to
   * `"No permissions to display"` when omitted.
   */
  emptyState?: React.ReactNode;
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

function ChevronSvg({ expanded }: { expanded: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      width="14"
      height="14"
      className={`flex-shrink-0 text-current transition-transform duration-200${expanded ? " rotate-90" : ""}`}
      aria-hidden="true"
    >
      <path
        d="M6 4l4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * One mark cell: the accessible span is always the component's — the glyph,
 * shipped or registry-resolved, is decoration beside it. A resolved override
 * renders through `CustomIcon` (tinted by the same class, through
 * `currentColor`); an unresolvable name never reaches here, so the shipped
 * glyph stands — a cell that announces a state must never show nothing.
 */
const MarkSpan: React.FC<{
  label: string;
  className: string;
  glyph?: IconComponent;
  children: React.ReactNode;
}> = ({ label, className, glyph, children }) => (
  <span className="flex items-center justify-center" aria-label={label}>
    {glyph ? (
      <CustomIcon icon={glyph} className={className} />
    ) : (
      <svg viewBox="0 0 20 20" fill="none" className={className}>
        {children}
      </svg>
    )}
  </span>
);

const EnabledCell: React.FC<{ tone: TrueColor; glyph?: IconComponent; label: string }> = ({
  tone,
  glyph,
  label,
}) => (
  <MarkSpan label={label} glyph={glyph} className={`h-5 w-5 text-${tone}-500 dark:text-${tone}-400`}>
    <circle cx="10" cy="10" r="9" fill="currentColor" fillOpacity="0.12" />
    <path
      d="M6.5 10.5l2.5 2.5 4.5-5"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </MarkSpan>
);

const PartialCell: React.FC<{ tone: TrueColor; glyph?: IconComponent; label: string }> = ({
  tone,
  glyph,
  label,
}) => (
  // The tick's ring with a tilde inside: "yes, but not all of it" stays in
  // the tick's family, at the tick's 500 rung.
  <MarkSpan label={label} glyph={glyph} className={`h-5 w-5 text-${tone}-500 dark:text-${tone}-400`}>
    <circle cx="10" cy="10" r="9" fill="currentColor" fillOpacity="0.12" />
    <path
      d="M6.2 10.5q1.9-2.2 3.8 0t3.8 0"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
  </MarkSpan>
);

const DisabledCell: React.FC<{ tone?: TrueColor; glyph?: IconComponent; label: string }> = ({
  tone,
  glyph,
  label,
}) => (
  <MarkSpan
    label={label}
    glyph={glyph}
    className={
      tone
        ? `h-5 w-5 text-${tone}-300 dark:text-${tone}-600`
        : // The shipped colour stays one literal — a static class pair beside
          // a same-specificity dynamic one resolves by emission order.
          "h-5 w-5 text-slate-300 dark:text-slate-600"
    }
  >
    <path d="M6 10h8" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
  </MarkSpan>
);

const NaCell: React.FC<{ tone?: TrueColor; glyph?: IconComponent; label: string }> = ({
  tone,
  glyph,
  label,
}) => (
  // A lone dot without the ring: optically quieter than the dash, because
  // "does not apply" should not compete with "refused".
  <MarkSpan
    label={label}
    glyph={glyph}
    className={
      tone
        ? `h-5 w-5 text-${tone}-300 dark:text-${tone}-600`
        : "h-5 w-5 text-slate-300 dark:text-slate-600"
    }
  >
    <circle cx="10" cy="10" r="1.75" fill="currentColor" />
  </MarkSpan>
);

// A word standing where the tick or the dash would be. The word is the cell's
// whole accessible name, so it — not the colour — must say which state it is.
const TextCell: React.FC<{
  text: string;
  state: MatrixState;
  accent?: TrueColor;
}> = ({ text, state, accent }) => (
  <span className="flex items-center justify-center" data-access-cell="value">
    <span
      title={text}
      className={classNames(
        // 10rem on the spacing scale, so a long word cannot blow out a centred
        // action column; `title` keeps the full text. Words are type, not
        // stroke: only the yes-word sits one rung heavier than the tick's 500
        // — a partial's word, like a refused one, never wears the heavy 600,
        // and no word wears the dash's deliberately faint 300.
        "max-w-40 truncate text-sm",
        state === "yes" && accent
          ? `text-${accent}-600 dark:text-${accent}-400`
          : accent
            ? `text-${accent}-500 dark:text-${accent}-400`
            : "text-neutral-500 dark:text-neutral-400",
      )}
    >
      {text}
    </span>
  </span>
);

const AccessMatrix: React.FC<AccessMatrixProps> = ({
  permissions,
  limit = 5,
  variant = "outlined",
  tone: surfaceTone = "none",
  checkTone,
  dashTone,
  partialTone,
  naTone,
  checkIcon,
  dashIcon,
  partialIcon,
  naIcon,
  stateLabels,
  density,
  bordered = false,
  corner,
  striped = false,
  noBorders = false,
  fullHeight = false,
  className,
  stickyBackground,
  hoverable = false,
  loading = false,
  loadingMessage,
  loaderType,
  loaderProgress,
  emptyState,
}) => {
  const tone = getSurfaceAccentColor(surfaceTone);
  // The marks may disagree with the card: the tick falls back to the surface's
  // own accent (exactly the shipped behaviour), the dash falls back to nothing
  // — its shipped slate is the literal branch of `DisabledCell`.
  const checkAccent = getSurfaceAccentColor(checkTone ?? surfaceTone);
  const dashAccent =
    dashTone === undefined ? undefined : getSurfaceAccentColor(dashTone);
  // Each new state hangs off its older sibling: a "yes, but" follows the
  // tick, an "N/A" follows the dash. Untouched pages paint as shipped.
  const partialAccent =
    partialTone === undefined ? checkAccent : getSurfaceAccentColor(partialTone);
  const naAccent = naTone === undefined ? dashAccent : getSurfaceAccentColor(naTone);
  const glyphOf = (name?: IconName): IconComponent | undefined =>
    name === undefined ? undefined : resolveIcon(name);
  const checkGlyph = glyphOf(checkIcon);
  const dashGlyph = glyphOf(dashIcon);
  const partialGlyph = glyphOf(partialIcon);
  const naGlyph = glyphOf(naIcon);
  const labelFor = (state: MatrixState): string =>
    stateLabels?.[state] ?? SHIPPED_STATE_LABELS[state];
  const [expanded, setExpanded] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    new Set(),
  );

  // Unique actions in insertion order → become the action columns
  const actions = useMemo(() => {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const p of permissions) {
      if (!seen.has(p.action)) {
        seen.add(p.action);
        result.push(p.action);
      }
    }
    return result;
  }, [permissions]);

  // Unique groups in insertion order → used for slicing (limit)
  const allGroups = useMemo(() => {
    const seen = new Set<string>();
    const result: string[] = [];
    for (const p of permissions) {
      if (!seen.has(p.group)) {
        seen.add(p.group);
        result.push(p.group);
      }
    }
    return result;
  }, [permissions]);

  const visibleGroups = expanded ? allGroups : allGroups.slice(0, limit);
  const hiddenCount = allGroups.length - limit;

  // Build rows: group header pseudo-rows + data rows, with collapsed groups omitted
  const rows = useMemo((): MatrixRow[] => {
    const lookup = new Map<string, boolean>();
    for (const p of permissions) {
      lookup.set(`${p.group}::${p.resource}::${p.action}`, p.enabled);
    }

    const groupResources = new Map<string, string[]>();
    for (const p of permissions) {
      if (!groupResources.has(p.group)) groupResources.set(p.group, []);
      const res = groupResources.get(p.group)!;
      if (!res.includes(p.resource)) res.push(p.resource);
    }

    const result: MatrixRow[] = [];
    for (const group of visibleGroups) {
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
      if (!collapsedGroups.has(group)) {
        for (const resource of resources) {
          const row: MatrixRow = {
            _key: `${group}::${resource}`,
            _group: group,
            _resource: resource,
          };
          for (const action of actions) {
            row[action] =
              lookup.get(`${group}::${resource}::${action}`) ?? false;
          }
          result.push(row);
        }
      }
    }
    return result;
  }, [permissions, visibleGroups, actions, collapsedGroups]);

  // The word standing in for a cell's icon, keyed like the boolean lookup.
  // A blank string is no value at all, so the icon shows.
  const values = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of permissions) {
      if (p.value !== undefined && p.value.trim().length > 0) {
        map.set(`${p.group}::${p.resource}::${p.action}`, p.value);
      }
    }
    return map;
  }, [permissions]);

  // The per-entry state and hue, keyed like the boolean and word lookups.
  // Entries saying neither are absent — the cell then resolves as shipped.
  const cells = useMemo(() => {
    const map = new Map<string, { state?: MatrixState; tone?: PanelTone }>();
    for (const p of permissions) {
      if (p.state !== undefined || p.tone !== undefined) {
        map.set(`${p.group}::${p.resource}::${p.action}`, {
          state: p.state,
          tone: p.tone,
        });
      }
    }
    return map;
  }, [permissions]);

  const toggleGroup = (group: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(group)) next.delete(group);
      else next.add(group);
      return next;
    });
  };

  // Group-header (collapsible) rows are tone-tinted via the shared Table
  // helpers so a tinted matrix matches its header band (see getGroupHeader*).

  const columns = useMemo((): TableColumn<MatrixRow>[] => {
    // Resource column — sticky left, no expand-spacer sibling so it lands at left-0
    const resourceCol: TableColumn<MatrixRow> = {
      id: "_resource",
      header: "Resource",
      minWidth: 140,
      sticky: "left",
      sortable: false,
      resizable: false,
      hideable: false,
      // Normal rows use this; when the caller omits it the pinned column wears the card's own
      // surface, because Table leaves the cell transparent and the stylesheet composites the
      // card behind it.
      // group-header rows override it via stickyBackgroundFn below.
      stickyBackground,
      stickyBackgroundFn: (row) =>
        row._isGroupHeader
          ? // The group row is a control (toggles collapse), so its hover must
            // stay uniform even with `hoverable={false}`: the sticky cell's
            // opaque base would otherwise block the tr's `hover:` fill that
            // shows through the transparent cells to its right. The
            // `group-hover:` variant fires on the tr's `group` class.
            // The trailing custom-property pair re-paints the tr's bottom rule
            // inside the cell's own backing — the row-layer copy of it dies
            // under the pinned cell's opaque base. Shades ride on the cell
            // (where the dark variant matches); `::before` paints the rule.
            `${getGroupHeaderBaseBg(tone)} ${getGroupRowHoverClass(tone)} ${getGroupHeaderStickyRuleClass(tone)}`
          : undefined,
      render: (row) => {
        if (row._isGroupHeader) {
          return (
            <span className="inline-flex items-center gap-2">
              <ChevronSvg expanded={!collapsedGroups.has(row._group)} />
              <span className="font-semibold text-neutral-700 dark:text-neutral-200">
                {row._resource}
              </span>
              <Badge count={row._groupCount as number} tone={tone} />
            </span>
          );
        }
        return (
          <span className="pl-2 text-sm text-neutral-700 dark:text-neutral-200">
            {row._resource}
          </span>
        );
      },
    };

    // One column per unique action
    const actionCols: TableColumn<MatrixRow>[] = actions.map((action) => ({
      id: action,
      header: action,
      align: "center" as const,
      sortable: false,
      resizable: false,
      hideable: false,
      render: (row: MatrixRow) => {
        if (row._isGroupHeader) return null;
        const key = `${row._group}::${row._resource}::${action}`;
        const cell = cells.get(key);
        // One ladder per cell: word > state mark > enabled mark.
        const state: MatrixState =
          cell?.state ?? (row[action] === true ? "yes" : "no");
        const toneOf = (fallback?: TrueColor): TrueColor | undefined =>
          cell?.tone !== undefined ? getSurfaceAccentColor(cell.tone) : fallback;
        const text = values.get(key);
        if (text !== undefined) {
          return (
            <TextCell
              text={text}
              state={state}
              accent={toneOf(
                state === "yes"
                  ? checkAccent
                  : state === "partial"
                    ? partialAccent
                    : state === "no"
                      ? dashAccent
                      : naAccent,
              )}
            />
          );
        }
        switch (state) {
          case "yes":
            return (
              <EnabledCell label={labelFor("yes")} tone={toneOf(checkAccent)!} glyph={checkGlyph} />
            );
          case "partial":
            return (
              <PartialCell
                label={labelFor("partial")}
                tone={toneOf(partialAccent)!}
                glyph={partialGlyph}
              />
            );
          case "no":
            return (
              <DisabledCell label={labelFor("no")} tone={toneOf(dashAccent)} glyph={dashGlyph} />
            );
          default:
            return <NaCell label={labelFor("na")} tone={toneOf(naAccent)} glyph={naGlyph} />;
        }
      },
    }));

    return [resourceCol, ...actionCols];
    // collapsedGroups is needed so the chevron direction re-renders on toggle
  }, [
    actions,
    stickyBackground,
    tone,
    checkAccent,
    dashAccent,
    partialAccent,
    naAccent,
    checkGlyph,
    dashGlyph,
    partialGlyph,
    naGlyph,
    stateLabels,
    values,
    cells,
    collapsedGroups,
  ]);

  return (
    <div
      className={classNames(fullHeight && "h-full flex flex-col", className)}
    >
      <Table<MatrixRow>
        columns={columns}
        data={rows}
        variant={variant}
        tone={surfaceTone}
        density={density}
        bordered={bordered}
        corner={corner}
        rowKey={(row) => row._key}
        striped={striped}
        noBorders={noBorders}
        hoverable={hoverable}
        fullHeight={fullHeight}
        className={fullHeight ? "flex-1 min-h-0" : undefined}
        stickyHeader
        loading={loading}
        loadingMessage={loadingMessage}
        loaderType={loaderType}
        loaderProgress={loaderProgress}
        emptyState={emptyState ?? "No permissions to display"}
        onRowClick={(row) => {
          if (row._isGroupHeader) toggleGroup(row._group);
        }}
        rowClassName={(row) =>
          row._isGroupHeader
            ? `cursor-pointer select-none border-b ${getGroupHeaderBorderClass(tone)} ${getGroupHeaderClass(tone)}`
            : ""
        }
        // Group-header rows paint the bold group hover on every cell (sticky
        // included) so the whole row shifts as one instead of a data-row hover
        // covering the tr's group hover.
        rowHoverClassName={(row) =>
          row._isGroupHeader ? getGroupRowHoverClass(tone) : undefined
        }
      />
      {hiddenCount > 0 && (
        <div className="mt-3 flex justify-center">
          <Button
            variant="ghost"
            color={tone}
            size="sm"
            trailingIcon={expanded ? "ArrowUp" : "ArrowDown"}
            onClick={() => setExpanded((prev) => !prev)}
          >
            {expanded
              ? "Show less"
              : `Show ${hiddenCount} more ${hiddenCount === 1 ? "group" : "groups"}`}
          </Button>
        </div>
      )}
    </div>
  );
};

export default AccessMatrix;
