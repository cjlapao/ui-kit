import { PageHeader } from "../../shared/PageHeader";
import { A11ySection, A11yTopic, PropsTable } from "../../shared/A11ySections";
import { BacklogTablePlayground } from "./BacklogTablePlayground";

export default function BacklogTablePage() {
  return <div className="mx-auto flex w-full max-w-(--docs-page-max) flex-col gap-8 px-4 py-8 sm:px-8">
    <PageHeader name="Backlog Table" description="A configurable hierarchy of work items with table columns and schema-checked drag and drop." />
    <BacklogTablePlayground />
    <A11ySection>
      <A11yTopic title="Keyboard and screen reader">
        <p>Each move handle is a button. Space or Enter picks up the item, Up and Down choose a valid drop position, Space or Enter drops, and Escape cancels. A live region announces each destination. Item previews open after hovering or focusing the title; Escape closes them. When onItemClick is supplied, the title is also a button that activates that callback.</p>
      </A11yTopic>
    </A11ySection>
    <section className="flex flex-col gap-5"><h2 className="text-xs font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">API</h2>
      <PropsTable props={[
        { name: "items", type: "BacklogItem[]", description: "Nested items with globally unique IDs, owned by the consumer." },
        { name: "schema", type: "BacklogSchema", description: "Allowed root types and allowed child types for each type." },
        { name: "schema.types[type].icon", type: "string | ReactElement", description: "Registry icon name, IconProvider name, or element displayed in the type badge; omit for a plain colored badge." },
        { name: "item.popover", type: "ReactNode", description: "Optional content opened from that item's title. Items without content remain plain text." },
        { name: "renderItemPopover", type: "(item: BacklogItem) => ReactNode", description: "Render content dynamically for each item; takes precedence over item.popover." },
        { name: "showTypeIcons / showItemPopovers", type: "boolean", default: "true", description: "Show configured type icons and enable item popovers independently." },
        { name: "popoverDelay / popoverPlacement", type: "number / Popover placement", default: '1000 / "auto"', description: "Delay in milliseconds before hover or focus opens a preview, and its preferred placement." },
        { name: "onItemClick", type: "(item: BacklogItem) => void", description: "Handle item title activation independently of the hover preview." },
        { name: "onItemsChange", type: "(items, move) => void", description: "Enables dragging; receives the new hierarchy and destination parent and index." },
        { name: "defaultExpandedIds", type: "string[]", description: "Initially expanded branches." },
        { name: "title / subtitle", type: "string", description: "Text in the table header." },
        { name: "showTitle / showSubtitle", type: "boolean", default: "true", description: "Show each header text independently." },
        { name: "showSearch / showFilter / showColumnSelector", type: "boolean", default: "true", description: "Show the corresponding toolbar control." },
        { name: "variant / density / tone / color / corner", type: "Table surface and density props", description: "Use the shared Table appearance controls." },
        { name: "striped / bordered / noBorders / hoverable / stickyHeader / resizableColumns", type: "boolean", description: "Configure row and column presentation using the shared Table behavior." },
      ]} />
    </section>
  </div>;
}
