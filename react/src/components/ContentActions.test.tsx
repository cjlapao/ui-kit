import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ContentActions from "./ContentActions";
import ExpandableButton from "./ExpandableButton";
import { ContentActions as PublicContentActions } from "../index";

const actions = '[data-slot="content-actions-actions"]';
describe("ContentActions", () => {
  it("exports the component from the public package entry", () => {
    expect(PublicContentActions).toBe(ContentActions);
  });
  it("renders content before actions and preserves button behavior", () => {
    const onClick = vi.fn();
    const { container } = render(<ContentActions actions={<button onClick={onClick}>Edit</button>}><h2>Agent</h2></ContentActions>);
    expect(screen.getByRole("heading", { name: "Agent" })).toBeTruthy();
    expect(container.querySelector('[data-slot="content-actions"]')?.firstElementChild?.textContent).toBe("Agent");
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("toolbar")).toBeNull();
  });
  it.each([undefined, null, false])("omits absent actions (%s)", (value) => {
    const { container } = render(<ContentActions actions={value}>Content</ContentActions>);
    expect(container.querySelector(actions)).toBeNull();
    expect(screen.getByText("Content")).toBeTruthy();
  });
  it("forwards root attributes and merges region classes", () => {
    const click = vi.fn();
    const { container } = render(<ContentActions id="header" aria-label="Agent header" className="root-custom" contentClassName="content-custom" actionsClassName="actions-custom" style={{ width: 320 }} onClick={click} actions={<button>Edit</button>}>Content</ContentActions>);
    const root = container.querySelector("#header")!;
    expect(root).toHaveAttribute("aria-label", "Agent header");
    expect(root).toHaveClass("root-custom");
    expect(root).toHaveStyle({ width: "320px" });
    expect(root.firstElementChild).toHaveClass("content-custom");
    expect(container.querySelector(actions)).toHaveClass("actions-custom");
    fireEvent.click(root);
    expect(click).toHaveBeenCalledTimes(1);
  });
  it.each(["xs", "sm", "md", "lg", "xl"] as const)("accepts %s spacing", (gap) => {
    const { container } = render(<ContentActions gap={gap} actions={<button>Edit</button>}>Content</ContentActions>);
    expect(container.querySelector(actions)).not.toBeNull();
  });
  it.each(["start", "center", "end"] as const)("accepts %s alignment without imposing toolbar semantics", (align) => {
    render(<ContentActions align={align} actions={<button>Edit</button>}>Content</ContentActions>);
    expect(screen.getByRole("button")).toHaveAccessibleName("Edit");
    expect(screen.queryByRole("toolbar")).toBeNull();
  });
  it("keeps the pool out of the row until the row is asked to hold it", () => {
    const { container } = render(
      <ContentActions actions={<ExpandableButton icon="Edit" label="Edit agent" />}>
        <h3 className="truncate">Brainstormer</h3>
      </ContentActions>,
    );
    const row = container.querySelector(actions)!;
    // `auto` is the old behaviour under a new name: no inline custom properties,
    // so nothing in the stylesheet engages and the row sizes itself to content.
    expect(row).toHaveAttribute("data-actions-width", "auto");
    expect(row.getAttribute("style")).toBeNull();
    expect(container.querySelector(".eb-measure")).toBeNull();
  });
  it("holds the room one reveal costs and leaves the regions alone", () => {
    const { container } = render(
      <ContentActions
        actionsWidth="stable"
        contentClassName="overflow-hidden"
        actions={<ExpandableButton icon="Edit" label="Edit agent" />}
      >
        <h3 className="truncate">Brainstormer</h3>
      </ContentActions>,
    );
    const root = container.querySelector('[data-slot="content-actions"]')!;
    expect(root.firstElementChild).toHaveClass("min-w-0", "flex-1", "overflow-hidden");
    expect(root.firstElementChild?.textContent).toBe("Brainstormer");
    const row = container.querySelector<HTMLElement>(actions)!;
    expect(row).toHaveAttribute("data-actions-width", "stable");
    expect(row).toHaveClass("flex-nowrap", "overflow-x-auto");
    // The coordinator writes the numbers the stylesheet spends; unmeasured, they
    // are 0 rather than a guess the content would reflow around.
    expect(row.style.getPropertyValue("--ca-pool")).toBe("0px");
    expect(row.style.getPropertyValue("--ca-open")).toBe("0px");
    // The context adds no element, so the action is still the row's own child —
    // which is what the row's `[&>*]:shrink-0` was written for.
    expect(row.firstElementChild).toHaveClass("eb-action");
    const real = Array.from(container.querySelectorAll("button"))
      .filter((node) => !node.closest(".eb-measure"));
    expect(real).toHaveLength(1);
  });
  it("renders a plain action untouched in a stable row", () => {
    const onClick = vi.fn();
    const { container } = render(
      <ContentActions actionsWidth="stable" actions={<button onClick={onClick}>Edit</button>}>
        <h3>Brainstormer</h3>
      </ContentActions>,
    );
    const row = container.querySelector(actions)!;
    expect(row.firstElementChild?.tagName).toBe("BUTTON");
    expect(container.querySelector(".eb-action")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Edit" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
