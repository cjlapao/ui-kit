/**
 * TaskBoardCard — one card in a column × lane bucket.
 *
 * Two presets: `detailed` (tags, title, priority / checklist / sub tasks /
 * due / notes meta row, assignee bottom-right — the roadmap reference) and
 * `compact` (title with the assignee beside it, then priority, points, first
 * tag and sub task dots — the dispatch reference). `renderCard` replaces the
 * body of either.
 *
 * The card renders as a shell around the `role="button"` body: the shell
 * carries the surface and the state paint, the body carries the interaction
 * wiring. `cardActions` adds a row of buttons below the body, inside the
 * shell — siblings of the button, never descendants, so an action click
 * cannot open the card, arm a drag or change selection, and the board's
 * roving tab stop decides which card's buttons are tabbable.
 */

import React from "react";
import classNames from "classnames";
import {
  getTaskBoardChipTokens,
  getTaskBoardSelectionTokens,
  getTaskBoardPeerTokens,
  peerColor,
  resolveSubtasks,
  type ResolvedSubtasks,
  type TaskBoardCard as Card,
  type TaskBoardTag,
  type TaskBoardUser,
} from "../../../../common/taskboard";
import { getSurfaceHoverTokens, getSurfaceTriggerTokens, SURFACE_NEUTRAL_HOVER } from "../../theme/Theme";
import AvatarGroup from "../AvatarGroup";
import DotStepper from "../DotStepper";
import Button from "../Button";
import ExpandableButton from "../ExpandableButton";
import Menu from "../Menu";
import Popover from "../Popover";
import IconButton from "../IconButton";
import { useIconRenderer } from "../../contexts/IconContext";
import {
  ActionsReserveProvider,
  useActionsReserve,
} from "../internal/ActionsReserve";
import { Calendar } from "../../icons/components/Calendar";
import { CheckCircle } from "../../icons/components/CheckCircle";
import { Details } from "../../icons/components/Details";
import { Dots } from "../../icons/components/Dots";
import { resolveTaskBoardCardHoverHue, resolveTaskBoardCardTone, useTaskBoard, type TaskBoardCardState } from "./context";
import type { TaskBoardCardAction } from "./context";

export interface TaskBoardCardProps extends React.HTMLAttributes<HTMLDivElement> {
  card: Card;
  column: string;
  lane: string | null;
  index: number;
  state: TaskBoardCardState;
}

const tagLabel = (t: TaskBoardTag) => (typeof t === "string" ? t : t.label);

function formatDue(due: Card["due"], locale: string): string | null {
  if (due === undefined || due === null || due === "") return null;
  // A bare ISO date is a calendar day, not midnight UTC — parse it locally so
  // "2026-10-30" never renders as Oct 29 west of Greenwich.
  const d =
    typeof due === "string" && /^\d{4}-\d{2}-\d{2}$/.test(due)
      ? new Date(Number(due.slice(0, 4)), Number(due.slice(5, 7)) - 1, Number(due.slice(8, 10)))
      : new Date(due);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric" }).format(d);
}

/** The card shows at most this many assignee chips — the old hand-rolled cap. */
const MAX_ASSIGNEES = 3;

/**
 * Assignees as an AvatarGroup, capped at three chips. Deliberately the plain
 * strip and not the expandable one: the card itself is the control — the same
 * stance the sub task dots take, so no `+N` tab stop lands inside a
 * `role="button"` card.
 *
 * `flush` is what makes the strip belong to the row rather than sit in it:
 * the group's standing room — a quarter-chip of air the hover halo and the
 * unfold's clip draw on — is not something a card's three chips need, and
 * while they carried it the 24px circles arrived in a 42px box, shoving the
 * meta row that height and floating the avatars off the labels beside them.
 *
 * What is left under a flush chip is the line gap it keeps for a wrap that
 * never comes here: `GAP_PX` of the sm preset, 6px. `pullToBaseline` pays
 * exactly that back, so the circles' bottom edge — not the row's box — lands
 * on the meta row's baseline, which is what the bottom-aligned left-hand
 * labels end on.
 */
const Avatars: React.FC<{ users?: TaskBoardUser[]; pullToBaseline?: boolean }> = ({
  users,
  pullToBaseline,
}) => {
  if (!users?.length) return null;
  return (
    <AvatarGroup
      data-card-avatars
      size="sm"
      flush
      className={classNames("shrink-0", pullToBaseline && "-mb-1.5")}
      items={users.slice(0, MAX_ASSIGNEES).map((u) => ({
        name: u.name,
        image: u.avatarUrl,
        tone: u.color ?? peerColor(u.id),
      }))}
    />
  );
};

/** Dot density for the board's control size — dots stay under the text line. */
const subtaskDotSize = (controlSize: string): "xs" | "sm" | "md" =>
  controlSize === "xs" || controlSize === "sm" ? "xs" : controlSize === "xl" ? "md" : "sm";

/** Action-button size for the board's control size — never louder than the meta row. */
const actionButtonSize = (controlSize: string): "xs" | "sm" =>
  controlSize === "lg" || controlSize === "xl" ? "sm" : "xs";

/**
 * A card's actions, as a row of buttons the board owns. An action with an
 * `icon` is the kit's `ExpandableButton` — quiet at rest, its label springs
 * out on hover or focus — and the row reserves the widest single reveal up
 * front (`ActionsReserve`), so a reveal never resizes the row or the card.
 * An action without an icon is a plain text button. Siblings of the
 * `role="button"` body, never descendants: an action click cannot open the
 * card, arm a drag or change selection, and Space on a focused button
 * activates the button, not a grab. Tab stops follow the board's roving one —
 * only the tabbable card's buttons take part in the tab order. While the
 * board owns the card (dragging, grabbed, pending, held) every action yields.
 */
const CardActions: React.FC<{
  card: Card;
  state: TaskBoardCardState;
  actions: TaskBoardCardAction[];
}> = ({ card, state, actions }) => {
  const { tabStop, controlSize, cardActionsAlign } = useTaskBoard();
  const size = actionButtonSize(controlSize);
  const busy = state.dragging || Boolean(state.grabbed) || state.pending || Boolean(state.held);
  const tabIndex = card.id === tabStop ? 0 : -1;
  // Pin the row at its resting width plus the widest single reveal: the card
  // never learns that an action is being hovered.
  const { api, style, rowRef } = useActionsReserve(true);
  return (
    <div
      ref={(node) => {
        rowRef.current = node;
      }}
      data-card-actions
      data-actions-width="stable"
      style={style}
      className={classNames(
        "flex items-center gap-1 border-t border-black/5 px-1.5 pb-1 pt-1 dark:border-neutral-100/10",
        cardActionsAlign === "end" && "justify-end",
      )}
    >
      <ActionsReserveProvider api={api}>
        {actions.map((action) => {
          const disabled = busy || Boolean(action.disabled);
          // The guard repeats what `disabled` enforces in a browser — jsdom
          // dispatches clicks on disabled buttons, and a board should never
          // fire an action nobody can enable.
          const fire = () => {
            if (disabled) return;
            action.onSelect?.(card);
          };
          return action.icon ? (
            <ExpandableButton
              key={action.id}
              data-card-action={action.id}
              icon={action.icon}
              label={action.label}
              srLabel={action.label}
              // The component would otherwise compose a native title from the
              // label; the reveal is the feedback here, not a tooltip.
              title=""
              size={size}
              variant="ghost"
              rounded="md"
              color={action.danger ? "red" : undefined}
              disabled={disabled}
              tabIndex={tabIndex}
              onClick={fire}
            />
          ) : (
            <Button
              key={action.id}
              data-card-action={action.id}
              size={size}
              variant="ghost"
              color={action.danger ? "red" : undefined}
              disabled={disabled}
              tabIndex={tabIndex}
              onClick={fire}
            >
              {action.label}
            </Button>
          );
        })}
      </ActionsReserveProvider>
    </div>
  );
};

/**
 * Sub tasks as a read-only DotStepper row plus a GitHub-style `done/total`
 * fraction: dots carry per-item state (a tooltip each, hidden ones stack),
 * the fraction carries progress at a glance. Read-only because the card
 * itself is the control — interactive dots would add a tab stop per item
 * inside a `role="button"` card.
 */
const SubtaskDots: React.FC<{ subtasks: ResolvedSubtasks }> = ({ subtasks }) => {
  const { subtaskMaxVisible, controlSize, text, surface } = useTaskBoard();
  return (
    <span data-card-subtasks className="inline-flex items-center gap-1.5">
      <DotStepper
        aria-label={text("subtasks", { done: subtasks.done, total: subtasks.total })}
        steps={subtasks.subtasks.map((s) => ({ id: s.id, title: s.title, tooltip: s.title, status: s.status }))}
        readOnly
        variant="none"
        maxVisible={subtaskMaxVisible}
        size={subtaskDotSize(controlSize)}
      />
      <span aria-hidden="true" className={classNames("tabular-nums", surface.muted)}>
        {subtasks.done}/{subtasks.total}
      </span>
    </span>
  );
};

export const TaskBoardCardBody: React.FC<{ card: Card }> = ({ card }) => {
  const {
    surface,
    size,
    cardLayout,
    priorities,
    locale,
    text,
    tabStop,
    controlSize,
    setCardPriority,
    renderCardLinks,
    priorityMenuChrome,
    linksPopoverChrome,
  } = useTaskBoard();
  const renderIcon = useIconRenderer();
  const priority = card.priority ? priorities.get(card.priority) : undefined;
  const due = formatDue(card.due, locale);
  const subtasks = card.subtasks?.length ? resolveSubtasks(card.subtasks) : undefined;
  const plainChip = classNames("bg-black/5 dark:bg-neutral-100/10", surface.muted);
  const chip = "inline-flex items-center rounded px-1.5 py-0.5 font-medium leading-none";
  // The chip and the links trigger live inside the `role="button"` body —
  // the documented exception to the actions row's outside-the-button rule,
  // because the meta row is their home. They contain their own events:
  // pointer, click and key stops keep the card closed, un-armed and
  // unselected, and the board's roving tab stop decides which card's
  // controls are tabbable, exactly as the actions row's buttons do.
  const controlTabStop = card.id === tabStop ? 0 : -1;

  const tagChip = (t: TaskBoardTag, i: number) => (
    <span
      key={`${tagLabel(t)}-${i}`}
      className={classNames(
        chip,
        "text-[10px]",
        typeof t !== "string" && t.color ? getTaskBoardChipTokens(t.color).chip : plainChip,
      )}
    >
      {tagLabel(t)}
    </span>
  );

  // The chip is the picker's trigger: the same colour vocabulary as a button
  // that opens a Menu of every priority in rank order (array order, index 0
  // highest), the card's own row checked. Picking writes through the board's
  // `onCardsChange`; a read-only board still opens, nothing can change.
  const priorityChip = priority && (
    <Menu
      {...priorityMenuChrome}
      items={Array.from(priorities.values()).map((p) => ({ id: p.id, label: p.label, icon: p.icon }))}
      selectedKey={card.priority}
      onSelect={(item) => setCardPriority(card, item.id)}
      trigger={
        <button
          type="button"
          data-card-priority
          className={classNames(
            chip,
            "gap-1",
            "text-[10px]",
            cardLayout === "compact" && "uppercase tracking-wide",
            getTaskBoardChipTokens(priority.color).chip,
          )}
          tabIndex={controlTabStop}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          {priority.icon ? renderIcon(priority.icon, "xs") : null}
          {priority.label}
          <span aria-hidden="true" className="opacity-60">
            {renderIcon("ArrowDown", "xs")}
          </span>
        </button>
      }
    />
  );

  // The app's own body, the kit's own shell: a plain icon button opening a
  // Popover. No body for this card — no trigger.
  const linksBody = renderCardLinks?.(card);
  const linksTrigger =
    linksBody != null && (
      <Popover
        {...linksPopoverChrome}
        trigger={
          <IconButton
            icon="Link"
            variant="ghost"
            size={actionButtonSize(controlSize)}
            aria-label={text("links")}
            title={text("links")}
            tabIndex={controlTabStop}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.stopPropagation()}
          />
        }
      >
        {linksBody}
      </Popover>
    );

  if (cardLayout === "compact") {
    const first = card.tags?.[0];
    return (
      <div className={classNames("flex flex-col", size.gap)}>
        <div data-card-title-row className="flex items-start gap-2">
          <div className={classNames("min-w-0 flex-1 font-semibold leading-snug", size.title, surface.heading)}>
            {card.title}
          </div>
          <Avatars users={card.assignees} />
        </div>
        <div className={classNames("flex flex-wrap items-center gap-1.5", size.meta)}>
          {priorityChip}
          {linksTrigger}
          {card.points !== undefined && (
            <span className={classNames(chip, "text-[10px]", plainChip)}>{card.points}p</span>
          )}
          {first !== undefined && (
            <span className={classNames("text-[10px]", surface.muted)}>#{tagLabel(first)}</span>
          )}
          {subtasks && <SubtaskDots subtasks={subtasks} />}
        </div>
      </div>
    );
  }

  const hasMeta = priority || card.description || card.checklist || due || subtasks || linksTrigger;
  return (
    <div className={classNames("flex flex-col", size.gap)}>
      {card.tags && card.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">{card.tags.map(tagChip)}</div>
      )}
      <div className={classNames("font-semibold leading-snug", size.title, surface.heading)}>{card.title}</div>
      {(hasMeta || card.assignees?.length) && (
        <div className="flex items-end gap-2">
          <div className={classNames("flex min-w-0 flex-1 flex-wrap items-center gap-2", size.meta, surface.muted)}>
            {priorityChip}
            {card.description && (
              <span title={text("notes")} aria-label={text("notes")} role="img">
                <Details className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
            )}
            {card.checklist && (
              <span
                className="inline-flex items-center gap-1"
                title={text("checklist", { done: card.checklist.done, total: card.checklist.total })}
              >
                <CheckCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {card.checklist.done}/{card.checklist.total}
              </span>
            )}
            {due && (
              <span data-card-due className="inline-flex items-center gap-1" title={text("due", { date: due })}>
                <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                {due}
              </span>
            )}
            {subtasks && <SubtaskDots subtasks={subtasks} />}
            {linksTrigger}
          </div>
          <Avatars users={card.assignees} pullToBaseline />
        </div>
      )}
    </div>
  );
};

export const TaskBoardCard = React.forwardRef<HTMLDivElement, TaskBoardCardProps>(
  (
    { card, column, lane, index, state, className, onClick, onContextMenu, onKeyDown, onPointerDown, onClickCapture, ...rest },
    ref,
  ) => {
    const ctx = useTaskBoard();
    const { renderCard, onCardOpen, onCardContextMenu, cardHoverable, cardActions, cardSurface, boardTint, boardTone, cardTone, size, color } = ctx;
    // React synthetic events follow the COMPONENT tree, so a pointer or key
    // event inside a portaled popup this card hosts — an opened priority
    // picker, a links popover — still arrives here as if it happened inside
    // the card. Anything whose target lives outside the card's own subtree
    // is the popup's business, never the card's: no open, no grab, no
    // suppression theft, no context menu.
    const bodyRef = React.useRef<HTMLDivElement>(null);
    const fromPortal = (e: { target: EventTarget | null }) =>
      Boolean(e.target && bodyRef.current && !bodyRef.current.contains(e.target as Node));
    const selection = getTaskBoardSelectionTokens(color);
    // Own tone, the board's default tone for untoned cards, or the inherited
    // board hue one step lighter — one chain, shared with the clones.
    const tone = resolveTaskBoardCardTone(card.tone, cardTone, boardTint);
    // Clickable cards answer the pointer — the kit's standard surface hover,
    // in the hue the card already wears (see TaskBoardProps.cardHoverable).
    // The board's own handlers are the opportunity's truth: the card's own
    // onClick prop is no signal — the board rides its keyboard selection
    // handler on every card, click or no click opportunity. A card a peer
    // holds functionally refuses and the drag placeholder is already a
    // dimmed ghost: neither answers the pointer.
    const hoverable =
      Boolean(cardHoverable) &&
      !state.held &&
      !state.dragging &&
      Boolean(onCardOpen || onCardContextMenu);
    const hoverHue = hoverable ? resolveTaskBoardCardHoverHue(card.tone, cardTone, boardTone) : undefined;
    // The rim grammar the card actually wears — every rung carries a ring-1
    // (the tone tokens' or cardSurface's) — measured on the variant it rests
    // on: a translucent board's card sits on the sheer rung, which the
    // sheer depth step clears and the plain one would not.
    const hoverTokens =
      hoverable && hoverHue !== undefined
        ? getSurfaceHoverTokens(ctx.surface.translucent ? "glass" : "elevated", hoverHue, "ring")
        : null;
    const heldTone = state.held ? (state.held.color ?? peerColor(state.held.id)) : null;
    const held = heldTone ? getTaskBoardPeerTokens(heldTone) : null;
    const actions = cardActions?.(card);
    return (
      <div
        ref={ref}
        data-card-shell
        className={classNames(
          "relative rounded-lg",
          // One transition list, never two: when the hover paints, the wash
          // and the rim it ignites are both on the properties it animates.
          hoverTokens ? "transition-[background-color,box-shadow] duration-200" : "transition-shadow",
          tone
            ? classNames("shadow-sm ring-1", ctx.surface.translucent ? classNames("backdrop-blur-md", tone.glass) : tone.solid)
            : cardSurface,
          // The card answers the pointer: wash and press in the hue it rests
          // in …
          hoverTokens && classNames(hoverTokens.wash, hoverTokens.pressed),
          // … but the rim ignition yields to the selection and grabbed rings.
          // Those wear the one box-shadow at rest; a hover:ring-1 would thin
          // the ring the reader is looking hardest at.
          hoverTokens && !state.selected && !state.grabbed && hoverTokens.rim,
          // The hueless hover: the additive veil below, lit through this group.
          hoverable && hoverHue === undefined && "group",
          state.selected && selection.ring,
          state.grabbed && selection.clone,
          state.pending && "animate-pulse motion-reduce:animate-none",
          // In-flow placeholder for the card being dragged: it holds the
          // prospective slot while the clone follows the pointer.
          state.dragging &&
            "opacity-40 shadow-none outline-2 -outline-offset-2 outline-dashed outline-black/25 dark:outline-white/30",
          // A teammate is moving this card: dimmed, ringed in their colour.
          held && classNames("cursor-not-allowed opacity-60 ring-2", held.ring),
          className,
        )}
      >
        <div
          data-card-id={card.id}
          data-card-layout={ctx.cardLayout}
          data-card-index={index}
          data-tone={card.tone}
          data-selected={state.selected || undefined}
          data-dragging={state.dragging || undefined}
          data-grabbed={state.grabbed || undefined}
          data-pending={state.pending || undefined}
          data-held-by={state.held?.id}
          aria-disabled={state.held ? true : undefined}
          title={state.held ? ctx.text("held", { name: state.held.name }) : undefined}
          aria-busy={state.pending || undefined}
          role="button"
          tabIndex={0}
          aria-roledescription="card"
          aria-label={card.title}
          className={classNames(
            "cursor-pointer rounded-lg outline-none",
            getSurfaceTriggerTokens(color).focusRing,
            size.cardPad,
            ctx.editable && !card.locked && "touch-manipulation",
          )}
          ref={bodyRef}
          {...rest}
          onPointerDown={(e) => {
            if (fromPortal(e)) return;
            onPointerDown?.(e);
          }}
          onClickCapture={(e) => {
            if (fromPortal(e)) return;
            onClickCapture?.(e);
          }}
          onClick={(e) => {
            if (fromPortal(e)) return;
            onClick?.(e);
            if (!e.defaultPrevented) onCardOpen?.(card);
          }}
          onKeyDown={(e) => {
            if (fromPortal(e)) return;
            onKeyDown?.(e);
            if (!e.defaultPrevented && e.key === "Enter") onCardOpen?.(card);
          }}
          onContextMenu={(e) => {
            if (fromPortal(e)) return;
            onContextMenu?.(e);
            if (!onCardContextMenu || e.defaultPrevented) return;
            e.preventDefault();
            onCardContextMenu({ card, column, lane, index, x: e.clientX, y: e.clientY, event: e });
          }}
        >
          {renderCard ? renderCard(card, state) : <TaskBoardCardBody card={card} />}
        </div>
        {ctx.mobile && onCardContextMenu && !state.held && !state.dragging && (
          // The touch twin of right-click, drawn only on the mobile rung (and
          // only where a menu exists to open). A sibling of the card body,
          // never a child: the press cannot open the card, arm a drag or
          // change selection, and the menu opens under the button's corner —
          // where a thumb just was, not where a pointer would have been.
          <button
            type="button"
            data-card-menu
            aria-label={ctx.text("cardMenu", { name: card.title })}
            tabIndex={ctx.tabStop === card.id ? 0 : -1}
            className={classNames(
              "absolute right-1 top-1 z-10 rounded p-1",
              ctx.surface.muted,
              getSurfaceTriggerTokens(color).hover,
              getSurfaceTriggerTokens(color).focusRing,
            )}
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              onCardContextMenu({ card, column, lane, index, x: r.left, y: r.bottom, event: e });
            }}
          >
            <Dots className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
        {actions && actions.length > 0 && <CardActions card={card} state={state} actions={actions} />}
        {state.held && heldTone && (
          <>
            <span className="sr-only">{ctx.text("held", { name: state.held.name })}</span>
            <span
              aria-hidden="true"
              className={classNames("absolute -top-2 right-2 rounded px-1.5 py-0.5 text-[10px] leading-none", held!.label)}
            >
              {state.held.name}
            </span>
          </>
        )}
        {state.notice && (
          <span
            role="status"
            data-card-notice
            className={classNames(
              "absolute -top-2 left-2 rounded px-1.5 py-0.5 text-[10px] leading-none",
              getTaskBoardPeerTokens(state.noticeColor ?? color).label,
            )}
          >
            {state.notice}
          </span>
        )}
        {hoverable && hoverHue === undefined && (
          // A card with no hue anywhere has no wash to paint with, so it
          // takes the kit's neutral veil — Panel's fallback, compositing
          // correctly over whatever surface the card is.
          <span
            aria-hidden="true"
            className={classNames(
              "pointer-events-none absolute inset-0 rounded-[inherit] bg-transparent transition-colors duration-200",
              SURFACE_NEUTRAL_HOVER.wash,
              SURFACE_NEUTRAL_HOVER.pressed,
            )}
          />
        )}
      </div>
    );
  },
);
TaskBoardCard.displayName = "TaskBoardCard";
