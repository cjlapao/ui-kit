import { describe, it, expect, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import PanelListPlayground from "./PanelListPlayground";
import { TASK_COUNT, reorderReports } from "./panelListFixture";
import { ROWS_DEFAULT } from "./panelListStage";

/**
 * The preview is the snippet's other half: it must mount the same rows the
 * Code view prints, keep the order in the page's own state, and obey the
 * rules the component actually makes — grips only on draggable rows (:666,
 * :747,:785-811), the drop reported through `onReorder` alone (:534,:538), and an
 * `Esc` that cancels in silence because the host never held the order.
 */

const stageOf = (view: HTMLElement): HTMLElement => {
  const node = view.querySelector(".min-h-44");
  if (!node) throw new Error("no Playground preview stage (.min-h-44)");
  return node as HTMLElement;
};

const rowIds = (view: HTMLElement): string[] =>
  [...stageOf(view).querySelectorAll("[data-pl-row]")].map((node) =>
    node.getAttribute("data-pl-row") as string,
  );

const grips = (view: HTMLElement): HTMLElement[] => [
  ...stageOf(view).querySelectorAll<HTMLElement>("[data-pl-grip]"),
];

const gripIn = (view: HTMLElement, id: string): HTMLElement | undefined => {
  const row = stageOf(view).querySelector(`[data-pl-row="${id}"]`);
  return (row?.querySelector("[data-pl-grip]") ?? undefined) as
    | HTMLElement
    | undefined;
};

/** The `Control` div that owns a field's label — so option clicks cannot
 * hit a same-worded option inside another field's `<select>`. */
const fieldControl = (fieldLabel: string): HTMLElement => {
  const control = screen.getByText(fieldLabel).closest("div");
  if (!control) throw new Error(`no control rendered for "${fieldLabel}"`);
  return control as HTMLElement;
};

const chooseOption = (
  fieldLabel: string,
  optionLabel: string,
  optionValue = optionLabel,
): void => {
  const control = fieldControl(fieldLabel);
  const button = [...control.querySelectorAll("button")].find(
    (node) => node.textContent === optionLabel,
  );
  if (button) {
    fireEvent.click(button);
    return;
  }
  const select = control.querySelector("select") as HTMLSelectElement | null;
  if (!select) throw new Error(`no control for "${fieldLabel}" → "${optionLabel}"`);
  fireEvent.change(select, { target: { value: optionValue } });
};

const flipToggle = (label: string): void => {
  fireEvent.click(screen.getByText(label));
};

beforeEach(() => {
  reorderReports.length = 0;
});

describe("panel-list preview", () => {
  it("mounts the five rows the Code view opens on, in order", () => {
    const view = render(<PanelListPlayground />).container;
    expect(rowIds(view)).toEqual([
      "deploy",
      "review",
      "triage",
      "backup",
      "changelog",
    ]);
    // The row bodies are the fixture's, not placeholders.
    expect(stageOf(view).textContent).toContain("Review PR #482");
    expect(stageOf(view).textContent).toContain("Waiting");
    expect(Number(ROWS_DEFAULT)).toBe(5);
  });

  it("reorders through onReorder only — the page's state moves, nothing else does (:523-548)", () => {
    const view = render(<PanelListPlayground />).container;
    const grip = grips(view)[1]; // the review row's handle
    expect(grip.getAttribute("aria-label")).toBe("Reorder Review PR #482");

    fireEvent.keyDown(grip, { key: "Enter" });
    expect(stageOf(view).textContent).toContain(
      "Picked up Review PR #482, row 2 of 5",
    );

    fireEvent.keyDown(grip, { key: "ArrowDown" });
    expect(stageOf(view).textContent).toContain("Row 3 of 5");

    fireEvent.keyDown(grip, { key: "Enter" });
    // The host re-rendered from the callback — and the callback is the only
    // door: exactly one report, in the new order (:538).
    expect(rowIds(view)).toEqual([
      "deploy",
      "triage",
      "review",
      "backup",
      "changelog",
    ]);
    expect(reorderReports).toEqual([
      ["deploy", "triage", "review", "backup", "changelog"],
    ]);
  });

  it("Esc cancels in silence — there is no host order to put back (:622-628)", () => {
    const view = render(<PanelListPlayground />).container;
    const grip = grips(view)[1];
    fireEvent.keyDown(grip, { key: "Enter" });
    fireEvent.keyDown(grip, { key: "ArrowDown" });
    fireEvent.keyDown(grip, { key: "Escape" });

    expect(rowIds(view)).toEqual([
      "deploy",
      "review",
      "triage",
      "backup",
      "changelog",
    ]);
    // The pointer drop, the keyboard drop… and Esc reports nothing: the
    // array never left the host, so there is nothing to hand back.
    expect(reorderReports).toEqual([]);
    expect(stageOf(view).textContent).toContain("Reorder cancelled");
  });

  it("gives a locked row no grip and every other row one (:103-108,:747,:785-811)", () => {
    const view = render(<PanelListPlayground />).container;
    expect(grips(view)).toHaveLength(5);

    flipToggle("Lock the deploy row");
    expect(rowIds(view)).toEqual([
      "deploy",
      "review",
      "triage",
      "backup",
      "changelog",
    ]);
    expect(gripIn(view, "deploy")).toBeUndefined();
    expect(gripIn(view, "review")).toBeDefined();
    expect(grips(view)).toHaveLength(4);
  });

  it("off, sortable removes the gesture but leaves the rows themselves (:195-196,:666,:747)", () => {
    const view = render(<PanelListPlayground />).container;
    flipToggle("Sortable");

    expect(grips(view)).toHaveLength(0);
    // The list semantics survive — `sortable` is the DRAG affordance, not
    // the list. What is gone is the grip and everything hanging off it.
    expect(stageOf(view).querySelector('[role="list"]')).not.toBeNull();
    expect(rowIds(view)).toHaveLength(5);
    expect(stageOf(view).textContent).toContain("what remains is Panels");
  });

  it("resets the host rows when the data changes, not when a knob is nudged", () => {
    const view = render(<PanelListPlayground />).container;
    // Move a row…
    const grip = grips(view)[1];
    fireEvent.keyDown(grip, { key: "Enter" });
    fireEvent.keyDown(grip, { key: "ArrowDown" });
    fireEvent.keyDown(grip, { key: "Enter" });
    expect(rowIds(view)[1]).toBe("triage");

    // …changing the surface language keeps that order; the host owns it.
    chooseOption("Gap", "lg");
    expect(rowIds(view)[1]).toBe("triage");

    // …but changing the data remounts it: new rows, default order.
    chooseOption("Rows", `all ${String(TASK_COUNT)}`);
    expect(rowIds(view)).toHaveLength(TASK_COUNT);
    expect(rowIds(view)[1]).toBe("review");
  });
});
