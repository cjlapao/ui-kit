import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { I18nProvider } from "../i18n";
import { VariablePicker } from "./VariablePicker";
import Picker from "./Picker";
import type { SmartVariableGroup } from "../types/Variables";

const GROUPS: SmartVariableGroup[] = [
  {
    id: "app",
    label: "App",
    variables: [
      { key: "REGION", label: "Region", value: "eu-west-1" },
      { key: "KEY", label: "API key", value: "abc", secret: true },
    ],
  },
];

const PLACEHOLDER = "Enter a value or pick a variable…";
const REGION_TOKEN = "{{ var::app::REGION }}";

const browse = () => screen.getByRole("button", { name: "Browse variables" });
const displayButton = () =>
  screen.getByRole("button", { name: (n) => !/Browse|Clear/.test(n) });
const combobox = () => screen.getByRole("combobox") as HTMLInputElement;

/** Enter edit mode the way a pointer does: press the field's text. */
const enterEdit = () => {
  fireEvent.click(displayButton());
};

const options = () => screen.queryAllByRole("option");

describe("VariablePicker (display states)", () => {
  it("shows a placeholder when empty", () => {
    render(<VariablePicker groups={GROUPS} />);
    expect(screen.getByText(PLACEHOLDER)).toBeInTheDocument();
  });

  it("renders a literal value as plain field text, not a chip", () => {
    const { container } = render(
      <VariablePicker groups={GROUPS} value="plain text" />,
    );
    expect(screen.getByText("plain text")).toBeInTheDocument();
    // No token furniture on a literal.
    expect(container.textContent).not.toContain("var::");
  });

  it("renders a full token as a ref with its resolved value after it", () => {
    const { container } = render(
      <VariablePicker
        groups={GROUPS}
        value={REGION_TOKEN}
        resolve={(v) =>
          v.name === "REGION"
            ? { state: "resolved" as const, value: "eu-west-1" }
            : { state: "missing" as const, value: "" }
        }
      />,
    );
    expect(container.textContent).toContain("REGION");
    expect(screen.getByText("= eu-west-1")).toBeInTheDocument();
  });

  it("masks secrets after the chip, whatever the resolver says", () => {
    const { container } = render(
      <VariablePicker
        groups={GROUPS}
        value="{{ var::app::KEY }}"
        resolve={() => ({ state: "resolved" as const, value: "abc" })}
      />,
    );
    expect(screen.getByText("= ••••••")).toBeInTheDocument();
    expect(container.textContent).not.toContain("= abc");
  });

  it("flags an unknown token but keeps it committable", () => {
    render(
      <VariablePicker
        groups={GROUPS}
        // The field never blocks: the caller's string is the truth.
        value="{{ var::app::NOPE }}"
        onChange={() => {}}
      />,
    );
    expect(screen.getByText("= not found")).toBeInTheDocument();
  });

  it("text that merely contains a token is still a literal", () => {
    const { container } = render(
      <VariablePicker groups={GROUPS} value={`hello ${REGION_TOKEN}`} />,
    );
    // Prose-with-tokens is SmartInput's job — this field prints it raw.
    expect(screen.getByText(`hello ${REGION_TOKEN}`)).toBeInTheDocument();
    expect(container.querySelector('[class*="text-[10px]"]')).toBeNull();
  });
});

describe("VariablePicker (commits)", () => {
  it("reports the selected token and its unwrapped value", () => {
    const onChange = vi.fn();
    const onPlainValueChange = vi.fn();
    render(<VariablePicker groups={GROUPS} onChange={onChange} onPlainValueChange={onPlainValueChange} />);
    fireEvent.click(browse());
    fireEvent.click(screen.getByRole("option", { name: /region/i }));
    expect(onChange).toHaveBeenCalledWith(REGION_TOKEN);
    expect(onPlainValueChange).toHaveBeenCalledWith("var::app::REGION");
  });

  it("unwraps typed tokens, but leaves literal text intact", () => {
    const onPlainValueChange = vi.fn();
    render(<VariablePicker groups={GROUPS} onPlainValueChange={onPlainValueChange} />);
    enterEdit();
    fireEvent.change(combobox(), { target: { value: REGION_TOKEN } });
    fireEvent.keyDown(combobox(), { key: "Tab" });
    expect(onPlainValueChange).toHaveBeenLastCalledWith("var::app::REGION");
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onPlainValueChange).toHaveBeenLastCalledWith("");
    enterEdit();
    fireEvent.change(combobox(), { target: { value: "prefix {{ not a token }}" } });
    fireEvent.keyDown(combobox(), { key: "Tab" });
    expect(onPlainValueChange).toHaveBeenLastCalledWith("prefix {{ not a token }}");
  });

  it("typing is not a commit — Enter is", () => {
    const onChange = vi.fn();
    render(<VariablePicker groups={GROUPS} value="" onChange={onChange} />);
    enterEdit();
    fireEvent.change(combobox(), { target: { value: "abc" } });
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.keyDown(combobox(), { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("abc");
  });

  it("Tab commits the draft like blur does", () => {
    const onChange = vi.fn();
    render(<VariablePicker groups={GROUPS} value="" onChange={onChange} />);
    enterEdit();
    fireEvent.change(combobox(), { target: { value: " typed " } });
    fireEvent.keyDown(combobox(), { key: "Tab" });
    expect(onChange).toHaveBeenCalledWith("typed");
  });

  it("an outside press commits the draft", () => {
    const onChange = vi.fn();
    render(<VariablePicker groups={GROUPS} value="" onChange={onChange} />);
    enterEdit();
    fireEvent.change(combobox(), { target: { value: "away" } });
    fireEvent.pointerDown(document.body);
    expect(onChange).toHaveBeenCalledWith("away");
  });

  it("an unchanged draft commits nothing", () => {
    const onChange = vi.fn();
    render(<VariablePicker groups={GROUPS} value="same" onChange={onChange} />);
    enterEdit();
    fireEvent.keyDown(combobox(), { key: "Enter" });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("typed token-shaped text commits as a ref — and says so", () => {
    const onChange = vi.fn();
    const onSelectVariable = vi.fn();
    render(
      <VariablePicker
        groups={GROUPS}
        value=""
        onChange={onChange}
        onSelectVariable={onSelectVariable}
      />,
    );
    enterEdit();
    fireEvent.change(combobox(), { target: { value: REGION_TOKEN } });
    fireEvent.keyDown(combobox(), { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith(REGION_TOKEN);
    expect(onSelectVariable).toHaveBeenCalledWith(
      expect.objectContaining({ name: "REGION", source: "app" }),
    );
  });

  it("Escape reverts the draft instead of committing it", () => {
    const onChange = vi.fn();
    render(<VariablePicker groups={GROUPS} value="kept" onChange={onChange} />);
    enterEdit();
    fireEvent.change(combobox(), { target: { value: "discarded" } });
    fireEvent.keyDown(combobox(), { key: "Escape" });
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText("kept")).toBeInTheDocument();
  });

  it("the clear button commits an empty value", () => {
    const onChange = vi.fn();
    render(<VariablePicker groups={GROUPS} value="gone" onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onChange).toHaveBeenCalledWith("");
  });
});

describe("VariablePicker (attached card, combobox)", () => {
  it("the caret opens the card unfiltered, SearchBar off", () => {
    render(<VariablePicker groups={GROUPS} value="xyz-typed-text" />);
    fireEvent.click(browse());
    // A typed value must never dead-end the browse list.
    expect(options()).toHaveLength(2);
    expect(
      screen.queryByPlaceholderText("Search variables..."),
    ).not.toBeInTheDocument();
    expect(browse().getAttribute("aria-expanded")).toBe("true");
  });

  it("typing in the field is the one query — it filters the rows live", () => {
    render(<VariablePicker groups={GROUPS} value="" />);
    enterEdit();
    fireEvent.change(combobox(), { target: { value: "KEY" } });
    const rows = options();
    expect(rows).toHaveLength(1);
    expect(rows[0].textContent).toContain("API key");
    expect(combobox().getAttribute("aria-expanded")).toBe("true");
  });

  it("ArrowDown arms the cursor, Enter picks the row — ref commit both ways", () => {
    const onChange = vi.fn();
    const onSelectVariable = vi.fn();
    render(
      <VariablePicker
        groups={GROUPS}
        value=""
        onChange={onChange}
        onSelectVariable={onSelectVariable}
      />,
    );
    fireEvent.click(browse());
    // A mouse-opened list carries no cursor…
    expect(screen.getAllByRole("option")[0].getAttribute("data-active")).toBeNull();
    fireEvent.keyDown(browse(), { key: "ArrowDown" });
    expect(screen.getAllByRole("option")[0].getAttribute("data-active")).toBe(
      "true",
    );
    fireEvent.keyDown(browse(), { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith(REGION_TOKEN);
    expect(onSelectVariable).toHaveBeenCalledWith(
      expect.objectContaining({ name: "REGION" }),
    );
  });

  it("clicking a row commits the ref", () => {
    const onChange = vi.fn();
    const onSelectVariable = vi.fn();
    render(
      <VariablePicker
        groups={GROUPS}
        value=""
        onChange={onChange}
        onSelectVariable={onSelectVariable}
      />,
    );
    fireEvent.click(browse());
    fireEvent.click(screen.getByRole("option", { name: /Region/ }));
    expect(onChange).toHaveBeenCalledWith(REGION_TOKEN);
    expect(onSelectVariable).toHaveBeenCalled();
  });

  it("the mouse never parks the cursor on a clicked row", () => {
    render(<VariablePicker groups={GROUPS} value="" />);
    fireEvent.click(browse());
    const region = screen.getByRole("option", { name: /Region/ });
    fireEvent.click(region);
    // The commit closed the card; reopening shows no cursor.
    expect(options()).toHaveLength(0);
    fireEvent.click(browse());
    expect(
      screen
        .getAllByRole("option")
        .some((o) => o.getAttribute("data-active") === "true"),
    ).toBe(false);
  });

  it("Escape closes the card without committing", () => {
    const onChange = vi.fn();
    render(<VariablePicker groups={GROUPS} value="stays" onChange={onChange} />);
    fireEvent.click(browse());
    expect(options()).toHaveLength(2);
    fireEvent.keyDown(browse(), { key: "Escape" });
    expect(options()).toHaveLength(0);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("the listbox ids chain: combobox → controls → listbox → options", () => {
    render(<VariablePicker groups={GROUPS} value="" />);
    fireEvent.click(browse());
    expect(browse().getAttribute("aria-controls")).toBe("vp-list");
    expect(
      document.querySelector('#vp-list[role="listbox"]'),
    ).not.toBeNull();
    expect(options()[0].id).toBe("vp-list-option-0");
  });
});

describe("VariablePicker (one value)", () => {
  it("a committed ref is a chip, not a draft — clicking does not open the editor", () => {
    render(<VariablePicker groups={GROUPS} value={REGION_TOKEN} />);
    fireEvent.click(displayButton());
    // The way in is the ✕ or the caret, never the text: one value holds.
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("the caret still replaces the locked ref", () => {
    const onChange = vi.fn();
    render(
      <VariablePicker groups={GROUPS} value={REGION_TOKEN} onChange={onChange} />,
    );
    fireEvent.click(browse());
    fireEvent.click(screen.getByRole("option", { name: /API key/ }));
    expect(onChange).toHaveBeenCalledWith("{{ var::app::KEY }}");
  });

  it("clearing unlocks the field", () => {
    // Uncontrolled: the ✕ really erases the value, and the text reopens.
    render(<VariablePicker groups={GROUPS} />);
    fireEvent.click(browse());
    fireEvent.click(screen.getByRole("option", { name: /Region/ }));
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    fireEvent.click(displayButton());
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });

  it("committing a typed token locks it the same way", () => {
    // Uncontrolled — a controlled host would hold the value itself.
    render(<VariablePicker groups={GROUPS} />);
    enterEdit();
    fireEvent.change(combobox(), { target: { value: REGION_TOKEN } });
    fireEvent.keyDown(combobox(), { key: "Enter" });
    // It is a ref now — the text no longer opens the editor.
    fireEvent.click(displayButton());
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("a committed literal stays editable (typing replaces, never appends)", () => {
    render(<VariablePicker groups={GROUPS} value="plain text" />);
    fireEvent.click(displayButton());
    // The editor opens with the draft select-all (the commit machinery's
    // doing), so a keystroke replaces the whole value — the field cannot
    // accumulate a second value behind a literal either.
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });

  it("a literal that merely contains a token stays editable text", () => {
    render(<VariablePicker groups={GROUPS} value={`hello ${REGION_TOKEN}`} />);
    fireEvent.click(displayButton());
    expect(screen.getByRole("combobox")).toBeInTheDocument();
  });
});

describe("VariablePicker (field family)", () => {
  it.each(["xs", "sm"] as const)("keeps the clear action within the %s field line", (size) => {
    render(<VariablePicker groups={GROUPS} size={size} value="text" />);
    expect(screen.getByRole("button", { name: "Clear" }).className).toContain("h-4 w-4");
  });

  it("uses the same ghost surface as Picker and still opens its variables", () => {
    const picker = render(<Picker items={[]} variant="ghost" tone="blue" />);
    const pickerClasses = picker.getByRole("button").className;
    picker.unmount();
    render(<VariablePicker groups={GROUPS} variant="ghost" tone="blue" />);
    const surface = browse().parentElement!;
    for (const token of ["bg-blue-100", "dark:bg-blue-500/10", "hover:bg-blue-200"]) {
      expect(pickerClasses).toContain(token);
      expect(surface.className).toContain(token);
    }
    fireEvent.click(browse());
    expect(screen.getByRole("option", { name: /region/i })).toBeInTheDocument();
  });

  it("disables everything, caret included", () => {
    render(<VariablePicker groups={GROUPS} value="locked" disabled />);
    expect(browse().hasAttribute("disabled")).toBe(true);
    expect(
      screen.queryByRole("button", { name: "Clear" }),
    ).not.toBeInTheDocument();
  });

  it("localises placeholder and browse", () => {
    render(
      <I18nProvider locales={{}} locale="de" detect={false} storageKey={null}>
        <VariablePicker groups={GROUPS} />
      </I18nProvider>,
    );
    expect(
      screen.getByText("Wert eingeben oder Variable auswählen…"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Variablen durchsuchen" }),
    ).toBeInTheDocument();
  });
});
