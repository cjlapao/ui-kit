import { beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import React from "react";
import { IconProvider } from "../contexts/IconContext";
import FileTree, { resetFileTreeWarned } from "./FileTree";
import type { TreeItem } from "./Tree";

// A little filesystem: / → home → user → Documents(README.md) + Pictures,
// and /etc as the second top-level folder.
const fs: TreeItem[] = [
  {
    id: "root",
    label: "/",
    children: [
      {
        id: "home",
        label: "home",
        children: [
          {
            id: "user",
            label: "user",
            children: [
              {
                id: "docs",
                label: "Documents",
                children: [{ id: "readme", label: "README.md" }],
              },
              { id: "pic", label: "Pictures" },
            ],
          },
        ],
      },
      { id: "etc", label: "etc" },
    ],
  },
];

const row = (label: string) => screen.queryByRole("treeitem", { name: label });
const up = () => screen.getByRole("button", { name: "Go up one level" });
const chip = (label: string) => screen.getByRole("button", { name: label });

const enter = (label: string) => {
  const target = screen.getByRole("treeitem", { name: label });
  fireEvent.click(target);
  fireEvent.click(target);
  fireEvent.dblClick(target);
};

beforeEach(() => {
  resetFileTreeWarned();
});

describe("FileTree — header", () => {
  it("names the toolbar and the up button, and shows the root label", () => {
    render(<FileTree items={fs} rootLabel="Workspace" ariaLabel="Files" />);
    expect(screen.getByRole("toolbar", { name: "File navigation" })).toBeTruthy();
    expect(screen.getByText("Workspace")).toBeTruthy();
    expect(up()).toBeDisabled();
  });

  it("shows the current folder's label as the bold name", () => {
    render(<FileTree items={fs} defaultCurrentId="user" ariaLabel="Files" />);
    expect(screen.getByText("user")).toBeTruthy();
    expect(row("Documents")).toBeTruthy();
    expect(row("README.md")).toBeNull();
  });

  it("disables up at the implicit top and at an explicit boundary", () => {
    const { unmount } = render(
      <FileTree items={fs} rootLabel="/" ariaLabel="Files" />,
    );
    expect(up()).toBeDisabled();
    unmount();

    render(
      <FileTree items={fs} topId="home" defaultCurrentId="user" ariaLabel="Files" />,
    );
    expect(up()).toBeEnabled(); // "user" sits under the ceiling
    fireEvent.click(up());
    // Now at the boundary (home): its children show, up goes dark, and the
    // boundary names itself — not rootLabel.
    expect(row("user")).toBeTruthy();
    expect(screen.getByText("home")).toBeTruthy();
    expect(up()).toBeDisabled();
  });
});

describe("FileTree — quick links", () => {
  it("re-roots on click and reports the change", () => {
    const onCurrentChange = vi.fn();
    render(
      <FileTree
        items={fs}
        rootLabel="/"
        ariaLabel="Files"
        quickLinks={[{ id: "docs", label: "Documents" }]}
        onCurrentChange={onCurrentChange}
      />,
    );
    fireEvent.click(chip("Documents"));
    expect(onCurrentChange).toHaveBeenCalledWith("docs");
    expect(row("README.md")).toBeTruthy();
    expect(row("Pictures")).toBeNull();
  });

  it("renders unknown and above-boundary ids disabled, never broken", () => {
    render(
      <FileTree
        items={fs}
        topId="home"
        ariaLabel="Files"
        quickLinks={[
          { id: "ghost", label: "Nowhere" },
          { id: "etc", label: "Etc" },
          { id: "pic", label: "Pictures" },
        ]}
      />,
    );
    expect(chip("Nowhere")).toBeDisabled();
    expect(chip("Etc")).toBeDisabled(); // sibling of the boundary — outside it
    expect(chip("Pictures")).toBeEnabled();
  });

  it("treats a link at the current folder as a no-op", () => {
    const onCurrentChange = vi.fn();
    render(
      <FileTree
        items={fs}
        defaultCurrentId="user"
        ariaLabel="Files"
        quickLinks={[{ id: "user", label: "User" }]}
        onCurrentChange={onCurrentChange}
      />,
    );
    fireEvent.click(chip("User"));
    expect(onCurrentChange).not.toHaveBeenCalled();
  });
});

describe("FileTree — re-rooting", () => {
  it("enters a folder on double-click", () => {
    const onCurrentChange = vi.fn();
    render(<FileTree items={fs} rootLabel="/" ariaLabel="Files" onCurrentChange={onCurrentChange} />);
    enter("/");
    expect(onCurrentChange).toHaveBeenCalledWith("root");
    expect(row("home")).toBeTruthy();
    expect(row("etc")).toBeTruthy();
  });

  it("enters a folder with Enter", () => {
    render(<FileTree items={fs} rootLabel="/" ariaLabel="Files" />);
    const slash = screen.getByRole("treeitem", { name: "/" });
    slash.focus();
    fireEvent.keyDown(slash, { key: "Enter" });
    expect(row("home")).toBeTruthy();
  });

  it("climbs with the up button, all the way to the implicit top", () => {
    const onCurrentChange = vi.fn();
    render(
      <FileTree
        items={[
          { id: "a", label: "Alpha", children: [{ id: "a1", label: "A1" }] },
          { id: "b", label: "Beta" },
        ]}
        defaultCurrentId="a"
        ariaLabel="Files"
        onCurrentChange={onCurrentChange}
      />,
    );
    expect(row("A1")).toBeTruthy();
    fireEvent.click(up());
    expect(onCurrentChange).toHaveBeenCalledWith(null);
    expect(row("Alpha")).toBeTruthy();
    expect(row("Beta")).toBeTruthy();
    expect(up()).toBeDisabled();
  });

  it("lets the page own activation: no re-root, folders just report", () => {
    const onActivate = vi.fn();
    render(
      <FileTree items={fs} rootLabel="/" ariaLabel="Files" onActivate={onActivate} />,
    );
    const slash = screen.getByRole("treeitem", { name: "/" });
    fireEvent.click(slash.querySelector("button")!); // chevron opens it
    enter("etc");
    enter("/");
    expect(onActivate).toHaveBeenCalledTimes(2);
    expect(onActivate).toHaveBeenCalledWith(expect.objectContaining({ id: "etc" }));
    expect(onActivate).toHaveBeenCalledWith(expect.objectContaining({ id: "root" }));
    // Nothing moved: still the implicit top, the double-clicked folder is not
    // left flipped — the pairing undo survived — and the chevron's own open
    // is untouched, which is what the undo restored.
    expect(screen.getByRole("treeitem", { name: "etc" })).toBeTruthy();
    expect(slash).toHaveAttribute("aria-expanded", "true");
  });

  it("lands focus on the first enabled row when the rows had focus", () => {
    render(<FileTree items={fs} rootLabel="/" ariaLabel="Files" />);
    const slash = screen.getByRole("treeitem", { name: "/" });
    slash.focus();
    enter("/");
    expect(screen.getByRole("treeitem", { name: "home" })).toHaveFocus();
  });

  it("leaves selection and folds alone across a re-root", () => {
    const onCurrentChange = vi.fn();
    render(
      <FileTree
        items={fs}
        defaultCurrentId="docs"
        selectionMode="multiple"
        ariaLabel="Files"
        quickLinks={[{ id: "docs", label: "To Documents" }]}
        onCurrentChange={onCurrentChange}
      />,
    );
    fireEvent.click(screen.getByRole("treeitem", { name: "README.md" }));
    fireEvent.click(up()); // to user
    expect(row("Documents")).toBeTruthy();
    fireEvent.click(up()); // to home
    expect(row("user")).toBeTruthy();
    fireEvent.click(up()); // into the root's contents: home, etc
    expect(row("home")).toBeTruthy();
    expect(row("etc")).toBeTruthy();
    fireEvent.click(up()); // and up from there is the implicit top
    expect(row("/")).toBeTruthy();
    expect(onCurrentChange).toHaveBeenLastCalledWith(null);
    expect(up()).toBeDisabled();
    // Back down the same path through a chip: the choice survived every
    // swap of the inner Tree's items.
    fireEvent.click(chip("To Documents"));
    expect(
      screen.getByRole("treeitem", { name: "README.md" }),
    ).toHaveAttribute("aria-selected", "true");
  });
});

describe("FileTree — the boundary", () => {
  it("clamps a currentId from above the ceiling and warns once", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(
      <FileTree items={fs} topId="home" currentId="etc" ariaLabel="Files" />,
    );
    // etc is outside the ceiling: the boundary shows instead, never etc.
    expect(row("user")).toBeTruthy();
    expect(row("etc")).toBeNull();
    expect(screen.getByText("home")).toBeTruthy();
    fireEvent.click(up());
    fireEvent.click(up());
    fireEvent.click(up());
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("treats an unknown topId like unset, with a warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    render(<FileTree items={fs} topId="nowhere" rootLabel="/" ariaLabel="Files" />);
    expect(up()).toBeDisabled();
    enter("/");
    expect(row("etc")).toBeTruthy();
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("shows emptyMessage for an empty folder", () => {
    render(
      <FileTree
        items={fs}
        defaultCurrentId="etc"
        ariaLabel="Files"
        emptyMessage="This folder is empty."
      />,
    );
    expect(screen.getByText("This folder is empty.")).toBeTruthy();
  });

  it("stays controlled: currentId reports but does not move", () => {
    const onCurrentChange = vi.fn();
    render(
      <FileTree
        items={fs}
        currentId="user"
        ariaLabel="Files"
        onCurrentChange={onCurrentChange}
        quickLinks={[{ id: "pic", label: "Pictures" }]}
      />,
    );
    fireEvent.click(chip("Pictures"));
    expect(onCurrentChange).toHaveBeenCalledWith("pic");
    // The page never moved its own prop, so the view stays inside "user".
    expect(screen.getByText("user")).toBeTruthy();
    expect(row("README.md")).toBeNull();
  });
});

/* ── file-type icons ─────────────────────────────────────────────────────── */

/** Captures every value the decoration hands the renderer, name or element. */
const renderSpyed = (ui: React.ReactElement) => {
  const spy = vi.fn((
    icon: string | React.ReactElement,
    _size: unknown,
    _className?: unknown,
  ) => (typeof icon === "string" ? <span data-icon={icon} /> : icon));
  render(<IconProvider renderIcon={spy as never}>{ui}</IconProvider>);
  return spy.mock.calls.map((call) => call[0]);
};

describe("FileTree — file-type icons", () => {
  it("the map replaces even the icon the data carries", () => {
    const items: TreeItem[] = [
      { id: "r", label: "/", children: [{ id: "m", label: "README.md", icon: "Settings" }] },
    ];
    const seen = renderSpyed(
      <FileTree items={items} defaultCurrentId="r" ariaLabel="Files" fileIcons={{ ".md": "Library" }} />,
    );
    expect(seen).toContain("Library");
    expect(seen).not.toContain("Settings");
  });

  it("the data icon beats the starter map", () => {
    const items: TreeItem[] = [
      { id: "r", label: "/", children: [{ id: "a", label: "a.ts", icon: "Settings" }] },
    ];
    const seen = renderSpyed(<FileTree items={items} defaultCurrentId="r" ariaLabel="Files" />);
    expect(seen).toContain("Settings");
    expect(seen).not.toContain("Code"); // the starter's opinion on .ts
  });

  it("the starter map fills what nobody chose, and fileIcon is the floor", () => {
    const items: TreeItem[] = [
      { id: "r", label: "/", children: [
        { id: "a", label: "a.ts" },
        { id: "n", label: "notes.txt" },
      ] },
    ];
    const seen = renderSpyed(<FileTree items={items} defaultCurrentId="r" ariaLabel="Files" />);
    expect(seen).toContain("Code"); // .ts from the starter
    expect(seen).toContain("File"); // .txt: nobody claimed it
    const seen2 = renderSpyed(
      <FileTree items={items} defaultCurrentId="r" ariaLabel="Files" fileIcon="Library" />,
    );
    expect(seen2).toContain("Library");
    expect(seen2).not.toContain("File");
  });

  it("matches the longest extension, then the file name, then the star", () => {
    const items: TreeItem[] = [
      { id: "r", label: "/", children: [
        { id: "x", label: "a.test.tsx" },
        { id: "y", label: "b.tsx" },
        { id: "z", label: "Dockerfile" },
        { id: "w", label: "mystery" },
      ] },
    ];
    const seen = renderSpyed(
      <FileTree
        items={items}
        defaultCurrentId="r"
        ariaLabel="Files"
        fileIcons={{ ".test.tsx": "Script", ".tsx": "Code", "Dockerfile": "Library", "*": "Settings" }}
      />,
    );
    expect(seen).toContain("Script"); // the longest suffix, not ".tsx"
    expect(seen).toContain("Code"); // the plain extension still applies
    expect(seen).toContain("Library"); // exact file name, case-insensitively
    expect(seen).toContain("Settings"); // the star catches what none matched
  });

it("wraps an SVG component in CustomIcon so the row still sizes it", () => {
    const Go = () => <svg />;
    const items: TreeItem[] = [
      { id: "r", label: "/", children: [{ id: "m", label: "main.go" }] },
    ];
    const seen = renderSpyed(
      <FileTree items={items} defaultCurrentId="r" ariaLabel="Files" fileIcons={{ ".go": Go }} />,
    );
    const wrapped = seen.find((icon) => React.isValidElement(icon)) as
      | React.ReactElement<{ icon?: unknown; size?: string }>
      | undefined;
    expect(wrapped).toBeTruthy();
    expect(wrapped!.props.icon).toBe(Go);
    expect(wrapped!.props.size).toBe("sm");
  });

  it("never decorates a folder, whatever it is named", () => {
    const items: TreeItem[] = [
      { id: "r", label: "/", children: [
        { id: "f", label: "notes.md", children: [{ id: "c", label: "inner" }] },
      ] },
    ];
    const seen = renderSpyed(<FileTree items={items} defaultCurrentId="r" ariaLabel="Files" />);
    // The folder row shows a chevron and no file icon: the starter's Book
    // for ".md" applies to files only.
    expect(seen).toContain("ChevronRight");
    expect(seen.filter((icon) => icon === "Book")).toHaveLength(0);
  });
});

/* ── path bar ────────────────────────────────────────────────────────────── */

const pathInput = () =>
    screen.getByRole("textbox", { name: "Folder path" }) as HTMLInputElement;
const openPath = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const typePath = (value: string) => fireEvent.change(pathInput(), { target: { value } });
const pressEnter = () => fireEvent.keyDown(pathInput(), { key: "Enter" });

describe("FileTree — path bar", () => {
  it("opens an input holding the full path", () => {
    render(<FileTree items={fs} rootLabel="/" defaultCurrentId="user" ariaLabel="Files" />);
    openPath("user");
    expect((pathInput() as HTMLInputElement).value).toBe("/home/user");
  });

  it("Enter commits a relative chain and reports the visit", () => {
    const onCurrentChange = vi.fn();
    render(<FileTree items={fs} rootLabel="/" ariaLabel="Files" onCurrentChange={onCurrentChange} />);
    openPath("/");
    typePath("home/user");
    pressEnter();
    expect(onCurrentChange).toHaveBeenCalledWith("user");
    expect(row("Documents")).toBeTruthy();
  });

  it("reads the root word, backslashes and any casing as the same path", () => {
    render(<FileTree items={fs} rootLabel="C:" ariaLabel="Files" />);
    openPath("C:");
    typePath("C:\\HOME\\user");
    pressEnter();
    expect(row("Documents")).toBeTruthy();
  });

  it("an invalid path errors in place until Enter finds a valid one", () => {
    render(<FileTree items={fs} rootLabel="/" ariaLabel="Files" />);
    openPath("/");
    typePath("nope");
    pressEnter();
    expect(pathInput()).toBeTruthy(); // still open
    expect(pathInput().getAttribute("aria-invalid")).toBe("true");
    typePath("home");
    expect(pathInput().getAttribute("aria-invalid")).toBeNull(); // typing clears the verdict
    pressEnter();
    expect(row("user")).toBeTruthy();
  });

  it("a file is not a place", () => {
    render(<FileTree items={fs} rootLabel="/" ariaLabel="Files" />);
    openPath("/");
    typePath("/home/user/Documents/README.md");
    pressEnter();
    expect(pathInput().getAttribute("aria-invalid")).toBe("true");
  });

  it("escape and blur revert without moving", () => {
    const onCurrentChange = vi.fn();
    render(<FileTree items={fs} rootLabel="/" ariaLabel="Files" onCurrentChange={onCurrentChange} />);
    openPath("/");
    typePath("home/user");
    fireEvent.keyDown(pathInput(), { key: "Escape" });
    expect(screen.queryByRole("textbox")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "/" }));
    typePath("home");
    fireEvent.blur(pathInput());
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(onCurrentChange).not.toHaveBeenCalled();
  });

  it("the ceiling denies the way up", () => {
    render(<FileTree items={fs} topId="user" ariaLabel="Files" />);
    openPath("user");
    typePath("home");
    pressEnter();
    expect(pathInput().getAttribute("aria-invalid")).toBe("true");
  });

  it("a typed visit lands focus on the first row", () => {
    render(<FileTree items={fs} rootLabel="/" ariaLabel="Files" />);
    openPath("/");
    typePath("home/user");
    pressEnter();
    expect(screen.getByRole("treeitem", { name: "Documents" })).toHaveFocus();
  });
});

/* ── search ──────────────────────────────────────────────────────────────── */

const searchTrigger = () =>
  screen.queryByRole("button", {
    name: "Search this folder",
  }) as HTMLButtonElement | null;
const searchRow = () =>
  document.querySelector("[data-slot='filetree-search']") as HTMLElement | null;
const searchField = () =>
  screen.getByRole("textbox", { name: "Search this folder" }) as HTMLInputElement;
/** The bar `SearchBar` paints around its input — the element the size tokens hit. */
const searchBar = () => searchField().closest("div") as HTMLElement;
const openSearch = (): HTMLInputElement => {
  fireEvent.click(searchTrigger()!);
  return searchField();
};
const typeSearch = (value: string): void => {
  fireEvent.change(searchField(), { target: { value } });
};
const commitSearch = (value: string): void => {
  typeSearch(value);
  fireEvent.keyDown(searchField(), { key: "Enter" });
};
const clearSearch = (): void => {
  fireEvent.click(screen.getByRole("button", { name: "Clear search" }));
};

describe("FileTree — search", () => {
  it("ships no trigger and no row", () => {
    render(<FileTree items={fs} ariaLabel="Files" />);
    expect(searchTrigger()).toBeNull();
    expect(searchRow()).toBeNull();
  });

  it("names the trigger and keeps the row mounted but inert while closed", () => {
    render(<FileTree items={fs} ariaLabel="Files" showSearch />);
    const trigger = searchTrigger()!;
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    const row = searchRow()!;
    // Mounted, not rendered: `aria-controls` has to name something that exists,
    // and a typed draft outlives the field being hidden.
    expect(row.hidden).toBe(true);
    expect(row.hasAttribute("inert")).toBe(true);
    expect(document.getElementById(trigger.getAttribute("aria-controls")!)).toBe(
      row,
    );
  });

  it("opens on click, moves the caret in, and names the field with the trigger's phrase", () => {
    render(<FileTree items={fs} ariaLabel="Files" showSearch />);
    const input = openSearch();
    expect(searchRow()!.hidden).toBe(false);
    expect(searchRow()!.hasAttribute("inert")).toBe(false);
    expect(searchTrigger()!.getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement).toBe(input);
    expect(input.getAttribute("placeholder")).toBe("Search this folder");
  });

  it("filters nothing while the reader is only typing", () => {
    render(<FileTree items={fs} defaultCurrentId="user" ariaLabel="Files" showSearch />);
    expect(row("Documents")).toBeTruthy();
    openSearch();
    typeSearch("README");
    expect(row("Documents")).toBeTruthy(); // the folder is where it was
    expect(row("README.md")).toBeNull(); // and nothing surfaced either
  });

  it("filters on Enter, surfacing a match from a folder nobody opened", () => {
    render(<FileTree items={fs} defaultCurrentId="user" ariaLabel="Files" showSearch />);
    openSearch();
    commitSearch("rea");
    expect(row("README.md")).toBeTruthy(); // the hit
    expect(row("Documents")).toBeTruthy(); // its ancestor, kept and forced open
    expect(row("Pictures")).toBeNull();
  });

  it("releases the whole folder the instant the field is cleared", () => {
    render(<FileTree items={fs} defaultCurrentId="user" ariaLabel="Files" showSearch />);
    openSearch();
    commitSearch("rea");
    expect(row("Pictures")).toBeNull();
    clearSearch();
    expect(row("Pictures")).toBeTruthy();
    expect(row("README.md")).toBeNull();
    expect(searchField().value).toBe("");
  });

  it("releases the filter on Escape and leaves the field open", () => {
    render(<FileTree items={fs} defaultCurrentId="user" ariaLabel="Files" showSearch />);
    openSearch();
    commitSearch("rea");
    fireEvent.keyDown(searchField(), { key: "Escape" });
    expect(row("Pictures")).toBeTruthy();
    expect(row("README.md")).toBeNull();
    expect(searchTrigger()!.getAttribute("aria-expanded")).toBe("true");
  });

  it("keeps one filter axis: the page's prop answers, then yields to the term", () => {
    render(
      <FileTree
        items={fs}
        defaultCurrentId="user"
        filter="Pictures"
        ariaLabel="Files"
        showSearch
      />,
    );
    expect(row("Pictures")).toBeTruthy();
    expect(row("Documents")).toBeNull();
    openSearch();
    commitSearch("Documents");
    expect(row("Documents")).toBeTruthy(); // the term took the axis over
    expect(row("Pictures")).toBeNull();
    clearSearch();
    expect(row("Pictures")).toBeTruthy(); // and handed it back
    expect(row("Documents")).toBeNull();
  });

  it("carries the term across a re-root", () => {
    render(<FileTree items={fs} defaultCurrentId="user" ariaLabel="Files" showSearch />);
    openSearch();
    commitSearch("rea"); // the hit is README.md, two levels down
    expect(row("README.md")).toBeTruthy();
    fireEvent.click(up()); // home, whose only child is `user`
    expect(searchField().value).toBe("rea"); // the field still shows what filters
    expect(searchTrigger()!.getAttribute("aria-expanded")).toBe("true");
    // Still working in the new folder too: `user` is kept as the ancestor of a
    // hit nobody here can see yet, and the branch is forced open to show it.
    expect(row("README.md")).toBeTruthy();
    expect(row("Pictures")).toBeNull(); // a sibling of the hit stays hidden
    clearSearch();
    expect(row("README.md")).toBeNull(); // released: `user` is closed again
    expect(row("user")).toBeTruthy();
  });

  it("hides the field without forgetting what was typed in it", () => {
    render(<FileTree items={fs} defaultCurrentId="user" ariaLabel="Files" showSearch />);
    openSearch();
    commitSearch("Documents");
    typeSearch("Documents and more"); // a draft nobody committed
    fireEvent.click(searchTrigger()!); // close
    expect(searchRow()!.hidden).toBe(true);
    expect(row("Pictures")).toBeNull(); // hidden, not undone: still filtering
    fireEvent.click(searchTrigger()!); // reopen
    expect(searchField().value).toBe("Documents and more");
    expect(row("Documents")).toBeTruthy();
  });

  it("tells an empty folder from a folder the term none of", () => {
    const first = render(
      <FileTree
        items={fs}
        defaultCurrentId="user"
        ariaLabel="Files"
        showSearch
        searchEmptyMessage="Nothing here matches that"
      />,
    );
    openSearch();
    commitSearch("zzz");
    expect(screen.getByText("Nothing here matches that")).toBeTruthy();
    first.unmount();

    render(
      <FileTree
        items={fs}
        defaultCurrentId="pic"
        ariaLabel="Files"
        showSearch
        emptyMessage="This folder has nothing in it"
        searchEmptyMessage="Nothing here matches that"
      />,
    );
    openSearch();
    commitSearch("anything");
    expect(screen.getByText("This folder has nothing in it")).toBeTruthy();
    expect(screen.queryByText("Nothing here matches that")).toBeNull();
  });

  it("hands the field's properties to the page", () => {
    render(
      <FileTree
        items={fs}
        defaultCurrentId="user"
        ariaLabel="Files"
        showSearch
        searchProps={{ placeholder: "Find a file in here", disabled: true }}
      />,
    );
    openSearch();
    expect(searchField().getAttribute("placeholder")).toBe("Find a file in here");
    expect(searchField().disabled).toBe(true);
  });

  it("sizes the field a step below the tree's own density", () => {
    const md = render(
      <FileTree items={fs} defaultCurrentId="user" ariaLabel="Files" showSearch />,
    );
    openSearch();
    expect(searchBar().classList.contains("px-2.5")).toBe(true); // SearchBar "sm"
    md.unmount();

    render(
      <FileTree
        items={fs}
        defaultCurrentId="user"
        size="sm"
        ariaLabel="Files"
        showSearch
      />,
    );
    openSearch();
    expect(searchBar().classList.contains("px-2")).toBe(true); // SearchBar "xs"
  });

  it("lets the page ask typing to be the search", async () => {
    render(
      <FileTree
        items={fs}
        defaultCurrentId="user"
        ariaLabel="Files"
        showSearch
        searchProps={{ autoSearch: true, debounceMs: 0 }}
      />,
    );
    openSearch();
    typeSearch("rea");
    await waitFor(() => expect(row("README.md")).toBeTruthy());
    expect(row("Pictures")).toBeNull();
  });

  it("leaves the search alone while the folder is locked", () => {
    render(
      <FileTree
        items={fs}
        defaultCurrentId="user"
        topId="root"
        locked
        ariaLabel="Files"
        showSearch
      />,
    );
    expect(up()).toBeDisabled(); // the moves are locked
    expect(searchTrigger()!.disabled).toBe(false); // the reads are not
    openSearch();
    commitSearch("Pictures");
    expect(row("Pictures")).toBeTruthy();
    expect(row("Documents")).toBeNull();
  });

  it("reports commits, not keystrokes", () => {
    const onSearchTermChange = vi.fn();
    render(
      <FileTree
        items={fs}
        defaultCurrentId="user"
        ariaLabel="Files"
        showSearch
        onSearchTermChange={onSearchTermChange}
      />,
    );
    openSearch();
    typeSearch("rea");
    typeSearch("read");
    expect(onSearchTermChange).not.toHaveBeenCalled();
    fireEvent.keyDown(searchField(), { key: "Enter" });
    expect(onSearchTermChange).toHaveBeenCalledTimes(1);
    expect(onSearchTermChange).toHaveBeenLastCalledWith("read");
    clearSearch();
    expect(onSearchTermChange).toHaveBeenCalledTimes(2);
    expect(onSearchTermChange).toHaveBeenLastCalledWith("");
  });

  it("wears the term on the trigger, never the typing", () => {
    render(<FileTree items={fs} defaultCurrentId="user" ariaLabel="Files" showSearch />);
    expect(searchTrigger()!.className).not.toContain("bg-neutral-200/80");
    openSearch();
    typeSearch("rea");
    expect(searchTrigger()!.className).not.toContain("bg-neutral-200/80");
    fireEvent.keyDown(searchField(), { key: "Enter" });
    expect(searchTrigger()!.className).toContain("bg-neutral-200/80");
    fireEvent.keyDown(searchField(), { key: "Escape" });
    expect(searchTrigger()!.className).not.toContain("bg-neutral-200/80");
  });
});

/* ── frame ───────────────────────────────────────────────────────────────── */

describe("FileTree — locked root", () => {
  it("stops double-click and Enter from entering a folder", () => {
    const onCurrentChange = vi.fn();
    render(
      <FileTree
        items={fs}
        rootLabel="/"
        ariaLabel="Files"
        locked
        onCurrentChange={onCurrentChange}
      />,
    );
    enter("/");
    const slash = screen.getByRole("treeitem", { name: "/" });
    slash.focus();
    fireEvent.keyDown(slash, { key: "Enter" });
    expect(onCurrentChange).not.toHaveBeenCalled();
    expect(row("home")).toBeNull(); // still looking at the root's contents
  });

  it("disables up, quick links and the address bar at once", () => {
    render(
      <FileTree
        items={fs}
        defaultCurrentId="user"
        ariaLabel="Files"
        locked
        quickLinks={[{ id: "docs", label: "Documents" }]}
      />,
    );
    expect(up()).toBeDisabled(); // would climb out of the locked root
    expect(chip("Documents")).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "user" }));
    expect(screen.queryByRole("textbox")).toBeNull(); // the name is inert
  });

  it("keeps the page's onActivate reporting while nothing re-roots", () => {
    const onActivate = vi.fn();
    const onCurrentChange = vi.fn();
    render(
      <FileTree
        items={fs}
        defaultCurrentId="user"
        ariaLabel="Files"
        locked
        onActivate={onActivate}
        onCurrentChange={onCurrentChange}
      />,
    );
    enter("Documents");
    expect(onActivate).toHaveBeenCalledWith(
      expect.objectContaining({ id: "docs" }),
    );
    expect(onCurrentChange).not.toHaveBeenCalled();
    expect(row("README.md")).toBeNull();
  });

  it("follows the page: a controlled currentId still moves the view", () => {
    const { rerender } = render(
      <FileTree items={fs} currentId="user" ariaLabel="Files" locked />,
    );
    expect(row("Documents")).toBeTruthy();
    rerender(<FileTree items={fs} currentId="etc" ariaLabel="Files" locked />);
    // etc has no children — the empty viewport is proof the view moved.
    expect(screen.getByText("etc")).toBeTruthy();
    expect(row("Documents")).toBeNull();
  });

  it("stays browsable inside the locked root: row click still opens", () => {
    render(
      <FileTree items={fs} defaultCurrentId="user" ariaLabel="Files" locked />,
    );
    fireEvent.click(screen.getByRole("treeitem", { name: "Documents" }));
    expect(row("README.md")).toBeTruthy();
  });

  it("is off by default — every gesture works unlocked", () => {
    render(<FileTree items={fs} defaultCurrentId="user" ariaLabel="Files" />);
    expect(up()).toBeEnabled();
  });
});

describe("FileTree — trailing tags", () => {
  it("carries trailing pills through the icon decoration onto the row", () => {
    const items: TreeItem[] = [
      {
        id: "qa",
        label: "qa",
        children: [
          {
            id: "r",
            label: "review.md",
            trailing: [
              { label: "modified" },
              { label: "+1", tone: "green" },
              { label: "−1", tone: "red" },
            ],
          },
        ],
      },
    ];
    render(
      <FileTree items={items} defaultCurrentId="qa" ariaLabel="Files" />,
    );
    const rowEl = screen.getByRole("treeitem", { name: "review.md" });
    expect(rowEl.lastElementChild!.className).toContain("ml-auto");
    expect(screen.getByText("modified")).toBeTruthy();
    expect(screen.getByText("+1").className).toContain("bg-green-100");
  });
});

describe("FileTree — tag placement", () => {
  const items: TreeItem[] = [
    {
      id: "qa",
      label: "qa",
      children: [
        {
          id: "r",
          label: "review.md",
          trailing: [
            { label: "pending", tone: "amber" },
            { label: "agent:brainstormer" },
          ],
        },
      ],
    },
  ];

  it("hands the placement to the rows through the icon decoration", () => {
    render(
      <FileTree
        items={items}
        defaultCurrentId="qa"
        tagPlacement="below"
        ariaLabel="Files"
      />,
    );
    const row = screen.getByRole("treeitem", { name: "review.md" });
    const strip = row.querySelector<HTMLElement>("[data-slot='tree-tag-strip']");
    expect(strip).toBeTruthy();
    expect(strip!.className).toContain("overflow-x-auto");
    expect(row.className).toContain("items-start");
    // The tones survive the trip through FileTree's own icon pass.
    expect(screen.getByText("pending").className).toContain("bg-amber-100");
    // And the row is still named by its label alone.
    expect(row).toHaveAttribute("aria-label", "review.md");
  });

  it("keeps the browser on one line per row by default", () => {
    render(<FileTree items={items} defaultCurrentId="qa" ariaLabel="Files" />);
    expect(
      screen
        .getByRole("treeitem", { name: "review.md" })
        .querySelector("[data-slot='tree-tag-strip']"),
    ).toBeNull();
  });
});

describe("FileTree — frame", () => {
  it("fills its parent, pins the header and scrolls the folder", () => {
    const { container } = render(<FileTree items={fs} ariaLabel="Files" />);
    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("h-full");
    const toolbar = screen.getByRole("toolbar");
    expect(toolbar.className).toContain("shrink-0");
    const body = toolbar.nextElementSibling as HTMLElement;
    expect(body.className).toContain("overflow-y-auto");
    expect(body.className).toContain("flex-1");
    expect(body.className).toContain("min-h-0");
  });
});

describe("FileTree — row variant", () => {
  it("forwards the variant to the rows it hands the Tree", () => {
    render(
      <FileTree
        items={fs}
        rootLabel="/"
        topId="root"
        ariaLabel="Files"
        selectionMode="single"
        defaultSelectedIds={["etc"]}
        variant="solid"
      />,
    );
    // The decoration pass rebuilds row objects but never touches class names:
    // the solid fill reaches the row intact.
    const chosen = row("etc")!;
    expect(chosen.className).toContain("bg-blue-700");
    expect(chosen.className).toContain("text-white");
    expect(chosen.className).toContain("dark:bg-blue-400");
    expect(chosen.className).toContain("dark:text-blue-950");
    // An unchosen sibling gets the solid hover preview, not the grey default.
    expect(row("home")!.className).toContain("hover:bg-blue-500/25");
    expect(row("home")!.className).toContain("dark:hover:bg-blue-400/25");
  });
});
