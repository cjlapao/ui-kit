import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ContentHeader from "./ContentHeader";
import ExpandableButton from "./ExpandableButton";
import { ContentHeader as PublicContentHeader } from "../index";

describe("ContentHeader", () => {
  it("exports the component and omits optional regions", () => {
    expect(PublicContentHeader).toBe(ContentHeader);
    const { container } = render(<ContentHeader title="Models" />);
    expect(screen.getByRole("heading", { level: 1, name: "Models" })).toBeInTheDocument();
    expect(container.querySelector('[data-slot="content-header-eyebrow"]')).toBeNull();
    expect(container.querySelector('[data-slot="content-header-description"]')).toBeNull();
    expect(container.querySelector('[data-slot="content-actions-actions"]')).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it.each([
    ["desktop", "px-8", "text-4xl", "text-lg"],
    ["tablet", "px-6", "text-3xl", "text-base"],
    ["mobile", "px-4", "text-2xl", "text-xs"],
  ] as const)("renders the full %s composition", (format, padding, titleSize, descriptionSize) => {
    const click = vi.fn();
    const { container } = render(<ContentHeader format={format} title="Models" eyebrow="Agents & access" description="Available models" help="Model help" headingLevel={2} actions={<button onClick={click}>Add</button>} id="models" />);
    const root = container.querySelector("#models")!;
    const heading = screen.getByRole("heading", { level: 2, name: "Models" });
    const row = root.querySelector('[data-slot="content-actions"]')!;
    const description = screen.getByText("Available models");
    expect(root).toHaveClass(padding);
    expect(heading).toHaveClass(titleSize);
    expect(screen.getByText("Agents & access")).toHaveClass("uppercase");
    expect(within(row as HTMLElement).getByRole("button", { name: "Add" })).toBeInTheDocument();
    expect(description).toHaveClass(descriptionSize);
    expect(row.contains(description)).toBe(false);
    expect(row.nextElementSibling).toBe(description);
    fireEvent.click(screen.getByRole("button", { name: "Add" }));
    expect(click).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: /show help/i }));
    expect(screen.getByText("Model help")).toBeInTheDocument();
  });

  it("uses the stable expandable action coordinator", () => {
    const { container } = render(<ContentHeader title="Models" actions={<ExpandableButton icon="Add" label="Add model" />} reserveMargin={20} />);
    const row = container.querySelector<HTMLElement>('[data-slot="content-actions-actions"]')!;
    expect(row).toHaveAttribute("data-actions-width", "stable");
    expect(row.style.getPropertyValue("--ca-pool")).toBe("0px");
    expect(container.querySelector(".eb-measure")).toBeInTheDocument();
  });
});
