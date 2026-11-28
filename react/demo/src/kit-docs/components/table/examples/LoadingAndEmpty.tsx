import { Table } from "@cjlapao/ui-kit";
import type { TableColumn } from "@cjlapao/ui-kit";

type Row = { id: string; service: string; owner: string; uptime: string };

const LEDGER: Row[] = [
  { id: "api-gateway", service: "api-gateway", owner: "platform", uptime: "99.99%" },
  { id: "billing", service: "billing", owner: "payments", uptime: "98.21%" },
  { id: "search", service: "search", owner: "discovery", uptime: "99.95%" },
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

/**
 * Three loading treatments, one empty state of the kit's and one of the page's.
 * The spinner and the progress bar are pinned over the body while its rows stay
 * there underneath, scrolling; the skeleton takes the rows away and puts pulsing
 * placeholders in their place. All three mark the body region `aria-busy`, and
 * `loadingMessage` is what names the overlay out loud — without it there is a
 * busy region and no words. An empty table says so in the kit's own localized
 * line until a page hands it something better.
 */
export default function LoadingAndEmpty() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Table
        columns={COLUMNS}
        data={LEDGER}
        rowKey={(row) => row.id}
        loading
        loadingMessage="Reading the deploy ledger"
        headerTitle="spinner over the rows"
      />
      <Table
        columns={COLUMNS}
        data={LEDGER}
        rowKey={(row) => row.id}
        loading
        loaderType="progress"
        loaderProgress={45}
        loadingMessage="Restoring 45% of the ledger"
        headerTitle="progress, reporting 45"
      />
      <Table
        columns={COLUMNS}
        data={LEDGER}
        rowKey={(row) => row.id}
        loading
        loaderType="skeleton"
        skeletonRows={4}
        headerTitle="skeleton in place of the rows"
      />
      <Table
        columns={COLUMNS}
        data={[]}
        rowKey={(row) => row.id}
        headerTitle="empty, in the kit's words"
      />
      <Table
        columns={COLUMNS}
        data={[]}
        rowKey={(row) => row.id}
        emptyState={
          <span className="text-sm text-neutral-500">
            No service is reporting yet. The ledger fills in on the first deploy.
          </span>
        }
        headerTitle="empty, in the page's words"
      />
    </div>
  );
}
