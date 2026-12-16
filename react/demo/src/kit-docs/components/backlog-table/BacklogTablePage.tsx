import { PageHeader } from "../../shared/PageHeader";
import { A11ySection, A11yTopic, PropsTable } from "../../shared/A11ySections";
import { BacklogTablePlayground } from "./BacklogTablePlayground";

export default function BacklogTablePage() {
  return <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader name="Backlog Table" description="A configurable hierarchy of work items with table columns and schema-checked drag and drop." />
    <BacklogTablePlayground />
    <A11ySection>
      <A11yTopic title="Keyboard and screen reader">
        <p>Each move handle is a button. Space or Enter picks up the item, Up and Down choose a valid drop position, Space or Enter drops, and Escape cancels. A live region announces each destination. Item previews open after hovering or focusing the title; Escape closes them. When onItemClick is supplied, clicking a row or activating its title button invokes the callback. Row controls continue to work independently.</p>
        <p>A row's quick actions and kebab are hidden until the row is hovered or holds focus, and they reveal together: tabbing to the first control brings out the rest of the cluster, so nothing is reachable by keyboard only to be invisible. Each is a real button, so activating it never activates the row behind it, and each is named for its item — "Reassign for Customer onboarding" rather than "Reassign" — because a row's worth of identically named buttons is otherwise indistinguishable to a screen reader.</p>
        <p>While <code>loading</code> shows the skeleton, the whole interior — header band, column headers, every row — is replaced by bars shaped like this table, and the region carries <code>aria-busy</code>. The placeholder is <code>aria-hidden</code>: it is decoration, so a screen reader should hear a busy region rather than a hundred bars. The filter bar goes with it, because its chips, facets and result count are all derived from the data still in flight. Choose <code>loaderType="spinner"</code> or <code>"progress"</code> for a refresh that must not pull the reader's rows away; those keep the table on screen under an overlay, and <code>loadingMessage</code> is what gets announced.</p>
      </A11yTopic>
    </A11ySection>
    <section className="flex flex-col gap-5"><h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">API</h2>
      <PropsTable props={[
        { name: "items", type: "BacklogItem[]", description: "Nested items with globally unique IDs, owned by the consumer." },
        { name: "schema", type: "BacklogSchema", description: "Allowed root types and allowed child types for each type." },
        { name: "schema.types[type].icon", type: "string | ReactElement", description: "Registry icon name, IconProvider name, or element displayed in the type badge; omit for a plain colored badge." },
        { name: "item.popover", type: "ReactNode", description: "Optional content opened from that item's title. Items without content remain plain text." },
        { name: "renderItemPopover", type: "(item: BacklogItem) => ReactNode", description: "Render content dynamically for each item; takes precedence over item.popover." },
        { name: "showItemType", type: "boolean", default: "false", description: "Show the item type label beside its title." },
        { name: "showItemMenu", type: "boolean", default: "false", description: "Show a menu button on row hover or keyboard focus." },
        { name: "itemMenuProps", type: "BacklogItemMenuProps", description: "Override the item menu presentation and callbacks. Size, menu padding, and item padding default to xs; the backlog owns the trigger, items, and open state." },
        { name: "getItemMenu / onItemMenuSelect", type: "(item) => MenuItem[] / (action, item) => void", description: "Supply menu actions per work item and handle the selected action." },
        { name: "getItemActions / onItemActionSelect", type: "(item) => BacklogItemAction[] / (action, item) => void", description: "Offer the few actions a reader reaches for directly, beside the kebab, and handle the chosen one with its item. An empty list renders no cluster at all, and activating an action does not activate the row." },
        { name: "action.triggerProps / itemActionProps", type: "IconButtonProps", description: "Present one action, or every action at once. The action's own props win, and the backlog owns the type, ghost variant, reveal and accessible name." },
        { name: "item.priority", type: '"urgent" | "high" | "medium" | "low" | "none"', description: "Rung on the kit's fixed scale, shown as a badge in the tone that rung owns. Omit it, or set \"none\", to render a dash instead of a badge that says nothing." },
        { name: "showItemIds", type: "boolean", default: "false", description: "Show item IDs beside their type labels." },
        { name: "showTypeIcons / showItemPopovers", type: "boolean", default: "true", description: "Show configured type icons and enable item popovers independently." },
        { name: "popoverDelay / popoverPlacement", type: "number / Popover placement", default: '1000 / "auto"', description: "Delay in milliseconds before hover or focus opens a preview, and its preferred placement." },
        { name: "onItemClick", type: "(item: BacklogItem) => void", description: "Handle row clicks and keyboard activation of the item title independently of the hover preview." },
        { name: "onItemsChange", type: "(items, move) => void", description: "Enables dragging; receives the new hierarchy and destination parent and index." },
        { name: "defaultExpandedIds", type: "string[]", description: "Initially expanded branches." },
        { name: "title / subtitle", type: "string", description: "Text in the table header." },
        { name: "showTitle / showSubtitle", type: "boolean", default: "true", description: "Show each header text independently." },
        { name: "showSearch / showFilter / showColumnSelector", type: "boolean", default: "true", description: "Show the search control, the state, priority and assignee filters, or column selector in the filter bar. The result count excludes ancestor rows shown for context." },
        { name: "Priority and Iteration columns", type: "BacklogColumnId", description: 'Both ship hidden, in DEFAULT_HIDDEN_COLUMNS, because reading them is the exception and the item column is what needs the width. Readers bring them back from the column selector, which keeps its order and its resizing.' },
        { name: "filterBarProps", type: "BacklogFilterBarProps", description: "Configure the embedded FilterBar, including search, appearance, actions, slots, loading and controlled values. Its result count is off by default; set showResultCount to true to show it. Search and filter callbacks run alongside backlog filtering. Built-in filter values use state names, priority rungs in the form urgent or none, and assignee values in the form name:<name> or unassigned. Items without a priority count as none. Additional filter categories report through onChange for the consumer to apply." },
        { name: "fullHeight", type: "boolean", default: "false", description: "Fill a parent with a defined height and scroll the table viewport within it." },
        { name: "loading", type: "boolean", default: "false", description: 'Fetch the backlog. Under the default loader the entire interior — header band, column headers and rows — becomes a placeholder shaped like this table, hierarchy included: the filter bar\'s chips, facets and result count all come from the data in flight, so leaving it live would offer controls whose numbers are about to be wrong. With "spinner" or "progress" the current rows stay on screen under an overlay, which is what a refresh is for. Loading outranks the empty state — a card reading "No work items found" while it is still fetching is worse than one reading nothing. filterBarProps.loading means something narrower, that the facets themselves are fetching, and is untouched; set both and the skeleton wins because the filter bar is not rendered at all.' },
        { name: "loaderType", type: '"spinner" | "progress" | "skeleton"', default: '"skeleton"', description: 'How loading is shown, matching Panel and Table: pulsing bars shaped like the backlog, or an overlay over the rows that are still on screen.' },
        { name: "loaderProgress", type: "number", description: 'Determinate value for loaderType="progress", 0–100.' },
        { name: "loadingMessage", type: "string", description: "Announced while loading. The skeleton says nothing: it is aria-hidden decoration, and the busy flag on the region is the announcement." },
        { name: "skeletonRows", type: "number", default: "6", description: "Rows the placeholder draws. The pattern cycles a parent, two children, a parent, a child and a parent, so even a flat backlog reads as a tree; six is what a card of table height holds without scrolling." },
        { name: "variant / density / tone / color / corner", type: "Surface and density props", description: "Use the kit's shared surface and density scales." },
        { name: "striped / bordered / noBorders / hoverable / stickyHeader / resizableColumns", type: "boolean", description: "Configure the backlog table's rows, header and column resizing." },
      ]} />
    </section>
  </div>;
}
