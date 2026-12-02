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
});
