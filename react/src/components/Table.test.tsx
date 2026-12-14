import React from "react";
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Table from "./Table";
import type { TableColumn } from "./Table";
import {
  buildTableStorageKey,
  createSafeLocalStorage,
  decodeStoredSettings,
  encodeStoredSettings,
  TABLE_SETTINGS_STORAGE_VERSION,
  TABLE_STORAGE_DEFAULT_PREFIX,
  type TableStorageAdapter,
} from "../utils/tableStorage";
import type { TableSettings } from "../types/TableSettings";
import { TRUE_COLORS, NEUTRAL_TONES } from "../theme";
import { I18nProvider } from "../i18n";

type Row = { id: number; name: string; role: string; age: number };

const rows: Row[] = [
  { id: 1, name: "Zoe", role: "Admin", age: 34 },
  { id: 2, name: "Ava", role: "Admin", age: 29 },
  { id: 3, name: "Leo", role: "Editor", age: 41 },
  { id: 4, name: "Max", role: "Editor", age: 25 },
];

const baseColumns: TableColumn<Row>[] = [
  { id: "name", header: "Name", accessor: "name", sortable: true },
  { id: "role", header: "Role", accessor: "role", sortable: true },
  { id: "age", header: "Age", accessor: "age" },
];

/** In-memory TableStorageAdapter with a peekable map. */
function memoryStorage(): TableStorageAdapter & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (k) => (store.has(k) ? store.get(k)! : null),
    setItem: (k, v) => {
      store.set(k, v);
    },
    removeItem: (k) => {
      store.delete(k);
    },
  };
}

const firstTh = (container: HTMLElement) => container.querySelector("th")!;
const thByHeader = (container: HTMLElement, header: string) => {
  const ths = Array.from(container.querySelectorAll("th"));
  return ths.find((th) => th.textContent?.includes(header))!;
};

// ── Storage utilities ──────────────────────────────────────────────────────────

describe("tableStorage — key composition", () => {
  it("joins prefix and key with a colon", () => {
    expect(buildTableStorageKey("myapp", "users")).toBe("myapp:users");
  });

  it("uses ui-kit:table as the default prefix", () => {
    expect(TABLE_SETTINGS_STORAGE_VERSION).toBe(1);
    expect(TABLE_STORAGE_DEFAULT_PREFIX).toBe("ui-kit:table");
    expect(buildTableStorageKey(TABLE_STORAGE_DEFAULT_PREFIX, "users")).toBe(
      "ui-kit:table:users",
    );
  });
});

describe("tableStorage — envelope", () => {
  const settings: TableSettings = {
    columnVisibility: { name: true, role: false },
    columnWidths: { name: 180 },
    activeView: "table",
    groupBy: null,
    showGroupHeader: false,
    stickyColumns: { name: "left" },
  };

  it("round-trips a full snapshot", () => {
    expect(decodeStoredSettings(encodeStoredSettings(settings))).toEqual(
      settings,
    );
  });

  it("returns null for corrupt payloads", () => {
    expect(decodeStoredSettings(null)).toBeNull();
    expect(decodeStoredSettings("not-json{")).toBeNull();
    expect(decodeStoredSettings("42")).toBeNull();
  });

  it("returns null for the wrong envelope version", () => {
    const wrong = JSON.stringify({ v: 99, settings: { activeView: "table" } });
    expect(decodeStoredSettings(wrong)).toBeNull();
  });

  it("sanitizes unknown fields out of a stored snapshot", () => {
    const payload = encodeStoredSettings(settings);
    const mutated = JSON.parse(payload) as Record<string, unknown>;
    mutated.settings = {
      ...(mutated.settings as Record<string, unknown>),
      evil: "x",
      columnVisibility: "not-an-object",
    };
    const decoded = decodeStoredSettings(JSON.stringify(mutated));
    expect(decoded?.columnVisibility).toBeUndefined();
  });
});

describe("tableStorage — safe adapter", () => {
  it("round-trips through the default backend without throwing", () => {
    const safe = createSafeLocalStorage();
    expect(() => safe.setItem("ui-kit:test", "v")).not.toThrow();
    expect(safe.getItem("ui-kit:test")).toBe("v");
    expect(() => safe.removeItem("ui-kit:test")).not.toThrow();
    expect(safe.getItem("ui-kit:test")).toBeNull();
  });

  it("degrades to null when storage access is blocked", () => {
    const original = window.localStorage;
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      get: () => {
        throw new Error("denied");
      },
    });
    try {
      const safe = createSafeLocalStorage();
      expect(() => safe.getItem("k")).not.toThrow();
      expect(() => safe.setItem("k", "v")).not.toThrow();
      expect(safe.getItem("k")).toBeNull();
    } finally {
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        writable: true,
        value: original,
      });
    }
  });
});

// ── Surface family ─────────────────────────────────────────────────────────────

describe("Table — surface family", () => {
  it("defaults to the outlined panel surface", () => {
    const { container } = render(<Table columns={baseColumns} data={rows} />);
    expect(
      container.querySelector("section[data-variant='outlined']"),
    ).not.toBeNull();
  });

  it("forwards the panel family variant and tone", () => {
    const { container } = render(
      <Table columns={baseColumns} data={rows} variant="glass" tone="blue" />,
    );
    const section = container.querySelector("section");
    expect(section?.getAttribute("data-variant")).toBe("glass");
    expect(section?.getAttribute("data-tone")).toBe("blue");
  });
});

describe("Table — header alignment", () => {
  const alignColumns: TableColumn<Row>[] = [
    { id: "name", header: "Name", accessor: "name" },
    { id: "role", header: "Role", accessor: "role", align: "center" },
    { id: "age", header: "Age", accessor: "age", align: "right" },
  ];

  const thClass = (container: HTMLElement, header: string) =>
    thByHeader(container, header)?.getAttribute("class") ?? "";

  it("centers a centered column's header with exactly one alignment class", () => {
    const { container } = render(<Table columns={alignColumns} data={rows} />);
    const cls = thClass(container, "Role");
    expect(cls).toContain("text-center");
    expect(cls).not.toContain("text-left");
  });

  it("keeps the left default when a column has no align", () => {
    const { container } = render(<Table columns={alignColumns} data={rows} />);
    const cls = thClass(container, "Name");
    expect(cls).toContain("text-left");
    expect(cls).not.toContain("text-center");
  });

  it("right-aligns a right column's header without a stray left", () => {
    const { container } = render(<Table columns={alignColumns} data={rows} />);
    const cls = thClass(container, "Age");
    expect(cls).toContain("text-right");
    expect(cls).not.toContain("text-left");
    expect(cls).not.toContain("text-center");
  });
});

// ── Density ────────────────────────────────────────────────────────────────────

describe("Table — density", () => {
  it("uses the default density scale", () => {
    const { container } = render(<Table columns={baseColumns} data={rows} />);
    const cls = firstTh(container).className;
    expect(cls).toContain("px-6");
    expect(cls).toContain("py-5");
  });

  it("tightens cells at compact density", () => {
    const { container } = render(
      <Table columns={baseColumns} data={rows} density="compact" />,
    );
    const cls = firstTh(container).className;
    expect(cls).toContain("px-4");
    expect(cls).toContain("py-3");
  });

  it("drops font size at minimal density", () => {
    const { container } = render(
      <Table columns={baseColumns} data={rows} density="minimal" />,
    );
    const cls = firstTh(container).className;
    expect(cls).toContain("px-3");
    expect(cls).toContain("py-4");
    expect(cls).toContain("text-xs");
  });
});

// ── Bordered ───────────────────────────────────────────────────────────────────

describe("Table — bordered", () => {
  it("draws grid lines between columns", () => {
    const { container } = render(
      <Table columns={baseColumns} data={rows} bordered />,
    );
    expect(container.querySelector("table")!.className).toContain("border");
    // every column except the last gets a right rule, header and body alike
    const ths = Array.from(container.querySelectorAll("th"));
    expect(ths[0].className).toContain("border-r");
    expect(ths[1].className).toContain("border-r");
    expect(ths[2].className).not.toContain("border-r");
    const tds = Array.from(container.querySelectorAll("tbody td"));
    expect(tds[0].className).toContain("border-r");
    expect(tds[2].className).not.toContain("border-r");
    // the rule carries its colour — a bare border-r paints currentColor
    expect(ths[0].className).toContain("border-neutral-200");
    expect(ths[0].className).toContain("dark:border-neutral-700");
    expect(tds[0].className).toContain("border-neutral-200");
    // and enough room that cell text never sits on the line — header and body
    // share the same density cell padding (px-6 at default density), so every
    // column's text lines up under its header, bordered or not.
    expect(ths[0].className).toContain("px-6");
    expect(tds[0].className).toContain("pl-6");
    expect(tds[0].className).toContain("pr-6");
  });

  it("lets noBorders win over bordered", () => {
    const { container } = render(
      <Table columns={baseColumns} data={rows} bordered noBorders />,
    );
    expect(container.querySelector("th")!.className).not.toContain("border-r");
  });
});

// ── Translucent surfaces (glass / liquid-glass) ────────────────────────────────

describe("Table — translucent surfaces", () => {
  const footer = <span>3 rows</span>;

  it("keeps the header band and footer see-through on glass", () => {
    const { container } = render(
      <Table
        columns={baseColumns}
        data={rows}
        variant="glass"
        footer={footer}
      />,
    );
    // header band: the neutral tone steps down to a white veil, not paper-white
    expect(firstTh(container).className).toContain("bg-white/20");
    expect(firstTh(container).className).toContain("dark:bg-white/5");
    const footerEl = container.querySelector(".border-t");
    expect(footerEl?.className).toContain("bg-white/20");
    expect(footerEl?.className).not.toContain("bg-neutral-50");
  });

  it("tints the glass header with a translucent tone veil", () => {
    const { container } = render(
      <Table
        columns={baseColumns}
        data={rows}
        variant="liquid-glass"
        tone="blue"
      />,
    );
    const cls = firstTh(container).className;
    expect(cls).toContain("bg-blue-50/50");
    expect(cls).toContain("border-blue-200/60");
    expect(cls).toContain("dark:bg-blue-500/15");
    expect(cls).toContain("dark:border-blue-500/30");
  });

  it("keeps opaque header and footer on solid surfaces", () => {
    const { container } = render(
      <Table
        columns={baseColumns}
        data={rows}
        variant="outlined"
        tone="blue"
        footer={footer}
      />,
    );
    const cls = firstTh(container).className;
    expect(cls).toContain("bg-blue-50");
    expect(cls).not.toContain("bg-blue-50/50");
    expect(container.querySelector(".border-t")?.className).toContain(
      "bg-neutral-50",
    );
  });
});

// ── Control tone (tone drives the controls, `color` overrides just them) ─────

describe("Table — control tone", () => {
  const sorted = { columnId: "name", direction: "asc" as const };

  const sortButton = (container: HTMLElement) =>
    thByHeader(container, "Name")!.querySelector("button")!;

  it("tints the interior controls with the table tone by default", () => {
    const { container } = render(
      <Table
        columns={baseColumns}
        data={rows}
        tone="emerald"
        defaultSort={sorted}
      />,
    );
    expect(sortButton(container).className).toContain("emerald");
  });

  it("lets `color` override the control tone without touching the surface", () => {
    const { container } = render(
      <Table
        columns={baseColumns}
        data={rows}
        tone="emerald"
        color="blue"
        defaultSort={sorted}
      />,
    );
    // the control switches to blue…
    expect(sortButton(container).className).toContain("blue");
    expect(sortButton(container).className).not.toContain("emerald");
    // …while the header band keeps the table tone
    expect(firstTh(container).className).toContain("bg-emerald-50");
  });
});

// ── Tone treatment (the dark:border safelist regression) ───────────────────────

describe("Table — tone treatment", () => {
  it("emits the full dark-mode header rule set for every tone", () => {
    for (const tone of TRUE_COLORS) {
      const { container, unmount } = render(
        <Table columns={baseColumns} data={rows} tone={tone} />,
      );
      const cls = firstTh(container).className;
      if (NEUTRAL_TONES.includes(tone)) {
        expect(cls).toContain("bg-neutral-50");
      } else {
        expect(cls).toContain(`bg-${tone}-50`);
        expect(cls).toContain(`dark:border-${tone}-500/30`);
        expect(cls).toContain(`dark:bg-${tone}-950`);
      }
      unmount();
    }
  });

  it("shares one treatment across the neutral tones", () => {
    for (const tone of ["slate", "gray", "zinc", "stone"] as const) {
      const { container, unmount } = render(
        <Table columns={baseColumns} data={rows} tone={tone} />,
      );
      expect(firstTh(container).className).toContain("bg-neutral-50");
      unmount();
    }
  });

  it("tints the selected row with the table color", () => {
    const { container } = render(
      <Table
        columns={baseColumns}
        data={rows}
        rowKey={(r) => r.id}
        selectedItems={[rows[0]]}
        color="rose"
      />,
    );
    const tr = Array.from(container.querySelectorAll("tbody tr")).find((t) =>
      t.textContent?.includes("Zoe"),
    )!;
    expect(tr.className).toContain("bg-rose-50");
    expect(tr.className).toContain("dark:bg-rose-500/10");
  });
});

// ── Tone-tinted rows (zebra / hover / group header follow the table tone) ─────

describe("Table — tone-tinted rows", () => {
  const rowBy = (container: HTMLElement, name: string) =>
    Array.from(container.querySelectorAll("tbody tr")).find((t) =>
      t.textContent?.includes(name),
    )!;

  it("washes zebra stripes in the table tone for a tinted table", () => {
    const { container } = render(
      <Table columns={baseColumns} data={rows} tone="indigo" striped />,
    );
    const stripedTr = rowBy(container, "Ava");
    expect(stripedTr.className).toContain("bg-indigo-50/55");
    expect(stripedTr.className).toContain("dark:bg-indigo-500/8");
  });

  it("keeps the grey zebra across the neutral tones", () => {
    for (const tone of ["neutral", "slate", "gray", "zinc", "stone"] as const) {
      const { container, unmount } = render(
        <Table columns={baseColumns} data={rows} tone={tone} striped />,
      );
      expect(rowBy(container, "Ava").className).toContain("bg-neutral-50/55");
      unmount();
    }
  });

  it("gives a light row the lighter hover step in the table tone", () => {
    const { container } = render(
      <Table columns={baseColumns} data={rows} tone="emerald" hoverable />,
    );
    const lightTd = rowBy(container, "Zoe").querySelector("td")!;
    expect(lightTd.className).toContain("group-hover/table-row:bg-emerald-100/55");
    expect(lightTd.className).toContain("dark:group-hover/table-row:bg-emerald-500/13");
  });

  it("gives a striped row the deeper hover step in the table tone", () => {
    const { container } = render(
      <Table
        columns={baseColumns}
        data={rows}
        tone="emerald"
        striped
        hoverable
      />,
    );
    const stripedTd = rowBy(container, "Ava").querySelector("td")!;
    expect(stripedTd.className).toContain("group-hover/table-row:bg-emerald-100/80");
    expect(stripedTd.className).toContain("dark:group-hover/table-row:bg-emerald-500/17");
  });

  it("keeps the grey hover for the neutral tone", () => {
    const { container } = render(
      <Table columns={baseColumns} data={rows} tone="neutral" hoverable />,
    );
    const td = container.querySelector("tbody td")!;
    expect(td.className).toContain("group-hover/table-row:bg-neutral-100/55");
    expect(td.className).toContain("dark:group-hover/table-row:bg-neutral-800/25");
  });

  it("lets a per-row hover class override replace the default data-row hover", () => {
    const { container } = render(
      <Table
        columns={baseColumns}
        data={rows}
        tone="rose"
        hoverable
        rowHoverClassName={(row) =>
          row.name === "Ava" ? "group-hover:bg-rose-300" : undefined
        }
      />,
    );
    const overriddenTd = rowBy(container, "Ava").querySelector("td")!;
    expect(overriddenTd.className).toContain("group-hover/table-row:bg-rose-300");
    const defaultTd = rowBy(container, "Zoe").querySelector("td")!;
    expect(defaultTd.className).toContain("group-hover/table-row:bg-rose-100/55");
  });

  it("tints the group-header row in the table tone", () => {
    const grouped: Row[] = [
      { id: 1, name: "Zoe", role: "Admin", age: 34 },
      { id: 2, name: "Ava", role: "Admin", age: 29 },
      { id: 3, name: "Leo", role: "Editor", age: 41 },
    ];
    const { container } = render(
      <Table
        columns={baseColumns}
        data={grouped}
        tone="rose"
        groupBy="role"
        showGroupHeader
      />,
    );
    const groupHeaderTr = Array.from(
      container.querySelectorAll("tbody tr"),
    ).find((t) => t.querySelector("td[colspan]"))!;
    // group header sits darker than the zebra wash (bg-*-50/55), and its
    // hover step sits darkest — the contrast hierarchy.
    expect(groupHeaderTr.className).toContain("bg-rose-100");
    expect(groupHeaderTr.className).toContain("hover:bg-rose-300");
    expect(groupHeaderTr.className).toContain("border-rose-100");
    expect(groupHeaderTr.className).toContain("dark:border-rose-500/20");
    // the spanning cell and the row must share the same transition so the
    // hover fill paints as one layer instead of tearing mid-animation
    const groupHeaderTd = groupHeaderTr.querySelector("td[colspan]")!;
    expect(groupHeaderTr.className).toContain("ease-out");
    expect(groupHeaderTd.className).toContain("transition-colors");
    expect(groupHeaderTd.className).toContain("ease-out");
  });

  it("paints the group band once — the expander wears no fill of its own", () => {
    const grouped: Row[] = [
      { id: 1, name: "Zoe", role: "Admin", age: 34 },
      { id: 2, name: "Ava", role: "Admin", age: 29 },
    ];
    const { container } = render(
      <Table
        columns={baseColumns}
        data={grouped}
        tone="rose"
        groupBy="role"
        showGroupHeader
      />,
    );
    const groupHeaderTr = Array.from(
      container.querySelectorAll("tbody tr"),
    ).find((t) => t.querySelector("td[colspan]"))!;
    const groupHeaderTd = groupHeaderTr.querySelector("td[colspan]")!;
    const chip = groupHeaderTd.querySelector('[role="button"]')!;
    // The band *is* the spanning cell's wash, and it is painted once. The
    // expander lives inside that cell, so any fill of its own — even
    // `bg-inherit`, which merely copies the cell — lays the same translucent
    // tone over itself: darker, four-pixel corners, i.e. a pill glued to the
    // group label. The count, by contrast, is meant to read as a circle.
    expect(groupHeaderTd.className).toContain("bg-rose-100");
    expect(chip.className).not.toMatch(/(^|\s)(dark:)?bg-/);
    const badge = chip.querySelector(".badge-count")!.parentElement!;
    expect(badge.className).toContain("rounded-full");
    expect(badge.className).toMatch(/(^|\s)(dark:)?bg-/);
  });
});

// ── Built-in persistence ───────────────────────────────────────────────────────

describe("Table — built-in persistence", () => {
  const key = buildTableStorageKey("ui-kit:table", "users");

  it("restores stored column visibility on mount", () => {
    const storage = memoryStorage();
    storage.setItem(
      key,
      encodeStoredSettings({ columnVisibility: { role: false } }),
    );
    const { container } = render(
      <Table
        columns={baseColumns}
        data={rows}
        storageKey="users"
        storage={storage}
      />,
    );
    expect(thByHeader(container, "Role")).toBeUndefined();
  });

  it("persists a settings change under {prefix}:{key}", () => {
    const storage = memoryStorage();
    const onSettings = vi.fn();
    const { container } = render(
      <Table
        columns={baseColumns}
        data={rows}
        storageKey="users"
        storage={storage}
        showColumnSelector
        onTableSettingsChange={onSettings}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Toggle column visibility" }),
    );
    fireEvent.click(screen.getByLabelText("Role"));

    const stored = decodeStoredSettings(storage.getItem(key));
    expect(stored?.columnVisibility?.role).toBe(false);
    expect(onSettings).toHaveBeenCalledWith(
      expect.objectContaining({
        columnVisibility: expect.objectContaining({ role: false }),
      }),
    );
    void container;
  });

  it("respects a custom storage prefix", () => {
    const storage = memoryStorage();
    const onSettings = vi.fn();
    render(
      <Table
        columns={baseColumns}
        data={rows}
        storageKey="users"
        storagePrefix="myapp"
        storage={storage}
        showColumnSelector
        onTableSettingsChange={onSettings}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Toggle column visibility" }),
    );
    fireEvent.click(screen.getByLabelText("Role"));
    expect(storage.getItem("myapp:users")).not.toBeNull();
    expect(storage.getItem(key)).toBeNull();
  });

  it("lets an explicit tableSettings prop win over the stored snapshot", () => {
    const storage = memoryStorage();
    storage.setItem(
      key,
      encodeStoredSettings({ columnVisibility: { role: false } }),
    );
    const { container } = render(
      <Table
        columns={baseColumns}
        data={rows}
        storageKey="users"
        storage={storage}
        tableSettings={{ columnVisibility: { role: true } }}
      />,
    );
    expect(thByHeader(container, "Role")).toBeDefined();
  });

  it("writes the full snapshot back when reset to default", () => {
    const storage = memoryStorage();
    const onSettings = vi.fn();
    render(
      <Table
        columns={baseColumns}
        data={rows}
        storageKey="users"
        storage={storage}
        showColumnSelector
        onTableSettingsChange={onSettings}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Toggle column visibility" }),
    );
    fireEvent.click(screen.getByLabelText("Role"));
    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));

    const stored = decodeStoredSettings(storage.getItem(key));
    expect(stored?.columnVisibility?.role).toBe(true);
  });

  it("does not touch storage when storageKey is omitted", () => {
    const storage = memoryStorage();
    const onSettings = vi.fn();
    render(
      <Table
        columns={baseColumns}
        data={rows}
        storage={storage}
        showColumnSelector
        onTableSettingsChange={onSettings}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Toggle column visibility" }),
    );
    fireEvent.click(screen.getByLabelText("Role"));
    expect(onSettings).toHaveBeenCalled();
    expect(storage.store.size).toBe(0);
  });
});

// ── Sorting ────────────────────────────────────────────────────────────────────

describe("Table — sorting", () => {
  const sortCols: TableColumn<Row>[] = [
    { id: "name", header: "Name", accessor: "name", sortable: true },
    { id: "age", header: "Age", accessor: "age" },
  ];

  it("marks sortable-but-unsorted columns with aria-sort=other", () => {
    const { container } = render(<Table columns={sortCols} data={rows} />);
    expect(thByHeader(container, "Name").getAttribute("aria-sort")).toBe(
      "other",
    );
    expect(thByHeader(container, "Age").getAttribute("aria-sort")).toBe("none");
  });

  it("cycles asc → desc → clear, reporting each step", () => {
    const onSort = vi.fn();
    const { container } = render(
      <Table columns={sortCols} data={rows} onSortChange={onSort} />,
    );
    const th = thByHeader(container, "Name");
    const button = () => screen.getByRole("button", { name: "Toggle sort" });

    fireEvent.click(button());
    expect(th.getAttribute("aria-sort")).toBe("ascending");
    expect(onSort).toHaveBeenLastCalledWith({
      columnId: "name",
      direction: "asc",
    });

    fireEvent.click(button());
    expect(th.getAttribute("aria-sort")).toBe("descending");

    // the third click actually clears — the tooltip has promised this
    fireEvent.click(button());
    expect(th.getAttribute("aria-sort")).toBe("other");
    expect(onSort).toHaveBeenLastCalledWith(null);
  });

  it("orders the rows", () => {
    const { container } = render(<Table columns={sortCols} data={rows} />);
    const firstBodyRow = () =>
      container.querySelector("tbody tr")!.textContent!;
    expect(firstBodyRow()).toContain("Zoe"); // original order

    fireEvent.click(screen.getByRole("button", { name: "Toggle sort" }));
    expect(firstBodyRow()).toContain("Ava");
  });
});

// ── Pagination ─────────────────────────────────────────────────────────────────

describe("Table — pagination", () => {
  const pagination = {
    page: 1,
    pageSize: 25,
    total: 100,
    onPageChange: () => {},
    onPageSizeChange: () => {},
  };

  it("offers the active page size even when it is not a preset", () => {
    render(<Table columns={baseColumns} data={rows} pagination={pagination} />);
    const options = screen.getAllByRole("option").map((o) => o.textContent);
    expect(options).toContain("25 per page");
    expect(options).toContain("20 per page");
  });
});

// ── Grouping ───────────────────────────────────────────────────────────────────

describe("Table — grouping", () => {
  it("renders group headers with expansion state", () => {
    const { container } = render(
      <Table
        columns={baseColumns}
        data={rows}
        groupable
        defaultGroupBy="role"
      />,
    );
    const groupButtons = container.querySelectorAll(
      "tbody [role='button'][aria-expanded]",
    );
    expect(groupButtons.length).toBe(2); // Admin, Editor
    expect(
      Array.from(groupButtons).every(
        (b) => b.getAttribute("aria-expanded") === "true",
      ),
    ).toBe(true);
  });

  it("collapses a group via keyboard", () => {
    const { container } = render(
      <Table
        columns={baseColumns}
        data={rows}
        groupable
        defaultGroupBy="role"
      />,
    );
    const groupButtons = () =>
      Array.from(
        container.querySelectorAll("tbody [role='button'][aria-expanded]"),
      );
    expect(container.querySelectorAll("tbody tr").length).toBe(
      2 + 4, // group rows + data rows
    );

    fireEvent.keyDown(groupButtons()[0], { key: "Enter" });
    expect(groupButtons()[0].getAttribute("aria-expanded")).toBe("false");
    expect(container.querySelectorAll("tbody tr").length).toBe(
      2 + 2, // the collapsed group hides its two rows
    );
  });

  it("fires settings callbacks once per click under StrictMode", () => {
    const onSettings = vi.fn();
    render(
      <React.StrictMode>
        <Table
          columns={baseColumns}
          data={rows}
          groupable
          defaultGroupBy="role"
          onTableSettingsChange={onSettings}
        />
      </React.StrictMode>,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Configure row grouping" }),
    );
    fireEvent.click(screen.getByLabelText("Show group header"));
    expect(onSettings).toHaveBeenCalledTimes(1);
    expect(onSettings).toHaveBeenCalledWith(
      expect.objectContaining({ showGroupHeader: false }),
    );
  });
});

// The overlay Loader is itself `role="status"`, and the Spinner inside it
// publishes one too — so pick the outer, absolutely-positioned one.
const findOverlay = () =>
  screen
    .getAllByRole("status")
    .find((el) => el.classList.contains("absolute"))!;

describe("Table — loading", () => {
  it("shows a Loader overlay (spinner by default) with the content still mounted", () => {
    render(<Table columns={baseColumns} data={rows} loading />);
    expect(findOverlay()).toBeTruthy();
    expect(screen.getAllByText("Zoe")).toHaveLength(1);
  });

  it("pins the overlay to the card, not the scroll container", () => {
    const { container } = render(
      <Table columns={baseColumns} data={rows} loading maxHeight={200} />,
    );
    const overlay = findOverlay();
    const scrollContainer = container.querySelector('[data-slot="scrollarea-viewport"]');
    expect(scrollContainer).toBeTruthy();
    expect(scrollContainer!.contains(overlay)).toBe(false);
  });

  it("replaces the table with a pulsing skeleton when loaderType=skeleton", () => {
    const { container } = render(
      <Table columns={baseColumns} data={rows} loading loaderType="skeleton" />,
    );
    expect(container.querySelector("table")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
    const skeleton = container.querySelector(".animate-pulse");
    expect(skeleton).toBeTruthy();
    // header row + one placeholder row per `skeletonRows` (default 6)
    expect(skeleton!.children.length).toBe(1 + 6);
  });

  it("honours skeletonRows for the placeholder row count", () => {
    const { container } = render(
      <Table
        columns={baseColumns}
        data={rows}
        loading
        loaderType="skeleton"
        skeletonRows={3}
      />,
    );
    const skeleton = container.querySelector(".animate-pulse")!;
    expect(skeleton.children.length).toBe(1 + 3);
  });

  it("marks the table wrapper aria-busy while loading", () => {
    const { container } = render(
      <Table columns={baseColumns} data={rows} loading />,
    );
    expect(container.querySelector("[aria-busy='true']")).toBeTruthy();
  });
});

// ── Kit defaults & the i18n sweep ────────────────────────────────────────────

describe("Table — kit voice", () => {
  it("the plain table's accent is the kit default blue", () => {
    const { container } = render(
      <Table
        columns={baseColumns}
        data={rows}
        rowKey={(r) => r.id}
        selectedItems={[rows[0]]}
      />,
    );
    const tr = Array.from(container.querySelectorAll("tbody tr")).find((t) =>
      t.textContent?.includes("Zoe"),
    )!;
    expect(tr.className).toContain("bg-blue-50");
    // ...while the chrome washes stay neutral: the header of a default
    // table must not read as a blue table.
    expect(firstTh(container).className).toContain("bg-neutral-50");
  });

  it("the settings menus sit on the table's own surface", () => {
    const renderCols = (
      props: {
        variant?: "glass" | "outlined";
        panelVariant?: "auto" | "glass" | "outlined";
        panelTone?: "auto" | "violet";
      } = {},
    ) =>
      render(
        <Table<Row>
          columns={baseColumns}
          data={rows}
          showColumnSelector
          {...props}
        />,
      );
    const openMenu = () => {
      fireEvent.click(
        screen.getByRole("button", { name: "Toggle column visibility" }),
      );
      // The wrapper is the fixed-position portal shell; the surface lives
      // on the Panel inside it.
      return screen
        .getByRole("button", { name: "Clear all" })
        .closest('[data-slot="table-menu"]')!.firstElementChild as HTMLElement;
    };

    // Auto: the menu wears the table's surface family. A glass table
    // lands on the frosted popup surface - glass chrome over a white page
    // is a transparent sheet, and a menu must stay readable - while an
    // outlined one opens outlined menus.
    const utils = renderCols({ variant: "glass" });
    const glassMenu = openMenu().className;
    expect(glassMenu).toContain("backdrop-blur");
    expect(glassMenu).toContain("ui-surface-transparency-none");
    expect(glassMenu).not.toContain("bg-neutral-50/50");
    utils.unmount();

    const plain = renderCols({ variant: "outlined" });
    const plainMenu = openMenu();
    expect(plainMenu.className).toContain("ui-surface-transparency-none");
    expect(plainMenu.className).not.toContain("backdrop-blur");
    // The list scrolls with the kit's overlay bars, not a native gutter.
    expect(plainMenu.querySelector('[data-slot="scrollarea"]')).not.toBeNull();
    plain.unmount();

    // And either channel can be pinned over the table's look.
    const pinned = renderCols({
      variant: "glass",
      panelVariant: "outlined",
      panelTone: "violet",
    });
    const pinnedCls = openMenu().className;
    expect(pinnedCls).toContain("ui-surface-transparency-none");
    expect(pinnedCls).not.toContain("backdrop-blur");
    pinned.unmount();

    // Pinning glass is the opt-in to the literal chrome - frosted popup
    // or full glass, the caller decides.
    const glassed = renderCols({ variant: "glass", panelVariant: "glass" });
    expect(openMenu().className).toContain("bg-white/40");
    glassed.unmount();
  });

  it("the whole console speaks the locale", () => {
    const Wrapper = ({ children }: { children: React.ReactNode }) => (
      <I18nProvider locales={{}} locale="de" detect={false} storageKey={null}>
        {children}
      </I18nProvider>
    );
    render(
      <Table
        columns={baseColumns}
        data={rows}
        pagination={{
          page: 1,
          pageSize: 2,
          total: 3,
          onPageChange: () => {},
          onPageSizeChange: () => {},
        }}
      />,
      { wrapper: Wrapper },
    );
    expect(
      screen.getByText("Zeige 1 bis 2 von 3 Ergebnissen"),
    ).toBeInTheDocument();
    expect(screen.getByText("Seite 1 von 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Zurück" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Weiter" })).toBeEnabled();
    expect(screen.getByRole("option", { name: "20 pro Seite" })).toBeTruthy();
    expect(
      screen.getAllByRole("button", { name: "Sortierung umschalten" }).length,
    ).toBeGreaterThan(0);
  });
});

describe("Table — menu dismissal", () => {
  it("Escape closes the open settings menu before the host sees it", () => {
    render(
      <Table columns={baseColumns} data={rows} groupable showColumnSelector />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Toggle column visibility" }),
    );
    expect(screen.getByRole("button", { name: "Clear all" })).toBeTruthy();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("button", { name: "Clear all" })).toBeNull();
  });
});

describe("Table — floating menus", () => {
  it("the menus are portaled popups, not rows in the header", () => {
    render(<Table columns={baseColumns} data={rows} showColumnSelector />);
    fireEvent.click(
      screen.getByRole("button", { name: "Toggle column visibility" }),
    );
    const popup = document.querySelector('[data-slot="table-menu"]')!;
    expect(popup.parentElement).toBe(document.body);
    expect(popup.className.split(" ")).toContain("fixed");
    // And it still belongs to its button: clicking inside the popup must
    // not count as clicking outside it.
    fireEvent.mouseDown(screen.getByRole("button", { name: "Clear all" }));
    expect(document.querySelector('[data-slot="table-menu"]')).not.toBeNull();
  });
});


describe("Table — body scrolling", () => {
  it("keeps column headers and footer outside the body viewport", () => {
    const { container } = render(<Table columns={baseColumns} data={rows} footer="Row count" fullHeight />);
    const viewport = container.querySelector('[data-slot="scrollarea-viewport"]') as HTMLElement;
    expect(viewport.querySelector("tbody")).not.toBeNull();
    expect(viewport.querySelector("thead")).toBeNull();
    expect(viewport.textContent).not.toContain("Row count");
    expect(screen.getByRole("table")).toHaveClass("min-h-0", "min-w-0");
    expect(screen.getAllByRole("columnheader")).toHaveLength(3);
  });

  it("synchronizes horizontal scrolling without moving the header vertically", () => {
    const { container } = render(<Table columns={baseColumns} data={rows} maxHeight={200} />);
    const viewport = container.querySelector('[data-slot="scrollarea-viewport"]') as HTMLElement;
    const header = container.querySelector('[data-slot="table-header"]') as HTMLElement;
    fireEvent.scroll(viewport, { target: { scrollLeft: 120, scrollTop: 80 } });
    expect(header.scrollLeft).toBe(120);
    expect(header.scrollTop).toBe(0);
  });

  it("keeps the header from driving the body when something else moves it", () => {
    // The two scrollers share one position, and only one of them is allowed to
    // decide it. An engine that scrolls a clipped box — WebKit does, which is
    // what Tauri renders with — will move the header by its own idea of a notch,
    // and a header given a vote reports a position a little short of the one the
    // wheel just put the body at. Obeying that is the jitter: the view steps
    // right and is dragged back. So the header is put back, not answered.
    const { container } = render(<Table columns={baseColumns} data={rows} />);
    const viewport = container.querySelector('[data-slot="scrollarea-viewport"]') as HTMLElement;
    const header = container.querySelector('[data-slot="table-header"]') as HTMLElement;
    viewport.scrollLeft = 30;
    fireEvent.scroll(header, { target: { scrollLeft: 12 } });
    expect(viewport.scrollLeft).toBe(30);
    expect(header.scrollLeft).toBe(30);
  });

  it("brings a clipped header control back by moving the body, not the header", () => {
    // The one case that used to make the header an authority: a sort button off
    // the edge, tabbed to, which the browser scrolls into view in the header.
    // That has to be paid for in the body instead. jsdom has no layout, so the
    // two boxes the handler compares are written by hand — the button starts at
    // 800 in a table the box shows 500px of, so it is 300px past the right edge
    // and lands 8px inside it.
    const { container } = render(<Table columns={baseColumns} data={rows} />);
    const viewport = container.querySelector('[data-slot="scrollarea-viewport"]') as HTMLElement;
    const header = container.querySelector('[data-slot="table-header"]') as HTMLElement;
    const button = header.querySelector("th button") as HTMLElement;
    const table = header.querySelector("table") as HTMLElement;
    const rect = (left: number, right: number): DOMRect =>
      ({ width: right - left, height: 40, top: 0, left, right, bottom: 40, x: left, y: 0, toJSON: () => ({}) }) as DOMRect;
    Object.defineProperty(viewport, "clientWidth", { value: 500, configurable: true });
    table.getBoundingClientRect = () => rect(0, 900);
    button.getBoundingClientRect = () => rect(800, 880);
    viewport.scrollLeft = 0;
    fireEvent.focusIn(button);
    expect(viewport.scrollLeft).toBe(388);
    // And the header followed it there rather than being pushed at it.
    expect(header.scrollLeft).toBe(388);
  });

  it("carries the reader's sideways position through a re-measure", () => {
    // jsdom has no layout, so the two numbers the component has to survive are
    // written by hand: the page offers 600px, every cell wants 300, so the settled
    // table is 900 wide and the reader's end of the scroll is 400 (900 − the 500
    // the box shows). What matters is the squeeze in between: `measure()` puts the
    // table at the container's width to read the columns, and for that moment the
    // content is no wider than the box — a real browser clamps the offset to what
    // it can hold and does not give it back when the widths return. The clamp is
    // emulated where the browser performs it, on the layout flush the read forces.
    const PAGE = 600;
    const CELL = 300;
    const BOX = 500;
    const rect = (width: number): DOMRect =>
      ({ width, height: 40, top: 0, left: 0, right: width, bottom: 40, x: 0, y: 0, toJSON: () => ({}) }) as DOMRect;
    let bodyTable: HTMLElement | null = null;
    let left = 0;
    const clamp = () => {
      const reach = parseFloat(bodyTable?.style.width || "0") - BOX;
      left = Math.max(0, Math.min(left, Number.isFinite(reach) ? reach : 0));
    };
    const proto = Element.prototype as unknown as { getBoundingClientRect: () => DOMRect };
    const realRect = proto.getBoundingClientRect;
    proto.getBoundingClientRect = function getBoundingClientRect(this: Element) {
      const el = this as HTMLElement;
      if (el.tagName === "TABLE") return rect(parseFloat(el.style.width || "0") || 0);
      if (el.tagName === "TH" || el.tagName === "TD") {
        clamp(); // the flush that does the clamping
        return rect(CELL);
      }
      return rect(PAGE);
    };

    try {
      const { container, rerender } = render(<Table columns={baseColumns} data={rows} maxHeight={200} />);
      const viewport = container.querySelector('[data-slot="scrollarea-viewport"]') as HTMLElement;
      bodyTable = viewport.querySelector("table") as HTMLElement;
      Object.defineProperty(viewport, "clientWidth", { configurable: true, get: () => BOX });
      Object.defineProperty(viewport, "scrollLeft", {
        configurable: true,
        get: () => (clamp(), left),
        set: (value: number) => {
          left = value;
        },
      });

      // One pass with the layout in place settles the table at its measured width.
      rerender(<Table columns={baseColumns} data={rows} maxHeight={200} />);
      expect(bodyTable.style.width).toBe("900px");

      // Put the reader at the far end, then do what the docs playground does on a
      // keystroke: re-render the host, which runs the measuring effect again under
      // the wheel. The view has to come back to where the reader left it.
      viewport.scrollLeft = 400;
      rerender(<Table columns={baseColumns} data={rows} maxHeight={200} />);
      expect(viewport.scrollLeft).toBe(400);
    } finally {
      proto.getBoundingClientRect = realRect;
    }
  });

  it.each(["default", "simple", "outlined", "tonal"] as const)("uses opaque chrome for %s", (variant) => {
    const { container } = render(<Table columns={baseColumns} data={rows} variant={variant} footer="Row count" />);
    expect(firstTh(container).className).toContain("dark:bg-neutral-800");
    expect(firstTh(container).className).not.toContain("dark:bg-neutral-800/70");
    expect(screen.getByText("Row count")).toHaveClass("dark:bg-neutral-900");
  });
});


describe("Table — fixed actions scrolling", () => {
  it("scopes hover to the row while keeping the fixed action cell in the same row", () => {
    const columns: TableColumn<Row>[] = [...baseColumns, {
      id: "actions", header: "Actions", width: 80, isActionsColumn: true,
      render: (row) => <button>Actions for {row.name}</button>,
    }];
    const { container } = render(<div className="group"><Table columns={columns} data={rows} stickyActions hoverable fullHeight /></div>);
    const action = screen.getByText("Actions for Zoe").closest("td")!;
    expect(action).toHaveClass("sticky", "right-0", "ui-table-sticky-cell");
    expect(action.closest("tr")).toHaveClass("group/table-row");
    expect(action.className).toContain("group-hover/table-row:");
    expect(action.className).not.toContain("group-hover:");
    expect(container.querySelector('[data-slot="scrollarea-viewport"]')).toContainElement(action);
  });
});


it("backs pinned cells for striped, selected, highlighted, and hoverable rows", () => {
  const { container } = render(<Table columns={baseColumns} data={rows} stickyActions striped hoverable selectedItems={[rows[0]]} rowHighlight={(row) => row.id === rows[2].id} />);
  const cells = container.querySelectorAll("tbody tr td:last-child");
  expect(cells).toHaveLength(rows.length);
  cells.forEach((cell) => expect(cell).toHaveClass("ui-table-sticky-cell"));
});


it("blends sticky hover over one stripe layer, matching the rest of the row", () => {
  const { container } = render(<Table columns={baseColumns} data={rows} stickyActions striped hoverable />);
  const stripedRow = container.querySelectorAll("tbody tr")[1] as HTMLElement;
  const action = stripedRow.lastElementChild!;
  expect(stripedRow.style.getPropertyValue("--ui-table-row-stripe-dark")).toContain("15%");
  expect(action).toHaveClass("bg-transparent");
  expect(action.className).not.toContain("dark:bg-neutral-800/15");
  expect(action.className).toContain("dark:group-hover/table-row:bg-neutral-800/30");
});


describe("Table — what a pinned column is painted with", () => {
  /** The actions column, pinned right — the cell under test in every case here. */
  const pinnedCell = (name: string) =>
    screen.getByText(`Actions for ${name}`).closest("td") as HTMLElement;

  const withActions = (override?: Partial<TableColumn<Row>>): TableColumn<Row>[] => [
    ...baseColumns,
    {
      id: "actions",
      header: "Actions",
      width: 80,
      isActionsColumn: true,
      render: (row) => <button>Actions for {row.name}</button>,
      ...override,
    },
  ];

  it("gives a pinned cell no background of its own, so it wears the card it sits on", () => {
    render(<Table columns={withActions()} data={rows} stickyActions hoverable />);
    const cell = pinnedCell("Zoe");
    expect(cell).toHaveClass("ui-table-sticky-cell");
    // The opaque backing is `.ui-table-sticky-cell::before`'s job: it fills the cell
    // with `--ui-table-sticky-base`, the card's own fill composited to full alpha.
    // Anything written on the cell itself is inherited by `::after` and painted one
    // layer above that — which is how a tonal card used to come up grey.
    expect(cell.className).not.toMatch(/(^|\s)(dark:)?bg-(white|neutral-900)(\s|$)/);
    expect(cell).toHaveClass("bg-transparent");
  });

  it("still puts a caller's stickyBackground on the layer the reader sees", () => {
    render(
      <Table
        columns={withActions({ stickyBackground: "bg-fuchsia-100" })}
        data={rows}
        stickyActions
      />,
    );
    const cell = pinnedCell("Zoe");
    expect(cell).toHaveClass("bg-fuchsia-100");
    expect(cell.className).not.toContain("bg-transparent");
  });

  it("lets a per-row stickyBackground override the column's", () => {
    render(
      <Table
        columns={withActions({
          stickyBackground: "bg-fuchsia-100",
          stickyBackgroundFn: (row) => (row.id === rows[0].id ? "bg-emerald-100" : undefined),
        })}
        data={rows}
        stickyActions
      />,
    );
    expect(pinnedCell(rows[0].name)).toHaveClass("bg-emerald-100");
    expect(pinnedCell(rows[1].name)).toHaveClass("bg-fuchsia-100");
  });

  it("keeps a caller's paint on the pinned cell when the row wears the zebra band", () => {
    // The band reaches a pinned cell through `::before`'s stripe gradient on its
    // own, so a striped row is no reason to drop what the caller asked for: this
    // is the AccessMatrix group row, which hands the pin a tone wash and the
    // `tr` keeps painting it even when the cell stopped wearing it.
    render(
      <Table
        columns={withActions({ stickyBackground: "bg-fuchsia-100" })}
        data={rows}
        stickyActions
        striped
      />,
    );
    const striped = pinnedCell(rows[1].name);
    expect(striped).toHaveClass("bg-fuchsia-100");
    expect(striped.className).not.toContain("bg-transparent");
  });

  it("keeps a per-row paint on the pinned cell when the row wears the zebra band", () => {
    render(
      <Table
        columns={withActions({
          stickyBackgroundFn: (row) =>
            row.id === rows[1].id ? "bg-emerald-100" : undefined,
        })}
        data={rows}
        stickyActions
        striped
      />,
    );
    // rows[1] is the striped row (originalIndex 1).
    expect(pinnedCell(rows[1].name)).toHaveClass("bg-emerald-100");
    // And a row the caller said nothing about still wears nothing.
    expect(pinnedCell(rows[0].name)).toHaveClass("bg-transparent");
  });

  it("keeps the row's own colour on a pinned cell when it is selected or highlighted", () => {
    render(
      <Table
        columns={withActions()}
        data={rows}
        stickyActions
        selectedItems={[rows[0]]}
        rowHighlight={(row) => row.id === rows[1].id}
      />,
    );
    for (const name of [rows[0].name, rows[1].name]) {
      const cell = pinnedCell(name);
      const row = cell.closest("tr") as HTMLElement;
      // The pinned cell must not fall back to the plain surface: it carries the
      // selected/highlight wash its own row carries, so the row reads as one band.
      const shared = [...cell.classList].filter(
        (cls) => /^(dark:)?bg-/.test(cls) && row.classList.contains(cls),
      );
      expect(shared.length).toBeGreaterThan(0);
      expect(cell.className).not.toContain("bg-transparent");
    }
  });

  it("keeps a scrolled-under column's resize handle inside its own header cell", () => {
    // A pinned header cell wore `z-10`, and so did the resize handle of the column
    // scrolled beneath it. That handle lives in a `relative` cell whose z-index is
    // `auto` — which is not a stacking context — so the two met in the context
    // around the table, where tree order gave the later cell the win and the pin
    // let its grip and its 1px line through the cell's own tone. The fix is
    // containment rather than a bigger number: every header cell owns its context,
    // exactly as `.ui-table-sticky-cell` isolates a pinned body cell.
    const columns: TableColumn<Row>[] = [
      { id: "name", header: "Name", accessor: "name", sticky: "left", sortable: true },
      { id: "role", header: "Role", accessor: "role", sortable: true },
      { id: "age", header: "Age", accessor: "age" },
    ];
    const { container } = render(
      <Table columns={columns} data={rows} resizableColumns tone="rose" />,
    );
    const pinned = thByHeader(container, "Name");
    expect(pinned).toHaveClass("sticky", "left-0", "z-10");

    // The layer that used to arrive over the pin, living in a neighbouring cell.
    const neighbour = thByHeader(container, "Role");
    const handle = neighbour.querySelector('[class*="cursor-col-resize"]');
    expect(handle).not.toBeNull();
    expect(neighbour).toHaveClass("relative", "isolate");
    // A non-resizable cell has no handle today, and gets the containment anyway:
    // confining the cell is what stops any future positioned child escaping it.
    expect(thByHeader(container, "Age")).toHaveClass("isolate");
    for (const th of Array.from(container.querySelectorAll("thead th"))) {
      expect(th).toHaveClass("isolate");
    }
  });
});
