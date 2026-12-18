import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import CollapsiblePanel from "./CollapsiblePanel";
import { SURFACE_VARIANTS, TRUE_COLORS } from "../theme/Theme";

const body = "Deployment output goes here.";

describe("CollapsiblePanel", () => {
  describe("surfaces", () => {
    it.each(SURFACE_VARIANTS)("renders on the %s surface", (variant) => {
      const { container } = render(
        <CollapsiblePanel title="Logs" variant={variant}>
          {body}
        </CollapsiblePanel>,
      );
      expect(
        container.querySelector(`section[data-variant="${variant}"]`),
      ).not.toBeNull();
    });

    it.each(TRUE_COLORS)("renders with tone %s", (tone) => {
      expect(() =>
        render(
          <CollapsiblePanel title="Logs" tone={tone}>
            {body}
          </CollapsiblePanel>,
        ),
      ).not.toThrow();
    });
  });

  describe("common-property defaults", () => {
    it("stands on the container standard: elevated, no tint, sm inset", () => {
      const { container } = render(
        <CollapsiblePanel title="Logs">{body}</CollapsiblePanel>,
      );
      const section = container.querySelector("section[data-tone]")!;
      expect(section.getAttribute("data-variant")).toBe("elevated");
      expect(section.getAttribute("data-tone")).toBe("none");
      // The sm inset lives on the header — the Panel itself is padding-none.
      const header = screen.getByRole("button", { name: /Logs/ });
      expect(header.className).toContain("p-4 sm:p-5");
    });

    it("follows the deprecated `color` alias into the trigger chrome too", () => {
      const { container } = render(
        <CollapsiblePanel title="Logs" color="rose">
          {body}
        </CollapsiblePanel>,
      );
      expect(
        container.querySelector("section[data-tone]")!.getAttribute("data-tone"),
      ).toBe("rose");
      // The hover wash resolves from the same tone as the card — not a blue
      // default riding next to a rose surface.
      const header = screen.getByRole("button", { name: /Logs/ });
      expect(header.className).toContain("hover:bg-rose-100/40");
    });
  });

  describe("toggling", () => {
    it("keeps scroll constraints stable while collapsing overflowing content", () => {
      const { container } = render(
        <CollapsiblePanel title="Long logs" defaultExpanded contentMaxHeight={180} minExpandedHeight={100}>
          {Array.from({ length: 50 }, (_, i) => <div key={i}>Log entry {i}</div>)}
        </CollapsiblePanel>,
      );
      const region = container.querySelector<HTMLElement>('[role="region"]')!;
      const content = region.firstElementChild as HTMLElement;
      const expandedHeight = content.style.maxHeight;
      expect(expandedHeight).toBe("min(180px, 65vh)");
      expect(content).toHaveClass("overflow-y-auto");
      fireEvent.click(screen.getByRole("button", { name: "Long logs" }));
      expect(region.parentElement).toHaveStyle({ gridTemplateRows: "0fr" });
      expect(content.style.maxHeight).toBe(expandedHeight);
      expect(content).toHaveStyle({ minHeight: "100px" });
      expect(content).toHaveClass("overflow-y-auto");
      expect(region).toHaveAttribute("inert");
      fireEvent.click(screen.getByRole("button", { name: "Long logs" }));
      expect(content.style.maxHeight).toBe(expandedHeight);
    });
    it("is uncontrolled by default and follows defaultExpanded", () => {
      render(
        <CollapsiblePanel title="Logs" defaultExpanded>
          {body}
        </CollapsiblePanel>,
      );
      const header = screen.getByRole("button", { name: /Logs/ });
      expect(header.getAttribute("aria-expanded")).toBe("true");

      fireEvent.click(header);
      expect(header.getAttribute("aria-expanded")).toBe("false");
    });

    it("stays controlled when `expanded` is supplied", () => {
      const onToggle = vi.fn();
      render(
        <CollapsiblePanel title="Logs" expanded={false} onToggle={onToggle}>
          {body}
        </CollapsiblePanel>,
      );
      const header = screen.getByRole("button", { name: /Logs/ });

      fireEvent.click(header);
      expect(onToggle).toHaveBeenCalledWith(true);
      // The parent owns the state, so nothing moves until it says so.
      expect(header.getAttribute("aria-expanded")).toBe("false");
    });

    it("toggles on Enter and Space", () => {
      render(<CollapsiblePanel title="Logs">{body}</CollapsiblePanel>);
      const header = screen.getByRole("button", { name: /Logs/ });

      fireEvent.keyDown(header, { key: "Enter" });
      expect(header.getAttribute("aria-expanded")).toBe("true");

      fireEvent.keyDown(header, { key: " " });
      expect(header.getAttribute("aria-expanded")).toBe("false");
    });

    it("does not toggle when a header action is activated", () => {
      // The keydown handler had no target check, so pressing Enter on an
      // action button bubbled to the header and toggled the panel as well.
      const onAction = vi.fn();
      render(
        <CollapsiblePanel
          title="Logs"
          actions={
            <button type="button" onClick={onAction}>
              Refresh
            </button>
          }
        >
          {body}
        </CollapsiblePanel>,
      );
      const header = screen.getByRole("button", { name: /Logs/ });
      const action = screen.getByRole("button", { name: "Refresh" });

      fireEvent.click(action);
      expect(onAction).toHaveBeenCalledTimes(1);
      expect(header.getAttribute("aria-expanded")).toBe("false");

      fireEvent.keyDown(action, { key: "Enter" });
      expect(header.getAttribute("aria-expanded")).toBe("false");
    });

    it("ignores clicks and keys while disabled", () => {
      const onToggle = vi.fn();
      render(
        <CollapsiblePanel title="Logs" disabled onToggle={onToggle}>
          {body}
        </CollapsiblePanel>,
      );
      const header = screen.getByRole("button", { name: /Logs/ });
      expect(header.getAttribute("aria-disabled")).toBe("true");
      expect(header.getAttribute("tabindex")).toBe("-1");

      fireEvent.click(header);
      fireEvent.keyDown(header, { key: "Enter" });
      expect(onToggle).not.toHaveBeenCalled();
    });
  });

  describe("accessibility", () => {
    it("gives each panel its own ids", () => {
      // Both ids were hardcoded strings, so two panels on one page produced
      // duplicates and every header pointed at the first panel's content.
      const { container } = render(
        <>
          <CollapsiblePanel title="One">{body}</CollapsiblePanel>
          <CollapsiblePanel title="Two">{body}</CollapsiblePanel>
        </>,
      );
      const controls = [
        ...container.querySelectorAll("[aria-controls]"),
      ].map((el) => el.getAttribute("aria-controls"));

      expect(new Set(controls).size).toBe(2);
      for (const id of controls) {
        expect(container.querySelector(`#${CSS.escape(id!)}`)).not.toBeNull();
      }
    });

    it("labels the region by its header rather than a fixed string", () => {
      const { container } = render(
        <CollapsiblePanel title="Deployment logs">{body}</CollapsiblePanel>,
      );
      const region = container.querySelector('[role="region"]')!;
      const header = container.querySelector('[role="button"]')!;
      expect(region.getAttribute("aria-labelledby")).toBe(header.id);
    });

    it("makes the collapsed region inert, not merely invisible", () => {
      const { container, rerender } = render(
        <CollapsiblePanel title="Logs" expanded={false}>
          {body}
        </CollapsiblePanel>,
      );
      const region = () => container.querySelector('[role="region"]')!;
      expect(region().hasAttribute("inert")).toBe(true);
      expect(region().getAttribute("aria-hidden")).toBe("true");

      rerender(
        <CollapsiblePanel title="Logs" expanded>
          {body}
        </CollapsiblePanel>,
      );
      expect(region().hasAttribute("inert")).toBe(false);
      expect(region().getAttribute("aria-hidden")).toBeNull();
    });
  });

  it("animates open with grid rows rather than a guessed max-height", () => {
    const { container, rerender } = render(
      <CollapsiblePanel title="Logs" expanded={false}>
        {body}
      </CollapsiblePanel>,
    );
    const grid = () =>
      container.querySelector<HTMLElement>('[role="region"]')!.parentElement!;
    expect(grid().style.gridTemplateRows).toBe("0fr");

    rerender(
      <CollapsiblePanel title="Logs" expanded>
        {body}
      </CollapsiblePanel>,
    );
    // `1fr`, not a `calc(... + 4rem)` guess that clipped tall content.
    expect(grid().style.gridTemplateRows).toBe("1fr");
  });
});

describe("CollapsiblePanel enable switch", () => {
  it("restores expansion and does not toggle the header from the switch", () => {
    const onEnabledChange = vi.fn();
    const onToggle = vi.fn();
    const { container } = render(<CollapsiblePanel title="Rules" enableToggle defaultExpanded onEnabledChange={onEnabledChange} onToggle={onToggle}>Content</CollapsiblePanel>);
    const header = screen.getByRole("button", { name: "Rules" });
    const toggle = screen.getByRole("switch", { name: "Rules" });
    expect(toggle).not.toBeChecked();
    expect(header).toHaveAttribute("aria-expanded", "false");
    expect(container.querySelector('[data-slot="collapsible-caret"]')).toBeNull();
    fireEvent.click(toggle);
    expect(toggle).toBeChecked();
    expect(onEnabledChange).toHaveBeenCalledWith(true);
    expect(onToggle).not.toHaveBeenCalled();
    expect(header).toHaveAttribute("aria-expanded", "true");
    expect(container.querySelector('[data-slot="collapsible-caret"]')).not.toBeNull();
    fireEvent.click(toggle);
    expect(header).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(header).toHaveAttribute("aria-expanded", "true");
  });
  it("inherits the panel appearance and keeps switch keys out of the header", () => {
    const onToggle = vi.fn();
    const { container } = render(<CollapsiblePanel title="Rules" enableToggle defaultEnabled padding="lg" tone="red" variant="outlined" onToggle={onToggle}>Content</CollapsiblePanel>);
    const toggle = screen.getByRole("switch", { name: "Rules" });
    expect(toggle.closest('[data-variant="outline"]')).not.toBeNull();
    expect(container.querySelector(".h-7.w-14")).not.toBeNull();
    expect(container.querySelector('[class*="red"]')).not.toBeNull();
    fireEvent.keyDown(toggle, { key: " " });
    expect(onToggle).not.toHaveBeenCalled();
  });
  it("honours controlled state and appearance overrides", () => {
    const onEnabledChange = vi.fn();
    const { container, rerender } = render(<CollapsiblePanel title="Rules" enableToggle enabled={false} onEnabledChange={onEnabledChange} toggleSize="lg" toggleTone="red" toggleVariant="outline">Content</CollapsiblePanel>);
    const toggle = screen.getByRole("switch", { name: "Rules" });
    fireEvent.click(toggle);
    expect(toggle).not.toBeChecked();
    expect(onEnabledChange).toHaveBeenCalledWith(true);
    expect(toggle.closest('[data-variant="outline"]')).not.toBeNull();
    expect(container.querySelector(".h-7.w-14")).not.toBeNull();
    rerender(<CollapsiblePanel title="Rules" enableToggle enabled disabled>Content</CollapsiblePanel>);
    expect(screen.getByRole("switch", { name: "Rules" })).toBeDisabled();
  });
  it("hands a simple panel the toggle rung of the same name", () => {
    // The map used to fold `simple` to `ghost` because the toggle vocabulary
    // had no rung to hand it. It has one now, so the switch of a panel that is
    // already a soft fill rides the same ladder as the button of that name.
    render(<CollapsiblePanel title="Rules" enableToggle defaultEnabled variant="simple">Content</CollapsiblePanel>);
    const toggle = screen.getByRole("switch", { name: "Rules" });
    expect(toggle.closest('[data-variant="simple"]')).not.toBeNull();
  });
});

describe("expandOnEnable", () => {
  it("opens when the switch is enabled and can be manually collapsed", () => {
    const onToggle = vi.fn();
    render(<CollapsiblePanel title="Rules" enableToggle expandOnEnable onToggle={onToggle}>Content</CollapsiblePanel>);
    const header = screen.getByRole("button", { name: "Rules" });
    const toggle = screen.getByRole("switch", { name: "Rules" });
    fireEvent.click(toggle);
    expect(header).toHaveAttribute("aria-expanded", "true");
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onToggle).toHaveBeenLastCalledWith(true);
    fireEvent.click(header);
    expect(header).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    fireEvent.click(toggle);
    expect(header).toHaveAttribute("aria-expanded", "true");
    expect(onToggle).toHaveBeenLastCalledWith(true);
  });
  it("waits for controlled enablement and requests controlled expansion once", () => {
    const onToggle = vi.fn();
    const { rerender } = render(<CollapsiblePanel title="Rules" enableToggle expandOnEnable enabled={false} expanded={false} onToggle={onToggle}>Content</CollapsiblePanel>);
    fireEvent.click(screen.getByRole("switch", { name: "Rules" }));
    expect(onToggle).not.toHaveBeenCalled();
    rerender(<CollapsiblePanel title="Rules" enableToggle expandOnEnable enabled expanded={false} onToggle={onToggle}>Content</CollapsiblePanel>);
    expect(onToggle).toHaveBeenCalledTimes(1);
    expect(onToggle).toHaveBeenCalledWith(true);
    expect(screen.getByRole("button", { name: "Rules" })).toHaveAttribute("aria-expanded", "false");
    rerender(<CollapsiblePanel title="Rules" enableToggle expandOnEnable enabled expanded onToggle={onToggle}>Content</CollapsiblePanel>);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
  it("does not expand on mount or emit when expansion was already open", () => {
    const onToggle = vi.fn();
    const { rerender } = render(<CollapsiblePanel title="Rules" enableToggle expandOnEnable defaultEnabled onToggle={onToggle}>Content</CollapsiblePanel>);
    expect(screen.getByRole("button", { name: "Rules" })).toHaveAttribute("aria-expanded", "false");
    expect(onToggle).not.toHaveBeenCalled();
    rerender(<CollapsiblePanel title="Rules" enableToggle expandOnEnable enabled={false} expanded onToggle={onToggle}>Content</CollapsiblePanel>);
    rerender(<CollapsiblePanel title="Rules" enableToggle expandOnEnable enabled expanded onToggle={onToggle}>Content</CollapsiblePanel>);
    expect(onToggle).not.toHaveBeenCalled();
  });
});
