import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { CollapsiblePanelPlayground } from "./CollapsiblePanelPlayground";

afterEach(cleanup);

const selectFor = (label: string): HTMLSelectElement => {
  const caption = screen.getByText(label);
  const select = caption.parentElement?.querySelector("select");
  if (!select) throw new Error(`Missing select for ${label}`);
  return select;
};

describe("CollapsiblePanel playground enable switch", () => {
  it("reveals the controls and applies overrides to the live panel", () => {
    const view = render(<CollapsiblePanelPlayground />);
    expect(screen.queryByText("Switch size")).toBeNull();
    fireEvent.click(screen.getByRole("switch", { name: "Enable switch" }));
    const toggle = screen.getByRole("switch", { name: "Deployment logs" });
    expect(toggle).not.toBeChecked();
    fireEvent.change(selectFor("Switch size"), { target: { value: "lg" } });
    fireEvent.change(selectFor("Switch tone"), { target: { value: "red" } });
    fireEvent.change(selectFor("Switch variant"), { target: { value: "outline" } });
    expect(toggle.closest('[data-variant="outline"]')).not.toBeNull();
    expect(toggle.parentElement?.querySelector(".h-7.w-14")).not.toBeNull();
    expect(toggle.parentElement?.querySelector('[class*="red"]')).not.toBeNull();
    fireEvent.click(toggle);
    expect(toggle).toBeChecked();
    expect(view.container.querySelector('[data-slot="collapsible-caret"]')).not.toBeNull();
    fireEvent.click(screen.getByRole("switch", { name: "Enable switch" }));
    expect(screen.queryByText("Switch size")).toBeNull();
    expect(screen.queryByRole("switch", { name: "Deployment logs" })).toBeNull();
  });
  it("keeps the controlled preview interactive until its handler is removed", () => {
    render(<CollapsiblePanelPlayground />);
    fireEvent.click(screen.getByRole("switch", { name: "Enable switch" }));
    const group = screen.getByText("Enable state").parentElement!;
    fireEvent.click(within(group).getByRole("radio", { name: "Controlled" }));
    let toggle = screen.getByRole("switch", { name: "Deployment logs" });
    fireEvent.click(toggle);
    expect(toggle).toBeChecked();
    fireEvent.click(screen.getByRole("switch", { name: "Enable handler" }));
    fireEvent.click(toggle);
    expect(toggle).toBeChecked();
    fireEvent.click(screen.getByRole("switch", { name: "Enabled" }));
    toggle = screen.getByRole("switch", { name: "Deployment logs" });
    expect(toggle).toBeChecked();
  });

  it("expands the live panel when the option is selected", () => {
    render(<CollapsiblePanelPlayground />);
    fireEvent.click(screen.getByRole("switch", { name: "Enable switch" }));
    fireEvent.click(screen.getByRole("switch", { name: "Expand on enable" }));
    fireEvent.click(screen.getByRole("switch", { name: "Deployment logs" }));
    expect(screen.getByRole("button", { name: /Deployment logs/ })).toHaveAttribute("aria-expanded", "true");
  });

});
