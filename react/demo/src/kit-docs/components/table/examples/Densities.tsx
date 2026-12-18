import { Table } from "@cjlapao/ui-kit";
import type { TableColumn, TableDensity } from "@cjlapao/ui-kit";

type Row = { id: string; service: string; owner: string; uptime: string };

const ROWS: Row[] = [
  { id: "api-gateway", service: "api-gateway", owner: "platform", uptime: "99.99%" },
  { id: "billing", service: "billing", owner: "payments", uptime: "98.21%" },
  { id: "search", service: "search", owner: "discovery", uptime: "99.95%" },
  { id: "auth", service: "auth", owner: "identity", uptime: "100%" },
];

const COLUMNS: TableColumn<Row>[] = [
  { id: "service", header: "Service", accessor: "service" },
  { id: "owner", header: "Owner", accessor: "owner" },
  {
    id: "uptime",
    header: "Uptime",
    accessor: "uptime",
    align: "right",
  },
];

const DENSITIES: TableDensity[] = ["default", "compact", "minimal"];

/**
 * Density is the row padding alone — three steps, and the surface never moves, so
 * compact on an outlined card reads the same as compact on a glass one. The rules
 * are separate dials: `bordered` draws the grid, `noBorders` takes every internal
 * rule away, `striped` bands alternate rows in the table's own tone.
 */
export default function Densities() {
  return (
    <div className="flex flex-col gap-4">
      {DENSITIES.map((density) => (
        <Table
          key={density}
          columns={COLUMNS}
          data={ROWS}
          rowKey={(row) => row.id}
          density={density}
          bordered={density !== "minimal"}
          headerTitle={density}
        />
      ))}
      <Table
        columns={COLUMNS}
        data={ROWS}
        rowKey={(row) => row.id}
        density="compact"
        striped
        noBorders
        tone="teal"
        headerTitle="striped in the table's tone, no internal rules"
      />
      <Table
        columns={COLUMNS}
        data={ROWS}
        rowKey={(row) => row.id}
        density="compact"
        hoverable={false}
        headerTitle="hoverable off — the row stays put under the pointer"
      />
    </div>
  );
}
