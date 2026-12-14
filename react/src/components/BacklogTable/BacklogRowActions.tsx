import classNames from "classnames";
import IconButton, { type IconButtonProps } from "../IconButton";
import Menu, { type MenuItem, type MenuProps } from "../Menu";
import type { TrueColor } from "../../theme";
import type { BacklogItem, BacklogItemAction } from "./model";

/** Menu presentation overrides. The backlog owns the rows, the trigger and the open state. */
export type BacklogRowMenuProps = Omit<MenuProps, "items" | "trigger" | "anchorRef" | "open" | "defaultOpen" | "popup">;

/** Props of the row's right-hand cluster; every one of them describes that edge and nothing else. */
export interface BacklogRowActionsProps {
  /** The row's work item, used to name each control. */
  item: BacklogItem;
  /** Colour an action inherits when it does not name its own tone. */
  controlColor: TrueColor;
  /** Quick actions in render order. Empty, and only the kebab is left. */
  actions?: BacklogItemAction[];
  /** Defaults every action's IconButton shares, spread before the action's own props. */
  itemActionProps?: Omit<IconButtonProps, "icon" | "onClick" | "aria-label" | "tooltip">;
  /** Report a chosen action together with the row it came from. */
  onActionSelect?: (action: BacklogItemAction, item: BacklogItem) => void;
  /** Render the kebab at all. A kebab with no rows is still a kebab. */
  showMenu?: boolean;
  /** The kebab's rows. */
  menuItems?: MenuItem[];
  /** Kebab menu overrides; `onOpenChange` and `onSelect` arrive already composed. */
  menuProps?: BacklogRowMenuProps;
  /** Whether this row's kebab is open — it holds its own visibility while it is. */
  menuOpen?: boolean;
}

// The row owns the `group/backlog-row` name; these are what make the right edge
// appear with it, on pointer and on keyboard alike.
const REVEAL = "transition-opacity group-hover/backlog-row:opacity-100 group-focus-within/backlog-row:opacity-100";

/**
 * The cluster at the right end of a backlog row: the quick actions a user
 * reaches for on most items, then the kebab holding everything else.
 *
 * Two rules hold it together. One element owns the auto margin, because two
 * auto margins on siblings split a wide row's leftover width between them and
 * strand the actions in the middle of it. And each group carries its own reveal
 * rather than sharing one on the wrapper: opacity on an ancestor multiplies, so
 * a group pinned visible by an open menu cannot sit beneath a group the pointer
 * has to reveal — a child can never escape the parent hiding it.
 */
export default function BacklogRowActions({ item, controlColor, actions, itemActionProps, onActionSelect, showMenu, menuItems, menuProps, menuOpen }: BacklogRowActionsProps) {
  if (!actions?.length && !showMenu) return null;
  return <div className="ml-auto flex shrink-0 items-center gap-1">
    {!!actions?.length && <div data-backlog-item-actions={item.id} className={classNames("flex shrink-0 items-center gap-1", REVEAL, "opacity-0")}>
      {actions.map(action => <IconButton key={action.id} type="button" icon={action.icon} variant="ghost" size="xs" color={action.tone ?? controlColor} tooltip={action.label} aria-label={`${action.label} for ${item.title}`} disabled={action.disabled} onClick={() => onActionSelect?.(action, item)} {...itemActionProps} {...action.triggerProps} />)}
    </div>}
    {showMenu && <div data-backlog-item-menu className={classNames("shrink-0", REVEAL, menuOpen ? "opacity-100" : "opacity-0")}>
      <Menu trigger={<IconButton icon="DotsVertical" variant="ghost" color={controlColor} size="xs" aria-label={`More options for ${item.title}`} />} placement="bottom" align="end" size="xs" padding="xs" itemPadding="xs" {...menuProps} items={menuItems ?? []} open={!!menuOpen} />
    </div>}
  </div>;
}
