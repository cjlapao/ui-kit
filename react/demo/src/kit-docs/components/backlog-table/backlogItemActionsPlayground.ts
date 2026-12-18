import type { BacklogItemAction, BacklogTableProps } from "@cjlapao/ui-kit";
import type { PlaygroundField, PlaygroundState } from "../../shared/playground/schema";
import { buttonSizeOptions, buttonVariantOptions, iconButtonRoundedOptions, trueColorOptions } from "../../shared/options";

type Option = { label: string; value: string };
const auto = (values: readonly Option[]) => [{ label: "Default", value: "auto" }, ...values.filter(value => value.value !== "auto")];

const PREFIX = "action_";
const fields: PlaygroundField[] = [];
const choice = (id: string, label: string, value: string, choices: readonly Option[]) => fields.push({ id: `${PREFIX}${id}`, label, group: "itemActions", kind: "choice", default: value, options: [...choices], control: "select", prop: null, when: state => state.showItemActions !== false });
choice("size", "Button size", "xs", buttonSizeOptions);
choice("variant", "Button variant", "ghost", buttonVariantOptions);
choice("color", "Icon colour", "auto", auto(trueColorOptions));
choice("rounded", "Corner", "auto", auto(iconButtonRoundedOptions));
choice("count", "Actions per row", "2", [{ label: "One", value: "1" }, { label: "Two", value: "2" }, { label: "Three", value: "3" }]);
export const backlogItemActionsFields = fields;

/**
 * The actions one row exposes. The third names its own `tone`, so the cluster
 * shows both rules at once: the colour below comes from the row, this one does not.
 */
const ACTIONS: BacklogItemAction[] = [
  { id: "reassign", label: "Reassign", icon: "Users" },
  { id: "schedule", label: "Schedule", icon: "Calendar" },
  { id: "follow", label: "Follow", icon: "Star", tone: "amber" },
];

export function backlogItemActions(state: PlaygroundState): BacklogItemAction[] {
  if (state.showItemActions === false) return [];
  const count = Number(state[`${PREFIX}count`] ?? 2);
  return ACTIONS.slice(0, Math.max(1, Math.min(ACTIONS.length, Number.isFinite(count) ? count : 2)));
}

export function backlogItemActionProps(state: PlaygroundState): NonNullable<BacklogTableProps["itemActionProps"]> {
  const props: Record<string, unknown> = {};
  for (const field of fields) {
    if (!field.id.startsWith(PREFIX) || field.id === `${PREFIX}count`) continue;
    const value = state[field.id];
    if (value !== undefined && value !== field.default) props[field.id.slice(PREFIX.length)] = value;
  }
  return props as NonNullable<BacklogTableProps["itemActionProps"]>;
}
