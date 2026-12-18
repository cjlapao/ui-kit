import { useState } from "react";
import { Button, Table } from "@cjlapao/ui-kit";
import type { TableColumn } from "@cjlapao/ui-kit";

type Row = {
  id: string;
  service: string;
  owner: string;
  region: string;
  channel: "stable" | "canary" | "beta";
  uptime: string;
};

const LEDGER: Row[] = [
  { id: "api-gateway", service: "api-gateway", owner: "platform", region: "eu-west", channel: "stable", uptime: "99.99%" },
  { id: "billing", service: "billing", owner: "payments", region: "eu-west", channel: "stable", uptime: "98.21%" },
  { id: "search", service: "search", owner: "discovery", region: "us-east", channel: "stable", uptime: "99.95%" },
  { id: "transcoder", service: "media-transcoder", owner: "growth", region: "us-east", channel: "beta", uptime: "97.4%" },
  { id: "sessions", service: "sessions", owner: "identity", region: "us-east", channel: "canary", uptime: "99.89%" },
  { id: "pricing", service: "pricing", owner: "catalog", region: "eu-west", channel: "canary", uptime: "98.9%" },
  { id: "migrations", service: "migrations", owner: "platform", region: "eu-west", channel: "beta", uptime: "95.2%" },
  { id: "queue-drain", service: "queue-drain", owner: "infra", region: "us-east", channel: "canary", uptime: "98.6%" },
];

const COLUMNS: TableColumn<Row>[] = [
  { id: "service", header: "Service", accessor: "service", sortable: true, groupable: true, hideable: false, minWidth: 180 },
  { id: "owner", header: "Owner", accessor: "owner", sortable: true, groupable: true },
  { id: "region", header: "Region", accessor: "region", groupable: true },
  { id: "channel", header: "Channel", accessor: "channel", groupable: true },
  {
    id: "uptime",
    header: "Uptime",
    accessor: "uptime",
    align: "right",
    sortable: true,
    groupable: false,
  },
  {
    id: "actions",
    header: "",
    isActionsColumn: true,
    align: "right",
    render: (row) => (
      <Button size="xs" variant="soft">
        Open {row.service}
      </Button>
    ),
  },
];

/**
 * Grouping has two modes and they are not interchangeable. `groupBy` fixes the
 * column: the rows are banded by owner and the reader gets no picker, which is
 * what a page with an opinion should do. `groupable` hands the choice over — the
 * picker appears in the bar, `defaultGroupBy` says where to start, and
 * `onGroupByChange` is where a page persists it. `showGroupHeader={false}` keeps
 * the ordering and drops the bands, leaving the sort as the only cue.
 */
export default function Grouping() {
  const [grouped, setGrouped] = useState<string | null>(null);

  return (
    <div className="flex flex-col gap-6">
      <Table
        columns={COLUMNS}
        data={LEDGER}
        rowKey={(row) => row.id}
        groupBy="owner"
        headerTitle="groupBy — the picker stays shut"
        density="compact"
      />
      <Table
        columns={COLUMNS}
        data={LEDGER}
        rowKey={(row) => row.id}
        groupable
        defaultGroupBy="channel"
        onGroupByChange={setGrouped}
        showColumnSelector
        userStickyColumns
        resizableColumns
        headerTitle="groupable — the reader picks"
        footer={
          <p className="text-xs text-neutral-500">
            {grouped ? `Grouped by ${grouped}.` : "Not grouped — pick one in the bar."}
          </p>
        }
      />
      <Table
        columns={COLUMNS}
        data={LEDGER}
        rowKey={(row) => row.id}
        groupBy="region"
        showGroupHeader={false}
        headerTitle="grouped, without the bands"
        density="compact"
      />
    </div>
  );
}
