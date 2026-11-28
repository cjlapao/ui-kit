import { useState } from "react";
import { Table } from "@cjlapao/ui-kit";
import type { TableColumn, TableInfiniteScrollState, TablePaginationState } from "@cjlapao/ui-kit";

type Row = { id: string; service: string; owner: string; region: string; uptime: string };

const LEDGER: Row[] = [
  { id: "api-gateway", service: "api-gateway", owner: "platform", region: "eu-west", uptime: "99.99%" },
  { id: "billing", service: "billing", owner: "payments", region: "eu-west", uptime: "98.21%" },
  { id: "search", service: "search", owner: "discovery", region: "us-east", uptime: "99.95%" },
  { id: "notifications", service: "notifications", owner: "comms", region: "us-east", uptime: "99.87%" },
  { id: "auth", service: "auth", owner: "identity", region: "eu-west", uptime: "100%" },
  { id: "ledger", service: "ledger", owner: "payments", region: "eu-west", uptime: "99.98%" },
  { id: "transcoder", service: "media-transcoder", owner: "growth", region: "us-east", uptime: "97.4%" },
  { id: "webhooks", service: "webhooks", owner: "comms", region: "us-east", uptime: "99.91%" },
  { id: "metrics", service: "metrics", owner: "platform", region: "eu-west", uptime: "99.93%" },
  { id: "audit-log", service: "audit-log", owner: "identity", region: "eu-west", uptime: "99.97%" },
  { id: "sessions", service: "sessions", owner: "identity", region: "us-east", uptime: "99.89%" },
  { id: "exports", service: "exports", owner: "payments", region: "ap-south", uptime: "96.5%" },
];

const SECOND_PAGE: Row[] = [
  { id: "rate-limiter", service: "rate-limiter", owner: "infra", region: "eu-west", uptime: "99.98%" },
  { id: "consent", service: "consent", owner: "identity", region: "eu-west", uptime: "99.99%" },
  { id: "invoices", service: "invoices", owner: "payments", region: "ap-south", uptime: "99.88%" },
];

const COLUMNS: TableColumn<Row>[] = [
  { id: "service", header: "Service", accessor: "service", sortable: true },
  { id: "owner", header: "Owner", accessor: "owner", sortable: true },
  { id: "region", header: "Region", accessor: "region" },
  {
    id: "uptime",
    header: "Uptime",
    accessor: "uptime",
    align: "right",
    sortable: true,
  },
];

/**
 * Two ways of keeping a long table short. Paging is fully controlled: the footer's
 * readout, page-size select and Previous / Next all read the state the page holds,
 * so the numbers can never disagree with the rows on screen. Appending is a request
 * contract instead — `hasMore` plus `onLoadMore` — and the footer near the body
 * bottom asks for the next page before the reader reaches it. Its end marker waits
 * until the rows actually overflow the body, so a table that fits simply ends.
 */
export default function Paging() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [rows, setRows] = useState<Row[]>(LEDGER.slice(0, 6));
  const [attempts, setAttempts] = useState(0);

  const pagination: TablePaginationState = {
    page,
    pageSize,
    total: LEDGER.length,
    onPageChange: setPage,
    onPageSizeChange: (size) => {
      setPageSize(size);
      setPage(1);
    },
  };

  const infiniteScroll: TableInfiniteScrollState = {
    hasMore: rows.length < LEDGER.length + SECOND_PAGE.length,
    onLoadMore: async () => {
      // One failed page on purpose: the region then reads "Could not load more
      // items." with a Try again beside it, and the retry succeeds.
      if (attempts === 0) {
        setAttempts(1);
        throw new Error("deploy-ledger is unavailable");
      }
      const next = LEDGER.concat(SECOND_PAGE).slice(rows.length, rows.length + 6);
      setRows((current) => current.concat(next));
    },
    rootMargin: 240,
  };

  return (
    <div className="flex flex-col gap-6">
      <Table
        columns={COLUMNS}
        data={LEDGER.slice((page - 1) * pageSize, page * pageSize)}
        rowKey={(row) => row.id}
        pagination={pagination}
        maxHeight={360}
        headerTitle="Paged by the page"
      />
      <Table
        columns={COLUMNS}
        data={rows}
        rowKey={(row) => row.id}
        infiniteScroll={infiniteScroll}
        maxHeight={280}
        headerTitle="Appended as the bottom nears"
      />
    </div>
  );
}
