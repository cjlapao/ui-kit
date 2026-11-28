import { Table } from "@cjlapao/ui-kit";
import type { TableColumn } from "@cjlapao/ui-kit";

type Row = { id: string; metric: string; count: number };

const ROWS: Row[] = [
  { id: "builds", metric: "Builds", count: 1284 },
  { id: "deploys", metric: "Deployments", count: 312 },
  { id: "rollbacks", metric: "Rollbacks", count: 9 },
];

const COLUMNS: TableColumn<Row>[] = [
  { id: "metric", header: "Metric", accessor: "metric" },
  {
    id: "count",
    header: "Count",
    accessor: "count",
    align: "right",
    render: (row) => row.count.toLocaleString("en-US"),
  },
];

const SURFACES = ["outlined", "elevated", "subtle", "tonal", "glass", "liquid-glass"] as const;

/**
 * The table's card is the shared panel surface, so the treatments a Panel takes are
 * the treatments a table takes — and `tone` washes the header band, the zebra, the
 * hover and the chosen row in one go. A tone-less table tints nothing but its
 * controls, which is why it is the shipped default; `color` is the dial for those.
 */
export default function Surfaces() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {SURFACES.map((variant) => (
        <Table
          key={variant}
          columns={COLUMNS}
          data={ROWS}
          rowKey={(row) => row.id}
          variant={variant}
          density="compact"
          headerTitle={variant}
        />
      ))}
      <Table
        columns={COLUMNS}
        data={ROWS}
        rowKey={(row) => row.id}
        variant="tonal"
        tone="emerald"
        color="amber"
        striped
        headerTitle="emerald card, amber controls"
      />
      <Table
        columns={COLUMNS}
        data={ROWS}
        rowKey={(row) => row.id}
        variant="tonal"
        tone="slate"
        raisedSurface
        bordered
        headerTitle="raised off a matching page, grid drawn"
      />
    </div>
  );
}
