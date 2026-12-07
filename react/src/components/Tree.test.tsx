import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import Tree, { collectExpandableIds, type TreeItem } from "./Tree";

const items: TreeItem[] = [
  {
    id: "docs",
    label: "Documents",
    children: [
      { id: "report", label: "Report.pdf" },
      { id: "notes", label: "Notes.txt" },
    ],
  },
  { id: "music", label: "Music" },
];

const rowLabel = (label: string) =>
  screen.getByRole("treeitem", { name: label });

const chevronOf = (row: HTMLElement) =>
  row.querySelector("button") as HTMLButtonElement;

describe("Tree — rendering and expansion", () => {
  it("renders top-level items and hides collapsed children", () => {
    render(<Tree items={items} ariaLabel="Files" />);
    expect(rowLabel("Documents")).toBeTruthy();
    expect(rowLabel("Music")).toBeTruthy();
    expect(screen.queryByRole("treeitem", { name: "Report.pdf" })).toBeNull();
  });

  it("expands a branch when its chevron is clicked", () => {
    render(<Tree items={items} />);
    const row = rowLabel("Documents");
    expect(row).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(chevronOf(row));
    expect(row).toHaveAttribute("aria-expanded", "true");
    expect(rowLabel("Report.pdf")).toBeTruthy();
    expect(rowLabel("Notes.txt")).toBeTruthy();
  });

  it("hides children of a leaf and exposes no toggle for it", () => {
    render(<Tree items={items} />);
    const row = rowLabel("Music");
    expect(row.querySelector("button")).toBeNull();
    expect(row).not.toHaveAttribute("aria-expanded");
  });

  it("honours defaultExpandedIds on first render", () => {
    render(<Tree items={items} defaultExpandedIds={["docs"]} />);
    expect(rowLabel("Report.pdf")).toBeTruthy();
  });

  it("stays controlled: internal toggles only report back", () => {
    const onExpandedChange = vi.fn();
    const { rerender } = render(
      <Tree
        items={items}
        expandedIds={[]}
        onExpandedChange={onExpandedChange}
      />,
    );
    fireEvent.click(chevronOf(rowLabel("Documents")));
    expect(onExpandedChange).toHaveBeenCalledWith(["docs"]);
    expect(screen.queryByRole("treeitem", { name: "Report.pdf" })).toBeNull();

    rerender(
      <Tree items={items} expandedIds={["docs"]} onExpandedChange={onExpandedChange} />,
    );
    expect(rowLabel("Report.pdf")).toBeTruthy();
  });

  it("fires onToggle with the node and its new state", () => {
    const onToggle = vi.fn();
    render(<Tree items={items} onToggle={onToggle} />);
    fireEvent.click(chevronOf(rowLabel("Documents")));
    expect(onToggle).toHaveBeenCalledWith(
      expect.objectContaining({ id: "docs" }),
      true,
    );
  });
});

describe("Tree — selection", () => {
  it("ignores row clicks in none mode", () => {
    const onSelectionChange = vi.fn();
    render(<Tree items={items} onSelectionChange={onSelectionChange} />);
    fireEvent.click(rowLabel("Music"));
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  it("keeps a single node selected in single mode", () => {
    const onSelectionChange = vi.fn();
    render(
      <Tree
        items={items}
        selectionMode="single"
        defaultExpandedIds={["docs"]}
        onSelectionChange={onSelectionChange}
      />,
    );
    fireEvent.click(rowLabel("Report.pdf"));
    expect(rowLabel("Report.pdf")).toHaveAttribute("aria-selected", "true");
    fireEvent.click(rowLabel("Notes.txt"));
    expect(rowLabel("Notes.txt")).toHaveAttribute("aria-selected", "true");
    expect(rowLabel("Report.pdf")).toHaveAttribute("aria-selected", "false");
    expect(onSelectionChange).toHaveBeenLastCalledWith(["notes"]);
  });

  it("toggles members in and out in multiple mode", () => {
    const onSelectionChange = vi.fn();
    render(
      <Tree
        items={items}
        selectionMode="multiple"
        defaultExpandedIds={["docs"]}
        onSelectionChange={onSelectionChange}
      />,
    );
    expect(screen.getByRole("tree")).toHaveAttribute(
      "aria-multiselectable",
      "true",
    );
    fireEvent.click(rowLabel("Report.pdf"));
    fireEvent.click(rowLabel("Notes.txt"));
    expect(onSelectionChange).toHaveBeenLastCalledWith(["report", "notes"]);
    fireEvent.click(rowLabel("Report.pdf"));
    expect(onSelectionChange).toHaveBeenLastCalledWith(["notes"]);
    expect(rowLabel("Report.pdf")).toHaveAttribute("aria-selected", "false");
  });

  it("marks checkbox rows and derives the parent indeterminate state", () => {
    render(
      <Tree
        items={items}
        selectionMode="checkbox"
        defaultExpandedIds={["docs"]}
        defaultSelectedIds={["report"]}
      />,
    );
    expect(rowLabel("Report.pdf")).toHaveAttribute("aria-checked", "true");
    expect(rowLabel("Notes.txt")).toHaveAttribute("aria-checked", "false");
    expect(rowLabel("Documents")).toHaveAttribute("aria-checked", "mixed");
  });

  it("reads a parent as checked once every child is checked", () => {
    render(
      <Tree
        items={items}
        selectionMode="checkbox"
        defaultExpandedIds={["docs"]}
        defaultSelectedIds={["report"]}
      />,
    );
    fireEvent.click(rowLabel("Notes.txt"));
    expect(rowLabel("Documents")).toHaveAttribute("aria-checked", "true");
    expect(rowLabel("Report.pdf")).toHaveAttribute("aria-checked", "true");
  });

  it("does not select disabled rows", () => {
    const onSelectionChange = vi.fn();
    render(
      <Tree
        items={[{ id: "locked", label: "Locked", disabled: true }]}
        selectionMode="single"
        onSelectionChange={onSelectionChange}
      />,
    );
    fireEvent.click(rowLabel("Locked"));
    expect(onSelectionChange).not.toHaveBeenCalled();
    expect(rowLabel("Locked")).toHaveAttribute("aria-disabled", "true");
  });
});

describe("Tree — filter", () => {
  it("keeps only matching branches and renders them expanded", () => {
    render(<Tree items={items} filter="report" />);
    expect(rowLabel("Documents")).toBeTruthy();
    expect(rowLabel("Report.pdf")).toBeTruthy();
    expect(screen.queryByRole("treeitem", { name: "Notes.txt" })).toBeNull();
    expect(screen.queryByRole("treeitem", { name: "Music" })).toBeNull();
  });

  it("matches case-insensitively", () => {
    render(<Tree items={items} filter="rEpOrT" />);
    expect(rowLabel("Report.pdf")).toBeTruthy();
  });

  it("renders the empty message when nothing matches", () => {
    render(
      <Tree items={items} filter="zzz" emptyMessage="No items found." />,
    );
    expect(screen.getByText("No items found.")).toBeTruthy();
    expect(screen.queryAllByRole("treeitem")).toHaveLength(0);
  });
});

describe("Tree — keyboard", () => {
  it("moves focus with the arrow keys and skips collapsed branches", () => {
    render(<Tree items={items} defaultExpandedIds={["docs"]} />);
    const docs = rowLabel("Documents");
    docs.focus();
    expect(docs).toHaveFocus();

    fireEvent.keyDown(docs, { key: "ArrowDown" });
    expect(rowLabel("Report.pdf")).toHaveFocus();

    fireEvent.keyDown(rowLabel("Report.pdf"), { key: "ArrowUp" });
    expect(rowLabel("Documents")).toHaveFocus();

    fireEvent.keyDown(rowLabel("Documents"), { key: "End" });
    expect(rowLabel("Music")).toHaveFocus();

    fireEvent.keyDown(rowLabel("Music"), { key: "Home" });
    expect(rowLabel("Documents")).toHaveFocus();
  });

  it("expands with ArrowRight and collapses with ArrowLeft", () => {
    render(<Tree items={items} />);
    const docs = rowLabel("Documents");
    docs.focus();

    fireEvent.keyDown(docs, { key: "ArrowRight" });
    expect(docs).toHaveAttribute("aria-expanded", "true");
    expect(rowLabel("Report.pdf")).toBeTruthy();

    fireEvent.keyDown(docs, { key: "ArrowLeft" });
    expect(docs).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("treeitem", { name: "Report.pdf" })).toBeNull();
  });

  it("moves to the parent with ArrowLeft from a child", () => {
    render(<Tree items={items} defaultExpandedIds={["docs"]} />);
    const report = rowLabel("Report.pdf");
    report.focus();
    fireEvent.keyDown(report, { key: "ArrowLeft" });
    expect(rowLabel("Documents")).toHaveFocus();
  });

  it("selects the focused row with Space and Enter", () => {
    render(
      <Tree items={items} selectionMode="single" defaultExpandedIds={["docs"]} />,
    );
    const report = rowLabel("Report.pdf");
    report.focus();

    fireEvent.keyDown(report, { key: " " });
    expect(report).toHaveAttribute("aria-selected", "true");

    const music = rowLabel("Music");
    music.focus();
    fireEvent.keyDown(music, { key: "Enter" });
    expect(music).toHaveAttribute("aria-selected", "true");
    expect(report).toHaveAttribute("aria-selected", "false");
  });
});

describe("Tree — shape", () => {
  it("collectExpandableIds lists branch ids in tree order", () => {
    expect(collectExpandableIds(items)).toEqual(["docs"]);
    expect(
      collectExpandableIds([
        { id: "a", label: "A", children: [{ id: "b", label: "B" }] },
        { id: "c", label: "C" },
      ]),
    ).toEqual(["a"]);
  });

  it("renders the empty message for an empty tree", () => {
    render(<Tree items={[]} emptyMessage="Nothing here." />);
    expect(screen.getByText("Nothing here.")).toBeTruthy();
  });

  it("stamps ARIA position attributes on the rows", () => {
    render(<Tree items={items} defaultExpandedIds={["docs"]} />);
    const report = rowLabel("Report.pdf");
    expect(report).toHaveAttribute("aria-level", "2");
    expect(report).toHaveAttribute("aria-setsize", "2");
    expect(report).toHaveAttribute("aria-posinset", "1");
  });
});

describe("Tree — activation and click-to-toggle", () => {
  it("does nothing on double-click while onActivate is absent", () => {
    render(<Tree items={items} rowClickToggles />);
    const docs = rowLabel("Documents");
    fireEvent.click(docs);
    fireEvent.click(docs);
    fireEvent.dblClick(docs);
    // The pair cancelled itself: the fold is back as found.
    expect(docs).toHaveAttribute("aria-expanded", "false");
  });

  it("fires onActivate on row double-click", () => {
    const onActivate = vi.fn();
    render(<Tree items={items} onActivate={onActivate} />);
    fireEvent.dblClick(rowLabel("Music"));
    expect(onActivate).toHaveBeenCalledWith(
      expect.objectContaining({ id: "music" }),
    );
  });

  it("fires onActivate on Enter while Space stays pure selection", () => {
    const onActivate = vi.fn();
    render(<Tree items={items} selectionMode="single" onActivate={onActivate} />);
    const music = rowLabel("Music");
    music.focus();

    fireEvent.keyDown(music, { key: " " });
    expect(onActivate).not.toHaveBeenCalled();
    expect(music).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(music, { key: "Enter" });
    expect(onActivate).toHaveBeenCalledTimes(1);
    expect(onActivate).toHaveBeenCalledWith(expect.objectContaining({ id: "music" }));
  });

  it("never activates a disabled row", () => {
    const onActivate = vi.fn();
    render(
      <Tree
        items={[{ id: "x", label: "Locked", disabled: true }]}
        onActivate={onActivate}
      />,
    );
    fireEvent.dblClick(rowLabel("Locked"));
    expect(onActivate).not.toHaveBeenCalled();
  });

  it("leaves clicks byte-identical while rowClickToggles is off", () => {
    render(<Tree items={items} selectionMode="single" />);
    const docs = rowLabel("Documents");
    fireEvent.click(docs);
    fireEvent.click(docs);
    expect(docs).toHaveAttribute("aria-expanded", "false");
  });

  it("opens and shuts a branch from the row when rowClickToggles is on", () => {
    render(<Tree items={items} selectionMode="single" rowClickToggles />);
    const docs = rowLabel("Documents");
    fireEvent.click(docs);
    expect(docs).toHaveAttribute("aria-expanded", "true");
    expect(rowLabel("Report.pdf")).toBeTruthy();
    expect(docs).toHaveAttribute("aria-selected", "true");
    fireEvent.click(docs);
    expect(docs).toHaveAttribute("aria-expanded", "false");
  });

  it("keeps the chevron expand-only beside row toggling", () => {
    const onSelectionChange = vi.fn();
    render(
      <Tree
        items={items}
        selectionMode="single"
        rowClickToggles
        onSelectionChange={onSelectionChange}
      />,
    );
    fireEvent.click(chevronOf(rowLabel("Documents")));
    expect(rowLabel("Documents")).toHaveAttribute("aria-expanded", "true");
    expect(onSelectionChange).not.toHaveBeenCalled();
  });

  it("leaves the fold exactly as it was when clicks pair on one row", () => {
    vi.useFakeTimers();
    try {
      const onSelectionChange = vi.fn();
      render(
        <Tree
          items={items}
          selectionMode="multiple"
          rowClickToggles
          onSelectionChange={onSelectionChange}
        />,
      );
      const docs = rowLabel("Documents");
      fireEvent.click(docs);
      expect(docs).toHaveAttribute("aria-expanded", "true");
      fireEvent.click(docs);
      expect(docs).toHaveAttribute("aria-expanded", "false");
      // Selection is whatever the first click made it — the tail does not
      // re-toggle it, so a double-click cannot select-and-deselect.
      expect(onSelectionChange).toHaveBeenCalledTimes(1);
      expect(onSelectionChange).toHaveBeenCalledWith(["docs"]);
      expect(docs).toHaveAttribute("aria-selected", "true");
    } finally {
      vi.useRealTimers();
    }
  });

  it("treats clicks outside the pairing window as two single clicks", () => {
    vi.useFakeTimers();
    try {
      const onSelectionChange = vi.fn();
      render(
        <Tree
          items={items}
          selectionMode="multiple"
          rowClickToggles
          onSelectionChange={onSelectionChange}
        />,
      );
      const docs = rowLabel("Documents");
      fireEvent.click(docs);
      vi.advanceTimersByTime(400);
      fireEvent.click(docs);
      expect(docs).toHaveAttribute("aria-expanded", "false");
      expect(onSelectionChange).toHaveBeenCalledTimes(2);
      expect(docs).toHaveAttribute("aria-selected", "false");
    } finally {
      vi.useRealTimers();
    }
  });

  it("skips fold toggling from clicks while a filter holds the branch open", () => {
    const onExpandedChange = vi.fn();
    render(
      <Tree
        items={items}
        rowClickToggles
        filter="Report"
        onExpandedChange={onExpandedChange}
      />,
    );
    const docs = rowLabel("Documents");
    // Filtered branches render expanded regardless of state; a click must
    // not touch the expansion state underneath.
    fireEvent.click(docs);
    fireEvent.click(docs);
    expect(onExpandedChange).not.toHaveBeenCalled();
    expect(docs).toHaveAttribute("aria-expanded", "true");
  });
});

/* ── trailing tags ───────────────────────────────────────────────────────── */

const tagged: TreeItem[] = [
  {
    id: "review",
    label: "qa/review.md",
    trailing: [
      { label: "modified", tone: "neutral", title: "Modified in working tree" },
      { label: "+1", tone: "green" },
      { label: "−1", tone: "red" },
    ],
  },
  { id: "clean", label: "clean.md" },
  { id: "untracked", label: "untracked.md", trailing: [{ label: "new" }] },
];

describe("Tree — trailing tags", () => {
  it("renders the pills after the label, right-aligned, with tone colours and tooltip", () => {
    render(<Tree items={tagged} ariaLabel="Files" />);
    const row = rowLabel("qa/review.md");
    const group = row.lastElementChild as HTMLElement;
    expect(group.className).toContain("ml-auto");
    const pills = Array.from(group.children) as HTMLElement[];
    expect(pills.map((pill) => pill.textContent)).toEqual([
      "modified",
      "+1",
      "−1",
    ]);
    expect(pills[0].className).toContain("bg-neutral-200/70");
    expect(pills[1].className).toContain("bg-green-100");
    expect(pills[2].className).toContain("bg-red-100");
    expect(pills[0].title).toBe("Modified in working tree");
  });

  it("defaults an untoned tag to neutral", () => {
    render(<Tree items={tagged} ariaLabel="Files" />);
    expect(screen.getByText("new").className).toContain("bg-neutral-200/70");
  });

  it("leaves a row without tags exactly as it was", () => {
    render(<Tree items={tagged} ariaLabel="Files" />);
    expect(
      rowLabel("clean.md").querySelector("[class*='ml-auto']"),
    ).toBeNull();
  });

  it("sizes the pills with the row density", () => {
    const { rerender } = render(<Tree items={tagged} ariaLabel="Files" />);
    expect(screen.getByText("+1").className).toContain("text-xs");
    rerender(<Tree items={tagged} ariaLabel="Files" size="sm" />);
    expect(screen.getByText("+1").className).toContain("text-[10px]");
  });

  it("tags are decoration: the filter matches labels only, never pills", () => {
    render(<Tree items={tagged} filter="modified" ariaLabel="Files" />);
    expect(screen.queryByRole("treeitem")).toBeNull();
  });

  it("the row keeps its bare label as its accessible name", () => {
    render(<Tree items={tagged} ariaLabel="Files" />);
    // rowLabel queries by accessible name: finding the row by label alone
    // proves the pills did not leak into the name.
    expect(rowLabel("qa/review.md")).toHaveAttribute(
      "aria-label",
      "qa/review.md",
    );
  });
});

/* ------------------------------------------------------------------------- *
 * Row variant: the chosen row's fill and the unchosen row's hover come from
 * the shared theme ladder — soft is the historic path and must not move a
 * pixel, solid borrows the kit's glyph-fill recipe, and hover follows tone.
 * ------------------------------------------------------------------------- */
describe("Tree — row variant", () => {
  const classesOf = (label: string) => rowLabel(label).className;

  const selectedProps = {
    selectionMode: "single" as const,
    defaultExpandedIds: ["docs"],
    defaultSelectedIds: ["report"],
  };

  it("keeps the wash and toned copy on the chosen row by default", () => {
    render(<Tree items={items} ariaLabel="Files" {...selectedProps} />);
    const cls = classesOf("Report.pdf");
    expect(cls).toContain("bg-blue-50/80");
    expect(cls).toContain("text-blue-800");
    expect(cls).toContain("dark:bg-blue-500/10");
    expect(cls).toContain("dark:text-blue-300");
    // An unchosen row warms to the tone under the pointer, not to grey.
    const idle = classesOf("Music");
    expect(idle).toContain("hover:bg-blue-100/70");
    expect(idle).toContain("dark:hover:bg-blue-500/15");
  });

  it("fills the chosen row with the glyph-fill recipe under solid", () => {
    render(
      <Tree items={items} ariaLabel="Files" variant="solid" {...selectedProps} />,
    );
    const cls = classesOf("Report.pdf");
    expect(cls).toContain("bg-blue-700");
    expect(cls).toContain("text-white");
    expect(cls).toContain("dark:bg-blue-400");
    expect(cls).toContain("dark:text-blue-950");
    // Hover previews the fill instead of committing to it.
    const idle = classesOf("Music");
    expect(idle).toContain("hover:bg-blue-500/25");
    expect(idle).toContain("dark:hover:bg-blue-400/25");
  });

  it("keeps a neutral panel grey on hover — the no-op path", () => {
    render(
      <Tree items={items} ariaLabel="Files" tone="neutral" {...selectedProps} />,
    );
    const idle = classesOf("Music");
    expect(idle).toContain("hover:bg-neutral-100/70");
    expect(idle).toContain("dark:hover:bg-neutral-800/50");
    expect(classesOf("Report.pdf")).toContain("bg-neutral-50/80");
  });

  it("turns the checkbox white against a solid fill, the tone as ink", () => {
    const checkboxIn = (label: string) =>
      rowLabel(label).querySelector(
        "span[class*='place-items-center']",
      ) as HTMLElement;
    render(
      <Tree
        items={items}
        ariaLabel="Files"
        selectionMode="checkbox"
        variant="solid"
        defaultExpandedIds={["docs"]}
        defaultSelectedIds={["report"]}
      />,
    );
    // Checked on a solid row: a white disc the tone prints on, not the row's
    // own fill wearing itself.
    const box = checkboxIn("Report.pdf");
    expect(box.className).toContain("border-white/70");
    expect(box.className).toContain("bg-white");
    expect(box.querySelector("svg")?.getAttribute("class")).toContain(
      "text-blue-700",
    );
    // Unchecked stays the resting outline — nothing to invert.
    expect(checkboxIn("Music").className).toContain("border-neutral-300");
  });

  it("keeps the tone-filled box on a soft row", () => {
    render(
      <Tree
        items={items}
        ariaLabel="Files"
        selectionMode="checkbox"
        defaultExpandedIds={["docs"]}
        defaultSelectedIds={["report"]}
      />,
    );
    const box = rowLabel("Report.pdf").querySelector(
      "span[class*='place-items-center']",
    ) as HTMLElement;
    expect(box.className).toContain("bg-blue-700");
  });
});
