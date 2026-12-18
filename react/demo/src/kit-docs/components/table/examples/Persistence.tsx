import { useState } from "react";
import { Button, Panel, Table } from "@cjlapao/ui-kit";
import type { TableColumn, TableSettings, TableStorageAdapter } from "@cjlapao/ui-kit";

type Row = { id: string; service: string; owner: string; region: string; uptime: number };

const LEDGER: Row[] = [
  { id: "api-gateway", service: "api-gateway", owner: "platform", region: "eu-west", uptime: 99.99 },
  { id: "billing", service: "billing", owner: "payments", region: "eu-west", uptime: 98.21 },
  { id: "search", service: "search", owner: "discovery", region: "us-east", uptime: 99.95 },
  { id: "sessions", service: "sessions", owner: "identity", region: "us-east", uptime: 99.89 },
  { id: "pricing", service: "pricing", owner: "catalog", region: "eu-west", uptime: 98.9 },
];

const COLUMNS: TableColumn<Row>[] = [
  { id: "service", header: "Service", accessor: "service", sortable: true, groupable: true },
  { id: "owner", header: "Owner", accessor: "owner", groupable: true },
  { id: "region", header: "Region", accessor: "region", groupable: true },
  {
    id: "uptime",
    header: "Uptime",
    accessor: "uptime",
    align: "right",
    sortable: true,
    render: (row) => `${row.uptime.toFixed(2)}%`,
  },
];

/* A storage adapter that keeps its entries in memory, so the page can show exactly
 * what the table would have put in localStorage — and Forget can take it away. */
const CACHE = new Map<string, string>();
const STORAGE_KEY = "fleet-ledger";
const STORAGE_PREFIX = "docs";
const COMPOSED_KEY = `${STORAGE_PREFIX}:${STORAGE_KEY}`;

/**
 * With a `storageKey` the table remembers what the reader configured: which columns
 * are hidden, their widths, the active view, the grouping and the pins. It reads the
 * snapshot once on mount and writes after every change, under `{prefix}:{key}`. Hand
 * it an explicit `tableSettings` and that wins on mount — the built-in storage is the
 * fallback, not the boss. Without a key the table stores nothing at all.
 */
export default function Persistence() {
  const [writes, setWrites] = useState(0);
  const [epoch, setEpoch] = useState(0);
  const [last, setLast] = useState<TableSettings | null>(null);

  const storage: TableStorageAdapter = {
    getItem: (key) => CACHE.get(key) ?? null,
    setItem: (key, value) => {
      CACHE.set(key, value);
      setWrites((count) => count + 1);
    },
    removeItem: (key) => {
      CACHE.delete(key);
      setWrites((count) => count + 1);
    },
  };

  const entries = Array.from(CACHE.entries());

  return (
    <div className="flex flex-col gap-4">
      <Table
        key={epoch}
        columns={COLUMNS}
        data={LEDGER}
        rowKey={(row) => row.id}
        storageKey={STORAGE_KEY}
        storagePrefix={STORAGE_PREFIX}
        storage={storage}
        onTableSettingsChange={setLast}
        showColumnSelector
        groupable
        userStickyColumns
        resizableColumns
        panelItem={(row) => (
          <Panel variant="outlined" padding="sm">
            <p className="text-sm font-medium">{row.service}</p>
            <p className="text-xs text-neutral-500">
              {row.owner} · {row.region} · {row.uptime}%
            </p>
          </Panel>
        )}
        panelMinItemWidth={240}
        panelGap={12}
        headerTitle="hide a column, drag a width, group, pin, switch view"
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            storage.removeItem(COMPOSED_KEY);
            setLast(null);
            setEpoch((step) => step + 1);
          }}
        >
          Forget what it remembered
        </Button>
        <p className="text-xs text-neutral-500">
          {writes} write{writes === 1 ? "" : "s"} to {COMPOSED_KEY}; the snapshot the table last
          reported is {last ? JSON.stringify(last) : "nothing yet"}.
        </p>
      </div>
      {entries.length > 0 ? (
        <pre className="overflow-x-auto rounded-lg bg-neutral-100 p-3 text-xs dark:bg-neutral-900">
          {entries.map(([name, value]) => `${name} = ${value}`).join("\n")}
        </pre>
      ) : (
        <p className="text-xs text-neutral-500">The adapter is holding nothing.</p>
      )}
    </div>
  );
}
