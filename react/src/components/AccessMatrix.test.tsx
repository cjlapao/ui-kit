import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import type { SVGProps } from "react";
import AccessMatrix from "./AccessMatrix";
import type { AccessMatrixPermission } from "./AccessMatrix";
import { registerIcons } from "../icons/customRegistry";
import { SURFACE_VARIANTS } from "../theme";

const PERMS: AccessMatrixPermission[] = [
  { group: "G1", resource: "ResA", action: "View", enabled: true },
  { group: "G1", resource: "ResA", action: "Delete", enabled: false },
  { group: "G1", resource: "ResB", action: "View", enabled: true },
  { group: "G2", resource: "ResA", action: "View", enabled: false },
];

const TEXT_PERMS: AccessMatrixPermission[] = [
  { group: "G1", resource: "ResA", action: "View", enabled: true, value: "Full control" },
  { group: "G1", resource: "ResA", action: "Delete", enabled: false, value: "Never" },
  // whitespace-only is no value at all — this cell must keep its icon
  { group: "G1", resource: "ResB", action: "View", enabled: true, value: "   " },
];

const resACount = () => screen.getAllByText("ResA").length;

describe("AccessMatrix", () => {
  it("renders group headers, rows, and one column per unique action", () => {
    const { container } = render(<AccessMatrix permissions={PERMS} />);
    expect(screen.getByText("G1")).toBeTruthy();
    expect(screen.getByText("G2")).toBeTruthy();
    // "ResA" appears once under G1 and once under G2
    expect(resACount()).toBe(2);
    // action column headers
    expect(screen.getByText("View")).toBeTruthy();
    expect(screen.getByText("Delete")).toBeTruthy();
    // it renders through Table → Panel
    expect(container.querySelector("section")).not.toBeNull();
  });

  it("renders every surface variant and forwards it to the panel", () => {
    for (const variant of SURFACE_VARIANTS) {
      const { container, unmount } = render(
        <AccessMatrix permissions={PERMS} variant={variant} />,
      );
      expect(
        container.querySelector("section")?.getAttribute("data-variant"),
      ).toBe(variant);
      unmount();
    }
  });

  it("forwards tone to the panel", () => {
    const { container } = render(<AccessMatrix permissions={PERMS} tone="blue" />);
    expect(container.querySelector("section")?.getAttribute("data-tone")).toBe(
      "blue",
    );
  });

  it("tints the group-header row and sticky cell in the table tone", () => {
    const { container } = render(
      <AccessMatrix permissions={PERMS} tone="rose" hoverable />,
    );
    const headerRow = Array.from(
      container.querySelectorAll("tbody tr"),
    ).find((t) => t.textContent?.includes("G1"))!;
    // group header sits darker than the zebra wash, hover sits darkest
    expect(headerRow.className).toContain("bg-rose-100");
    expect(headerRow.className).toContain("hover:bg-rose-300");
    expect(headerRow.className).toContain("border-rose-100");
    expect(headerRow.className).toContain("dark:border-rose-500/20");
    // the sticky Resource cell keeps the same tone base fill (opaque enough to scroll under)
    const headerCell = Array.from(container.querySelectorAll("td")).find(
      (td) => td.textContent?.includes("G1"),
    )!;
    expect(headerCell.className).toContain("bg-rose-100");
    expect(headerCell.className).toContain("dark:bg-rose-500/20");
    // and paints the bold GROUP hover (not a data-row hover) so the whole
    // row shifts as one
    expect(headerCell.className).toContain("group-hover:bg-rose-300");
    expect(headerCell.className).toContain(
      "dark:group-hover:bg-rose-500/35",
    );
  });

  it("keeps the group-row hover uniform on the sticky cell even when not hoverable", () => {
    // hoverable defaults to false: data rows get no hover fill, but the
    // group row is a control and must still shift as one — its sticky cell
    // carries the group-hover fill so the tr's hover doesn't only show
    // through the transparent cells to its right.
    const { container } = render(
      <AccessMatrix permissions={PERMS} tone="rose" />,
    );
    const headerCell = Array.from(container.querySelectorAll("td")).find(
      (td) => td.textContent?.includes("G1"),
    )!;
    expect(headerCell.className).toContain("bg-rose-100");
    expect(headerCell.className).toContain("group-hover:bg-rose-300");
    expect(headerCell.className).toContain("dark:group-hover:bg-rose-500/35");
    // the cell must transition in lockstep with the row (same class the tr
    // uses) or the two paint layers tear during the 150ms hover fill
    expect(headerCell.className).toContain("transition-colors");
    expect(headerCell.className).toContain("ease-out");
  });

  it("collapses a group when its header is clicked, and expands again", () => {
    render(<AccessMatrix permissions={PERMS} />);
    expect(resACount()).toBe(2); // G1::ResA + G2::ResA
    fireEvent.click(screen.getByText("G1"));
    // G1's rows hidden → only G2::ResA remains
    expect(resACount()).toBe(1);
    fireEvent.click(screen.getByText("G1"));
    expect(resACount()).toBe(2);
  });

  it("limits visible groups and reveals the rest via the Show more button", () => {
    render(<AccessMatrix permissions={PERMS} limit={1} />);
    expect(screen.getByText("G1")).toBeTruthy();
    expect(screen.queryByText("G2")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /show 1 more group/i }));
    expect(screen.getByText("G2")).toBeTruthy();
  });

  it("shows the empty state when there are no permissions", () => {
    render(<AccessMatrix permissions={[]} />);
    expect(screen.getByText("No permissions to display")).toBeTruthy();
  });

  it("applies the stickyBackground prop to normal-row sticky cells (regression)", () => {
    const { container } = render(
      <AccessMatrix permissions={PERMS} stickyBackground="bg-fuchsia-100" />,
    );
    const normalCell = Array.from(container.querySelectorAll("td")).find(
      (td) => td.textContent?.trim() === "ResA",
    );
    expect(normalCell).toBeTruthy();
    expect(normalCell?.className).toContain("bg-fuchsia-100");
    // group-header rows keep their own translucent background, not the prop
    const headerCell = Array.from(container.querySelectorAll("td")).find(
      (td) => td.textContent?.includes("G1"),
    );
    expect(headerCell?.className).not.toContain("bg-fuchsia-100");
  });

  it("carries the group row's bottom rule into its sticky cell (regression)", () => {
    const { container } = render(
      <AccessMatrix permissions={PERMS} tone="amber" />,
    );
    // The group row's bottom rule lives on the `tr`, painted at the row's
    // layer; the pinned cell — positioned, opaque base — paints above it, so
    // the rule died at the pinned column's edge while the rest of the row
    // kept it. The cell must wear the rule's shades itself (its ::before
    // paints them): a `dark:` variant could never match the pseudo's subject,
    // hence the custom-property pair on the cell.
    const headerCell = Array.from(container.querySelectorAll("td")).find(
      (td) => td.textContent?.includes("G1"),
    );
    expect(headerCell?.className).toContain(
      "[--ui-table-sticky-rule:var(--color-amber-100)]",
    );
    expect(headerCell?.className).toContain(
      "dark:[--ui-table-sticky-rule:color-mix(in_srgb,var(--color-amber-500)_20%,transparent)]",
    );
    // Normal rows carry no rule of their own — their divider is the border-top
    // of the row below, painted where the pin cannot reach it.
    const normalCell = Array.from(container.querySelectorAll("td")).find(
      (td) => td.textContent?.trim() === "ResA",
    );
    expect(normalCell?.className).not.toContain("--ui-table-sticky-rule");
  });

  it("accepts density, bordered, corner, and loading without crashing", () => {
    const { container } = render(
      <AccessMatrix
        permissions={PERMS}
        density="compact"
        bordered
        corner="rounded-lg"
        loading
        loadingMessage="Loading matrix…"
      />,
    );
    expect(container.querySelector("section")).not.toBeNull();
    expect(screen.getByText("Loading matrix…")).toBeTruthy();
  });

  it("forwards loaderType=progress with loaderProgress to the table", () => {
    const { container } = render(
      <AccessMatrix
        permissions={PERMS}
        loading
        loaderType="progress"
        loaderProgress={42}
      />,
    );
    // the progress bar reports its value to the accessibility tree
    expect(container.querySelector('[aria-valuenow="42"]')).toBeTruthy();
  });

  it("forwards loaderType=skeleton and renders the matrix-shaped skeleton", () => {
    const { container } = render(
      <AccessMatrix permissions={PERMS} loading loaderType="skeleton" />,
    );
    expect(container.querySelector("table")).toBeNull();
    expect(container.querySelector(".animate-pulse")).toBeTruthy();
  });

  it("lets the checkmark disagree with the card", () => {
    const { container } = render(
      <AccessMatrix permissions={PERMS} tone="rose" checkTone="emerald" />,
    );
    const tick = container.querySelector('[aria-label="Enabled"] svg')!;
    expect(tick.getAttribute("class")).toContain("text-emerald-500");
    expect(tick.getAttribute("class")).toContain("dark:text-emerald-400");
    // the card still answers in rose — the section, the band, the sticky cell
    expect(container.querySelector("section")?.getAttribute("data-tone")).toBe(
      "rose",
    );
    const headerRow = Array.from(
      container.querySelectorAll("tbody tr"),
    ).find((t) => t.textContent?.includes("G1"))!;
    expect(headerRow.className).toContain("bg-rose-100");
  });

  it("keeps the checkmark on the surface accent when it is not given a tone", () => {
    const { container } = render(
      <AccessMatrix permissions={PERMS} tone="rose" />,
    );
    const tick = container.querySelector('[aria-label="Enabled"] svg')!;
    expect(tick.getAttribute("class")).toContain("text-rose-500");
    expect(tick.getAttribute("class")).not.toContain("emerald");
  });

  it("resolves an explicit checkTone of \"none\" to the neutral accent", () => {
    const { container } = render(
      <AccessMatrix permissions={PERMS} tone="rose" checkTone="none" />,
    );
    const tick = container.querySelector('[aria-label="Enabled"] svg')!;
    expect(tick.getAttribute("class")).toContain("text-neutral-500");
  });

  it("recolours the disabled dash without touching its label", () => {
    const { container } = render(
      <AccessMatrix permissions={PERMS} dashTone="violet" />,
    );
    const dash = container.querySelector('[aria-label="Disabled"] svg')!;
    expect(dash.getAttribute("class")).toContain("text-violet-300");
    expect(dash.getAttribute("class")).toContain("dark:text-violet-600");
    // still announced as the refused state, colour or no colour
    expect(container.querySelector('[aria-label="Disabled"]')).toBeTruthy();
  });

  it("keeps the dash in its shipped slate when no dashTone is given", () => {
    // even when the tick has been made to disagree — two separate knobs
    const { container } = render(
      <AccessMatrix permissions={PERMS} tone="rose" checkTone="emerald" />,
    );
    const dash = container.querySelector('[aria-label="Disabled"] svg')!;
    expect(dash.getAttribute("class")).toContain("text-slate-300");
    expect(dash.getAttribute("class")).toContain("dark:text-slate-600");
  });

  it("stands a value's word in for the icons, and blanks for none", () => {
    const { container } = render(<AccessMatrix permissions={TEXT_PERMS} />);
    const texted = container.querySelectorAll("[data-access-cell=\"value\"]");
    expect(texted).toHaveLength(2); // the blank value is no value at all
    expect(texted[0].textContent).toBe("Full control");
    expect(texted[1].textContent).toBe("Never");
    // the blank-value cell kept its tick; the word cells themselves publish no icon
    expect(container.querySelectorAll('[aria-label="Enabled"]')).toHaveLength(1);
    for (const cell of container.querySelectorAll("[data-access-cell=\"value\"]")) {
      expect(cell.querySelector("[aria-label]")).toBeNull();
    }
  });

  it("tints a granted word one rung heavier than the tick, by checkTone", () => {
    const { container } = render(
      <AccessMatrix permissions={TEXT_PERMS} tone="rose" checkTone="emerald" />,
    );
    const word = container.querySelector('[data-access-cell="value"] span')!;
    expect(word.getAttribute("class")).toContain("text-emerald-600");
    expect(word.getAttribute("class")).toContain("dark:text-emerald-400");
    expect(word.getAttribute("class")).not.toContain("500");
  });

  it("keeps a refused word legibly muted, unless dashTone says otherwise", () => {
    const { container } = render(<AccessMatrix permissions={TEXT_PERMS} />);
    const words = container.querySelectorAll("[data-access-cell=\"value\"] span");
    expect(words[1].textContent).toBe("Never");
    // no dashTone: the kit's standard muted text, not the dash icon's faint 300
    expect(words[1].getAttribute("class")).toContain("text-neutral-500");
    expect(words[1].getAttribute("class")).toContain("dark:text-neutral-400");

    const { container: tinted } = render(
      <AccessMatrix permissions={TEXT_PERMS} dashTone="violet" />,
    );
    const tintedWords = tinted.querySelectorAll("[data-access-cell=\"value\"] span");
    expect(tintedWords[1].getAttribute("class")).toContain("text-violet-500");
    expect(tintedWords[1].getAttribute("class")).toContain("dark:text-violet-400");
  });

  it("keeps a clipped word whole as a tooltip and off the column's back", () => {
    const { container } = render(<AccessMatrix permissions={TEXT_PERMS} />);
    const word = container.querySelector('[data-access-cell="value"] span')!;
    expect(word.getAttribute("title")).toBe("Full control");
    const cls = word.getAttribute("class")!;
    expect(cls).toContain("max-w-40");
    expect(cls).toContain("truncate");
    expect(cls).toContain("text-sm");
  });

  /* ── comparison states ─────────────────────────────────────────────── */

  // `enabled` stays required, so these entries carry a plausible one — and
  // Pro/SSO deliberately disagrees with its state to pin the precedence.
  const STATE_PERMS: AccessMatrixPermission[] = [
    { group: "Features", resource: "Cursors", action: "Pro", enabled: true, state: "yes" },
    { group: "Features", resource: "Cursors", action: "Free", enabled: true, state: "partial" },
    { group: "Features", resource: "SSO", action: "Pro", enabled: true, state: "no" },
    { group: "Features", resource: "SSO", action: "Free", enabled: false, state: "na" },
  ];

  const tickPath = (cell: Element) =>
    cell.querySelector('path[d^="M6.5"]') !== null;
  const tildePath = (cell: Element) =>
    cell.querySelector('path[d^="M6.2 10.5q"]') !== null;
  const dashPath = (cell: Element) =>
    cell.querySelector('path[d="M6 10h8"]') !== null;
  const loneDot = (cell: Element) =>
    cell.querySelector('circle[r="1.75"]') !== null;
  const marked = (container: HTMLElement, label: string) =>
    container.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;

  it("lets state pick the mark, and lets it win over enabled", () => {
    const { container } = render(<AccessMatrix permissions={STATE_PERMS} />);
    expect(tickPath(marked(container, "Enabled")!)).toBe(true);
    expect(tildePath(marked(container, "Partial")!)).toBe(true);
    // SSO/Pro is enabled:true yet says no — the dash, not the tick.
    expect(dashPath(marked(container, "Disabled")!)).toBe(true);
    expect(loneDot(marked(container, "Not applicable")!)).toBe(true);
    // The dot carries no ring: the r=9 disc belongs to the tick family alone.
    expect(marked(container, "Not applicable")!.querySelector('circle[r="9"]')).toBeNull();
  });

  it("paints the shipped two states when no entry says state", () => {
    const { container } = render(<AccessMatrix permissions={PERMS} />);
    expect(tickPath(marked(container, "Enabled")!)).toBe(true);
    expect(dashPath(marked(container, "Disabled")!)).toBe(true);
    expect(marked(container, "Partial")).toBeNull();
    expect(marked(container, "Not applicable")).toBeNull();
  });

  it("keeps the word above both marks and rung-ladders it by state", () => {
    const WORDS: AccessMatrixPermission[] = [
      { group: "G", resource: "R", action: "View", enabled: true, state: "yes", value: "Included" },
      { group: "G", resource: "R", action: "Edit", enabled: true, state: "partial", value: "Limited seats" },
    ];
    const { container } = render(<AccessMatrix permissions={WORDS} tone="emerald" />);
    expect(container.querySelector('[data-access-cell="value"]')).not.toBeNull();
    expect(marked(container, "Enabled")).toBeNull();
    expect(marked(container, "Partial")).toBeNull();
    const words = Array.from(container.querySelectorAll('[data-access-cell="value"] span'));
    // the yes-word keeps the heavy 600; the partial-word never does
    expect(words[0].getAttribute("class")).toContain("text-emerald-600");
    expect(words[1].getAttribute("class")).toContain("text-emerald-500");
    expect(words[1].getAttribute("class")).not.toContain("text-emerald-600");
  });

  it("announces the shipped words and takes comparison ones", () => {
    const { container, rerender } = render(<AccessMatrix permissions={STATE_PERMS} />);
    expect(marked(container, "Enabled")).not.toBeNull();
    expect(marked(container, "Partial")).not.toBeNull();
    expect(marked(container, "Disabled")).not.toBeNull();
    expect(marked(container, "Not applicable")).not.toBeNull();
    rerender(
      <AccessMatrix
        permissions={STATE_PERMS}
        stateLabels={{ yes: "Yes", partial: "Limited", no: "No", na: "—" }}
      />,
    );
    expect(marked(container, "Enabled")).toBeNull();
    expect(marked(container, "Yes")).not.toBeNull();
    expect(marked(container, "Limited")).not.toBeNull();
    expect(marked(container, "No")).not.toBeNull();
    expect(marked(container, "—")).not.toBeNull();
  });

  it("inherits the partial hue from the tick and the na hue from the dash", () => {
    const cls = (container: HTMLElement, label: string) =>
      marked(container, label)!.querySelector("svg")!.getAttribute("class")!;
    const { container, rerender } = render(
      <AccessMatrix permissions={STATE_PERMS} tone="emerald" />,
    );
    // tick and tilde one family (500), dash and dot the other (faint 300)
    expect(cls(container, "Enabled")).toContain("text-emerald-500");
    expect(cls(container, "Partial")).toContain("text-emerald-500");
    expect(cls(container, "Disabled")).toContain("text-slate-300");
    expect(cls(container, "Not applicable")).toContain("text-slate-300");
    // set the dash: the dot follows it; the tick's family is untouched
    rerender(<AccessMatrix permissions={STATE_PERMS} tone="emerald" dashTone="amber" />);
    expect(cls(container, "Disabled")).toContain("text-amber-300");
    expect(cls(container, "Not applicable")).toContain("text-amber-300");
    // set the dot: only the dot moves
    rerender(
      <AccessMatrix
        permissions={STATE_PERMS}
        tone="emerald"
        dashTone="amber"
        naTone="rose"
      />,
    );
    expect(cls(container, "Not applicable")).toContain("text-rose-300");
    expect(cls(container, "Disabled")).toContain("text-amber-300");
    // set the tilde: only the tilde moves
    rerender(
      <AccessMatrix
        permissions={STATE_PERMS}
        tone="emerald"
        dashTone="amber"
        naTone="rose"
        partialTone="sky"
      />,
    );
    expect(cls(container, "Partial")).toContain("text-sky-500");
    expect(cls(container, "Enabled")).toContain("text-emerald-500");
  });

  it("lets an entry's tone re-tint its own cell only", () => {
    const TONED: AccessMatrixPermission[] = [
      { group: "G", resource: "A", action: "View", enabled: true, tone: "amber" },
      { group: "G", resource: "B", action: "View", enabled: true },
      { group: "G", resource: "C", action: "View", enabled: false, tone: "none" },
    ];
    const { container } = render(<AccessMatrix permissions={TONED} tone="emerald" />);
    const ticks = Array.from(container.querySelectorAll('[aria-label="Enabled"] svg'));
    expect(ticks[0].getAttribute("class")).toContain("text-amber-500");
    expect(ticks[1].getAttribute("class")).toContain("text-emerald-500");
    // "none" is the neutral accent, as everywhere in the kit — and a refused
    // entry's own hue lands on the faint 300 rung
    expect(marked(container, "Disabled")!.querySelector("svg")!.getAttribute("class")).toContain(
      "text-neutral-300",
    );
  });

  it("resolves icon overrides through the registry and falls back when lost", () => {
    const SentinelGlyph = (props: SVGProps<SVGSVGElement>) => (
      <svg viewBox="0 0 24 24" {...props}>
        <path data-testid="sentinel-glyph" fill="currentColor" d="M2 2h20v20H2z" />
      </svg>
    );
    const cleanup = registerIcons({ MatrixSentinel: SentinelGlyph });
    try {
      const { container } = render(
        <AccessMatrix permissions={PERMS} tone="emerald" checkIcon="MatrixSentinel" />,
      );
      const cell = marked(container, "Enabled")!;
      expect(cell.querySelector('[data-testid="sentinel-glyph"]')).not.toBeNull();
      // the cell's own accessible span still leads, and its tint reaches the glyph
      expect(cell.outerHTML).toContain("text-emerald-500");
      expect(tickPath(cell)).toBe(false);
    } finally {
      cleanup();
    }
    // a name the registry never knew keeps the shipped mark
    const { container } = render(
      <AccessMatrix permissions={PERMS} checkIcon="NoSuchGlyphAnywhere" />,
    );
    expect(tickPath(marked(container, "Enabled")!)).toBe(true);
  });

  it("replaces every mark family with its own glyph", () => {
    const cleanup = registerIcons({
      MatrixSentinelA: (props: SVGProps<SVGSVGElement>) => (
        <svg viewBox="0 0 24 24" {...props}><path data-testid="a" d="M1 1h1" /></svg>
      ),
      MatrixSentinelB: (props: SVGProps<SVGSVGElement>) => (
        <svg viewBox="0 0 24 24" {...props}><path data-testid="b" d="M1 1h1" /></svg>
      ),
      MatrixSentinelC: (props: SVGProps<SVGSVGElement>) => (
        <svg viewBox="0 0 24 24" {...props}><path data-testid="c" d="M1 1h1" /></svg>
      ),
      MatrixSentinelD: (props: SVGProps<SVGSVGElement>) => (
        <svg viewBox="0 0 24 24" {...props}><path data-testid="d" d="M1 1h1" /></svg>
      ),
    });
    try {
      const { container } = render(
        <AccessMatrix
          permissions={STATE_PERMS}
          checkIcon="MatrixSentinelA"
          dashIcon="MatrixSentinelB"
          partialIcon="MatrixSentinelC"
          naIcon="MatrixSentinelD"
        />,
      );
      expect(marked(container, "Enabled")!.querySelector('[data-testid="a"]')).not.toBeNull();
      expect(marked(container, "Disabled")!.querySelector('[data-testid="b"]')).not.toBeNull();
      expect(marked(container, "Partial")!.querySelector('[data-testid="c"]')).not.toBeNull();
      expect(marked(container, "Not applicable")!.querySelector('[data-testid="d"]')).not.toBeNull();
    } finally {
      cleanup();
    }
  });
});
