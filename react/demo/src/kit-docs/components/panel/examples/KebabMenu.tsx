import { Panel, type MenuItem } from "@cjlapao/ui-kit";

/**
 * Four cards, four opinions about their top-right corner.
 *
 * `menu` is one object: the trigger is the fixed part — a `DotsVertical`
 * ghost IconButton, tone-coloured, sharing the title row — and everything
 * else is `Menu`'s own vocabulary. The popup takes `variant`, `tone`,
 * `size`, `padding` and `corner` independently of the card, so a card can
 * stay elevated while its menu goes tonal blue, and `triggerLabel` renames
 * the kebab for the reader (`More options` is the kit's own word, translated
 * through `kit.panel.moreOptions`).
 *
 * The rows answer to a hue of their own when `itemTone` says so: a row's
 * tone resolves `item.tone ?? itemTone ?? tone`, so the hover can wear
 * emerald while the surface underneath it wears blue — and any single row
 * still overrules both with its own `tone`.
 *
 * Rows arrive at `xs` — Panel's own compact set, supplied under `size` —
 * because a corner menu answers to a header's scale, not a sidebar's; the
 * dressed card's `size: "sm"` is the overrule doing its job.
 *
 * Disclosure is never re-implemented here: `Menu` clones the trigger with
 * `aria-haspopup`, `aria-expanded` and the click that opens it, the popup
 * hangs flush-right under the kebab, and a press on it never activates a
 * clickable card — the guard already reads it as a descendant control's. A
 * `disabled` card inerts the kebab with it; the skeleton omits it along with
 * the rest of the header.
 */

const ROWS: MenuItem[] = [
  { id: "edit", label: "Edit", icon: "Edit" },
  { id: "copy", label: "Copy", icon: "Copy" },
  { id: "divider", type: "separator" },
  { id: "remove", label: "Delete", icon: "Trash", danger: true },
];

export default function KebabMenu() {
  return (
    <div className="grid w-full gap-4 lg:grid-cols-2">
      <Panel
        title="Shares the title row"
        subtitle="menu — one object, the popup's whole vocabulary"
        description="The kebab is chrome: its press never activates the card, and disclosure — aria-haspopup, aria-expanded, Escape — belongs to Menu."
        menu={{ items: ROWS, onSelect: () => undefined }}
      >
        The heading and the kebab sit on one visual line: copy left, the
        three dots right, flush with the card&apos;s edge.
      </Panel>
      <Panel
        subtitle="No title to share a row with"
        description="Without a title the kebab rides the header's top-right on its own — and with no header at all, it still keeps the corner."
        menu={{ items: ROWS }}
      >
        Same prop, same corner; only the row it shares changes.
      </Panel>
      <Panel
        title="Dressed by its own knobs"
        menu={{
          items: ROWS,
          variant: "tonal",
          tone: "blue",
          itemTone: "emerald",
          size: "sm",
          padding: "sm",
          corner: "rounded-lg",
          triggerLabel: "Card actions",
        }}
      >
        `variant`, `tone`, `size`, `padding` and `corner` speak for the popup,
        not the card — this one stays elevated while its menu goes tonal blue.
        `itemTone` speaks for the rows alone: the surface is blue, the hover
        is emerald.
      </Panel>
      <Panel title="Inert with the card" menu={{ items: ROWS }} disabled>
        A disabled card inerts its kebab too — there is no opening a menu from
        a card that refuses every press.
      </Panel>
    </div>
  );
}
