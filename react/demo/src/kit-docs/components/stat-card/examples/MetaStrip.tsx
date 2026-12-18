import { StatCard } from "@cjlapao/ui-kit";

/**
 * The strip at the bottom of a card is two props with one job each. `meta` is a
 * list of short items, each a string and an optional glyph, laid out in a
 * wrapping row; `footer` is free-form content underneath it, so anything that
 * isn't a caption — a link, a legend, a sparkline — has a home without
 * inventing a prop for it. Both sit under a hairline, and both are dropped
 * while the card is reporting an error.
 *
 * `square` is the one for a grid of tiles: the height follows the width, so a
 * short card in a wide column stays a square rather than a banner.
 */
export default function MetaStrip() {
  return (
    <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-3">
      <StatCard
        label="Environments"
        value="7"
        tone="emerald"
        icon="Globe"
        meta={[
          { text: "3 regions", icon: "Globe" },
          { text: "14 services", icon: "Database" },
        ]}
        footer={<span className="text-xs opacity-60">Updated just now</span>}
      />
      <StatCard
        label="Storage"
        value="1.4 TB"
        tone="violet"
        meta={[{ text: "across 3 buckets" }]}
        footer={
          <a
            className="text-xs font-medium text-violet-600 hover:underline dark:text-violet-400"
            href="#buckets"
          >
            Open the bucket list
          </a>
        }
      />
      <StatCard
        label="Seats"
        value="24"
        tone="amber"
        square
        decoration="shapes"
        subtitle="of 40 licensed"
        meta={[{ text: "6 invited today", icon: "Send" }]}
      />
    </div>
  );
}
