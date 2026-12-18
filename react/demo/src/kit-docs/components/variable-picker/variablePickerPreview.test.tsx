import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, within } from "@testing-library/react";
import { VariablePickerPlayground } from "./VariablePickerPlayground";
import { variablePickerConfig } from "./variablePickerPlayground";

afterEach(cleanup);
const open = () => {
  const view = render(<VariablePickerPlayground />);
  const expand = Array.from(view.container.querySelectorAll("button")).find((node) => node.textContent?.trim() === "Expand all");
  if (expand) fireEvent.click(expand);
  return view;
};
const choose = (view: ReturnType<typeof open>, id: string, value: string) => {
  const label = variablePickerConfig.fields.find((field) => field.id === id)!.label;
  const node = Array.from(view.container.querySelectorAll("span, div")).find((el) => el.childElementCount === 0 && el.textContent?.trim() === label && el.parentElement?.querySelector("select"));
  const select = node?.parentElement?.querySelector("select");
  if (!select) throw new Error(`No select for ${label}`);
  fireEvent.change(select, { target: { value } });
};
const stage = (view: ReturnType<typeof open>) => view.container.querySelector<HTMLElement>('[data-stage="variable-picker"]')!;
const field = (view: ReturnType<typeof open>) => stage(view).querySelector<HTMLButtonElement>('button[aria-haspopup="listbox"]')!.parentElement!;

describe("VariablePicker playground", () => {
  it("applies input variant and corner to the field", () => {
    const view = open();
    const before = field(view).className;
    choose(view, "variant", "glass");
    choose(view, "corner", "rounded-xl");
    expect(field(view).className).not.toBe(before);
    expect(field(view).className).toContain("rounded-4xl");
    expect(field(view).className).toContain("backdrop-blur");
  });
  it("applies panel variant and corner to the opened dropdown", () => {
    const view = open();
    choose(view, "panelVariant", "outlined");
    choose(view, "panelCorner", "rounded-xl");
    fireEvent.click(within(stage(view)).getByRole("button", { name: /browse/i }));
    const popup = document.querySelector('[data-slot="variablepicker-popup"]');
    expect(popup?.querySelector('[data-variant="outlined"]')?.className).toContain("rounded-4xl");
  });

  // The rung the reader picks in the new `views` group: the same card, placed
  // somewhere a thumb reaches, and the stage's own line naming which rung it is.
  it("drops the card onto the bottom edge as a sheet on the mobile rung", () => {
    const view = open();
    choose(view, "format", "mobile");
    fireEvent.click(within(stage(view)).getByRole("button", { name: /browse/i }));
    const sheet = document.querySelector<HTMLElement>('[data-slot="variablepicker-popup"]')!;
    expect(sheet.className).toContain("inset-x-0");
    expect(sheet.className).toContain("bottom-0");
    expect(sheet.className).toContain("max-h-[72vh]");
    expect(sheet.getAttribute("role")).toBe("dialog");
    expect(sheet.getAttribute("aria-modal")).toBe("true");
    expect(sheet.getAttribute("aria-label")).toBe("Choose a variable");
    const card = sheet.firstElementChild as HTMLElement;
    expect(card.className).toContain("w-full");
    expect(card.className).not.toContain("w-[26rem]");
    // The grabber, and the page dimmed behind it.
    expect(sheet.querySelector('[class~="w-9"]')).not.toBeNull();
    expect(document.querySelector('[data-slot="variablepicker-scrim"]')).not.toBeNull();
    expect(stage(view).textContent).toContain("Mobile rung");
  });

  it("keeps the docked 26rem card on the desktop rung", () => {
    const view = open();
    fireEvent.click(within(stage(view)).getByRole("button", { name: /browse/i }));
    const popup = document.querySelector<HTMLElement>('[data-slot="variablepicker-popup"]')!;
    expect(popup.className).toContain("w-[26rem]");
    expect(popup.getAttribute("role")).toBeNull();
    expect(document.querySelector('[data-slot="variablepicker-scrim"]')).toBeNull();
    expect(stage(view).textContent).toContain("Desktop rung");
  });
});
