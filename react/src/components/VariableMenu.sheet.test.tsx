import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";
import { VariableMenu } from "./VariableMenu";
import type { SmartVariableGroup } from "../types/Variables";

const GROUPS: SmartVariableGroup[] = [
  {
    id: "app",
    label: "App",
    variables: [{ key: "REGION", label: "Region", value: "eu-west-1" }],
  },
];

// The card is the component's root — `VariableMenu` renders one `Panel`.
const card = (container: HTMLElement) =>
  container.firstElementChild as HTMLElement;

// `sheet` is the one thing this card gained for the picker ladder, and two
// other composites — `SmartInput` and `MarkdownEditor` — dock this same card
// beside their carets and never pass it. The default has to be inert.
describe("VariableMenu sheet prop", () => {
  it("is inert when unset — the docked card renders byte for byte", () => {
    const first = render(<VariableMenu groups={GROUPS} onSelect={vi.fn()} />);
    const docked = card(first.container).className;
    expect(docked).toContain("w-[26rem]");
    first.unmount();
    const second = render(
      <VariableMenu groups={GROUPS} onSelect={vi.fn()} sheet={false} />,
    );
    expect(card(second.container).className).toBe(docked);
  });

  it("makes the card full-bleed, square and grabber-topped when set", () => {
    const { container } = render(
      <VariableMenu groups={GROUPS} onSelect={vi.fn()} sheet />,
    );
    const cls = card(container).className;
    expect(cls).toContain("w-full");
    expect(cls).not.toContain("w-[26rem]");
    expect(container.querySelector('[class~="w-9"]')).not.toBeNull();
    // The host's wrapper clips the top radius; a bottom-rounded card against
    // the screen edge just shows a gap.
    expect(cls).toContain("rounded-none");
  });

  it("lifts the option rows to a thumb only on the sheet", () => {
    const docked = render(<VariableMenu groups={GROUPS} onSelect={vi.fn()} />);
    const row = (c: HTMLElement) =>
      c.querySelector('[role="option"]') as HTMLElement;
    expect(row(docked.container).className).not.toContain("min-h-11");
    docked.unmount();
    const sheet = render(
      <VariableMenu groups={GROUPS} onSelect={vi.fn()} sheet />,
    );
    expect(row(sheet.container).className).toContain("min-h-11");
  });
});
