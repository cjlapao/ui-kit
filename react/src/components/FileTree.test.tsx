import { beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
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
