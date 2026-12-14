import { useState } from "react";
import { FilterBar, type FilterBarValue } from "@cjlapao/ui-kit";

const devices = [
  { name: "MacBook Pro", status: "online" },
  { name: "Build server", status: "offline" },
  { name: "Design workstation", status: "online" },
];

const FILTERS = [{
  id: "status", label: "Status", options: [
    { value: "online", label: "Online", count: 2 },
    { value: "offline", label: "Offline", count: 1 },
  ],
}];

/**
 * The container, drawn. A promise about width cannot be read off a bar sitting
 * in a box you cannot see: the dashed edge is the width the bar was *offered*,
 * and everything inside it is the width the bar decided to take.
 */
const FRAME = "rounded-lg border border-dashed border-neutral-300 p-3 dark:border-neutral-700";
const NOTE = "mb-2 text-xs text-neutral-400";

const matches = (query: string, filters: FilterBarValue) => devices.filter(device =>
  device.name.toLowerCase().includes(query.toLowerCase()) &&
  (!filters.status?.length || filters.status.includes(device.status)),
);

export default function CompactFootprint() {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<FilterBarValue>({});
  const results = matches(query, filters);

  return <div className="w-full space-y-4">
    <div className={FRAME}>
      <p className={NOTE}>
        34rem — 544px — offered, nothing applied: the bar takes 345px of it. Press Search, add a chip: it buys width only when it has something to spend it on.
      </p>
      <div className="w-[34rem] max-w-full">
        <FilterBar
          fullWidth={false}
          searchProps={{ onSearch: setQuery, debounceMs: 300, placeholder: "Search devices" }}
          filters={FILTERS}
          value={filters}
          onChange={setFilters}
          filteredCount={results.length}
          totalCount={devices.length}
          itemLabel="devices"
        />
      </div>
    </div>

    <div className={FRAME}>
      <p className={NOTE}>
        And where the page puts it: a container that right-aligns its contents. A bar that hugs its content can be placed; a bar that fills its container can only be stretched.
      </p>
      <div className="flex justify-end">
        <FilterBar
          fullWidth={false}
          searchProps={{ onSearch: () => {}, placeholder: "Search devices" }}
          filters={FILTERS}
          defaultValue={{ status: ["online"] }}
          filteredCount={2}
          totalCount={devices.length}
          itemLabel="devices"
        />
      </div>
    </div>
  </div>;
}
