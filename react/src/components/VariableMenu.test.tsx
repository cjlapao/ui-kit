import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { I18nProvider } from "../i18n";
import { VariableMenu } from "./VariableMenu";
import { POPUP_ROW_WASH } from "../theme/Theme";
import { CONTROL_SIZES } from "../theme/Theme";
import type { SmartVariableGroup } from "../types/Variables";

const GROUPS: SmartVariableGroup[] = [
  {
    id: "app",
    label: "App",
    variables: [{ key: "REGION", value: "eu-west-1" }],
  },
];

const card = (container: HTMLElement) => container.firstChild as HTMLElement;

describe("VariableMenu (surfaces)", () => {
  it("is a lifted card by default", () => {
    const { container } = render(
      <VariableMenu groups={GROUPS} onSelect={() => {}} />,
    );
    expect(card(container).className).toContain("shadow-xl");
    expect(card(container).className).not.toContain("backdrop-blur");
  });

  it("takes any container surface, not just its own one", () => {
    const { container } = render(
      <VariableMenu groups={GROUPS} variant="outlined" onSelect={() => {}} />,
    );
    expect(card(container).className).toContain("border");
    expect(card(container).className).not.toContain("shadow-xl");
  });

  it("pulls its search box into the glass when the card is glass", () => {
    // The pairing rule from the other side: an input inside glass is glass.
    // A flat search box on a blurred card is a slab punched through it.
    const { container } = render(
      <VariableMenu groups={GROUPS} variant="glass" onSelect={() => {}} />,
    );
    expect(card(container).className).toContain("backdrop-blur-xl");
    expect(
      container.querySelectorAll('[class*="backdrop-blur"]').length,
    ).toBeGreaterThanOrEqual(2);
  });

  it("scrolls its rows with the kit ScrollArea, not a native bar", () => {
    // No more `overflow-y-auto` div with a browser-default scrollbar (or a
    // `-webkit-` hope) — the rows scroll on the same overlay bars every
    // other kit surface uses, capped at the card's 16rem.
    const { container } = render(
      <VariableMenu groups={GROUPS} onSelect={() => {}} />,
    );
    expect(
      container.querySelector('[data-slot="scrollarea"][class*="max-h-64"]'),
    ).not.toBeNull();
    expect(container.querySelector(".overflow-y-auto")).toBeNull();
  });

  it("rides the shared corner scale like every other card", () => {
    const { container } = render(
      <VariableMenu groups={GROUPS} onSelect={() => {}} />,
    );
    // auto → the theme's container corner (`rounded-md` token → rounded-2xl).
    expect(card(container).className).toContain("rounded-2xl");
    const { container: pinned } = render(
      <VariableMenu groups={GROUPS} corner="none" onSelect={() => {}} />,
    );
    expect(card(pinned).className).toContain("rounded-none");
  });
});

describe("VariableMenu (behaviours)", () => {
  const GROUPS: SmartVariableGroup[] = [
    {
      id: "app",
      label: "App",
      tone: "violet",
      variables: [
        { key: "REGION", label: "Region", value: "eu-west-1" },
        { key: "KEY", label: "API key", value: "abc", secret: true },
      ],
    },
    { id: "secrets", label: "Vault", variables: [] },
  ];

  const search = () => screen.getByPlaceholderText("Search variables...");

  it("titles the card and honours a custom title", () => {
    render(<VariableMenu groups={GROUPS} onSelect={() => {}} />);
    expect(screen.getByText("Insert variable")).toBeInTheDocument();
    render(
      <VariableMenu
        groups={GROUPS}
        title="Dock a token"
        onSelect={() => {}}
      />,
    );
    expect(screen.getByText("Dock a token")).toBeInTheDocument();
  });

  it("takes the shared control scale", () => {
    // Was a component-local `sm | md | lg` — lives here now that the search
    // field is the card's own furniture, not the field's.
    for (const size of CONTROL_SIZES) {
      const { unmount } = render(
        <VariableMenu groups={GROUPS} onSelect={vi.fn()} size={size} />,
      );
      expect(screen.getByText("Insert variable")).toBeTruthy();
      unmount();
    }
  });

  it("renders one tab per group with a live count badge", () => {
    render(<VariableMenu groups={GROUPS} onSelect={() => {}} />);
    expect(screen.getByRole("tab", { name: /App/ })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Vault/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Vault/ }));
    expect(screen.getByText("No vault variables.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /App/ }));
    expect(screen.getByText("Region")).toBeInTheDocument();
  });

  it("filters across tabs, updating the badges and the empty message", async () => {
    render(<VariableMenu groups={GROUPS} onSelect={() => {}} />);
    fireEvent.change(search(), { target: { value: "KEY" } });
    await waitFor(() =>
      expect(screen.queryByText("Region")).not.toBeInTheDocument(),
    );
    expect(screen.getByText("API key")).toBeInTheDocument();
    fireEvent.change(search(), { target: { value: "nothing" } });
    await waitFor(() =>
      expect(
        screen.getAllByText(/Nothing matches .nothing./).length,
      ).toBeGreaterThan(0),
    );
  });

  it("rows wash neutral on hover - not their group tone", () => {
    render(<VariableMenu groups={GROUPS} onSelect={() => {}} />);
    const row = screen.getByRole("option", { name: /Region/ });
    const classes = row.className.split(" ");
    expect(classes).toEqual(expect.arrayContaining(POPUP_ROW_WASH.hover.split(" ")));
    // The focus-visible ring legitimately carries the group's violet;
    // only a violet HOVER wash would be the tone-tinted-menu bug.
    expect(
      classes.some((c) => c.startsWith("hover:") && c.includes("violet")),
    ).toBe(false);
  });

  it("selects the variable object", () => {
    const onSelect = vi.fn();
    render(<VariableMenu groups={GROUPS} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("option", { name: /Region/ }));
    expect(onSelect).toHaveBeenCalledWith(
      expect.objectContaining({
        fullToken: "{{ var::app::REGION }}",
        name: "REGION",
      }),
    );
  });

  it("shows resolved values - masked for secrets, rose when missing", () => {
    const resolve = vi.fn((v) =>
      v.name === "KEY"
        ? { state: "resolved" as const, value: v.value ?? "" }
        : { state: "missing" as const, value: "" },
    );
    render(
      <VariableMenu groups={GROUPS} onSelect={() => {}} resolve={resolve} />,
    );
    // Secrets never print their value.
    expect(screen.getByText("••••••")).toBeInTheDocument();
    const missing = screen.getByText("—");
    expect(missing.className.split(" ")).toContain("text-rose-500");
  });

  it("says so when there are no groups at all", () => {
    render(<VariableMenu groups={[]} onSelect={() => {}} />);
    expect(screen.getByText("No variables available.")).toBeInTheDocument();
  });

  it("shows a spinner row while the caller loads groups", () => {
    render(<VariableMenu groups={GROUPS} onSelect={() => {}} loading />);
    // Every tab panel mounts, so each lane carries the spinner row.
    expect(screen.getAllByText("Loading variables…").length).toBeGreaterThan(0);
    expect(screen.queryByRole("option")).toBeNull();
  });

  it("closes from the header button", () => {
    const onClose = vi.fn();
    render(
      <VariableMenu groups={GROUPS} onSelect={() => {}} onClose={onClose} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalled();
  });

  it("Escape closes when the search box is empty, and defers to its clear otherwise", async () => {
    const onClose = vi.fn();
    render(
      <VariableMenu groups={GROUPS} onSelect={() => {}} onClose={onClose} />,
    );
    fireEvent.keyDown(screen.getByText("Insert variable"), {
      key: "Escape",
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    onClose.mockClear();
    fireEvent.change(search(), { target: { value: "REGION" } });
    // Wait for the debounced onSearch to land in the card's own state -
    // the input's value runs ahead of it.
    await waitFor(() =>
      expect(screen.queryByText("API key")).not.toBeInTheDocument(),
    );
    // Text in the box: Escape belongs to SearchBar's clear, not to us.
    fireEvent.keyDown(screen.getByText("Insert variable"), {
      key: "Escape",
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it("prefills from initialSearch", () => {
    render(
      <VariableMenu
        groups={GROUPS}
        initialSearch="KEY"
        onSelect={() => {}}
      />,
    );
    expect(search().getAttribute("value")).toBe("KEY");
    expect(screen.getByText("API key")).toBeInTheDocument();
    expect(screen.queryByText("Region")).not.toBeInTheDocument();
  });

  it("hides the SearchBar entirely for a field host (searchBar=false)", () => {
    render(
      <VariableMenu
        groups={GROUPS}
        onSelect={() => {}}
        searchBar={false}
        query=""
      />,
    );
    expect(
      screen.queryByPlaceholderText("Search variables..."),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: /REGION/ })).toBeInTheDocument();
  });

  it("a controlled query filters the rows without its own search box", () => {
    render(
      <VariableMenu
        groups={[
          {
            id: "app",
            label: "App",
            variables: [
              { key: "REGION", label: "Region", value: "eu" },
              { key: "KEY", label: "API key", value: "abc" },
            ],
          },
        ]}
        onSelect={() => {}}
        searchBar={false}
        query="KEY"
      />,
    );
    expect(screen.getByRole("option", { name: /API key/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Region/ })).toBeNull();
  });

  it("lights the host's cursor row and wires its option id", () => {
    render(
      <VariableMenu
        groups={GROUPS}
        onSelect={() => {}}
        searchBar={false}
        query=""
        activeIndex={0}
        getOptionId={(i) => `vp-list-option-${i}`}
        listId="vp-list"
      />,
    );
    const row = screen.getByRole("option", { name: /REGION/ });
    expect(row.getAttribute("id")).toBe("vp-list-option-0");
    expect(row.getAttribute("data-active")).toBe("true");
    expect(row.getAttribute("aria-selected")).toBe("true");
    const classes = row.className.split(" ");
    expect(classes).toEqual(
      expect.arrayContaining(POPUP_ROW_WASH.cursor.split(" ")),
    );
    expect(
      document.querySelector('#vp-list[role="listbox"]'),
    ).not.toBeNull();
  });

  it("localises title, close and empty text", () => {
    render(
      <I18nProvider locales={{}} locale="de" detect={false} storageKey={null}>
        <VariableMenu
          groups={GROUPS}
          onSelect={() => {}}
          onClose={() => {}}
        />
      </I18nProvider>,
    );
    expect(screen.getByText("Variable einfügen")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Schließen" }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: /Vault/ }));
    expect(screen.getByText("Keine vault-Variablen.")).toBeInTheDocument();
  });
});

describe("VariableMenu — optionHoverTone (popup row wash)", () => {
  const GROUPS: SmartVariableGroup[] = [
    {
      id: "app",
      label: "App",
      variables: [{ key: "REGION", label: "Region", value: "eu-west-1" }],
    },
  ];
  const row = () => screen.getByRole("option", { name: /Region/ });

  it("unconfigured rows wear the neutral constant, nothing toned", () => {
    render(<VariableMenu groups={GROUPS} onSelect={() => {}} />);
    const classes = row().className.split(" ");
    expect(classes).toEqual(
      expect.arrayContaining(POPUP_ROW_WASH.hover.split(" ")),
    );
    expect(row().className).not.toMatch(/-500\/15/);
  });

  it("optionHoverTone paints the row under the pointer", () => {
    render(
      <VariableMenu
        groups={GROUPS}
        optionHoverTone="rose"
        onSelect={() => {}}
      />,
    );
    expect(row().className.split(" ")).toEqual(
      expect.arrayContaining([
        "hover:bg-rose-500/15",
        "dark:hover:bg-rose-500/20",
      ]),
    );
    expect(
      row().className.split(" ").filter((c) => c.startsWith("hover:bg-")).length,
    ).toBe(1);
  });

  it('"selected" follows the effective row tone', () => {
    const plain = render(
      <VariableMenu groups={GROUPS} optionHoverTone="selected" onSelect={() => {}} />,
    );
    expect(row().className.split(" ")).toEqual(
      expect.arrayContaining([
        "hover:bg-blue-500/15",
        "dark:hover:bg-blue-500/20",
      ]),
    );
    plain.unmount();
    // Per-group colour rides the badge and the tab; `optionHoverTone` is the
    // caller overruling on purpose, so the row wash follows the group hue.
    render(
      <VariableMenu
        groups={[{ ...GROUPS[0], tone: "violet" }]}
        optionHoverTone="selected"
        onSelect={() => {}}
      />,
    );
    expect(row().className.split(" ")).toEqual(
      expect.arrayContaining([
        "hover:bg-violet-500/15",
        "dark:hover:bg-violet-500/20",
      ]),
    );
  });
});
