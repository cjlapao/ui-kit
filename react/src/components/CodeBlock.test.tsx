import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ReactMarkdown from "react-markdown";
import CodeBlock from "./CodeBlock";
import { createCodeBlockMarkdownComponents } from "../CodeBlockMarkdown";

const source = 'const text = "<script>alert(1)</script>";  \n\n';

describe("CodeBlock", () => {
  it("highlights source without interpreting markup or trimming whitespace", () => {
    const { container } = render(<CodeBlock value={source} language="typescript" showLineNumbers />);
    expect(container.querySelector("pre code")?.textContent).toBe(source);
    expect(container.querySelector(".token.keyword")).not.toBeNull();
    expect(container.querySelector("script")).toBeNull();
    expect(container.querySelector(".ui-code-block-line-number")).toHaveAttribute("aria-hidden", "true");
    expect(container.querySelectorAll(".ui-code-block-line-number")).toHaveLength(3);
  });

  it("hides the title and divider while retaining the copy button", () => {
    const { container, rerender } = render(<CodeBlock value="text" filename="hidden.ts" showTitle={false} />);
    expect(screen.queryByText("hidden.ts")).toBeNull();
    expect(screen.getByRole("button", { name: "Copy code" })).toBeTruthy();
    const header = container.querySelector('[data-slot="code-block-header"]');
    expect(header).not.toHaveClass("border-b");
    // Hiding the visual title must not remove the code region's accessible name.
    expect(screen.getByRole("region", { name: "hidden.ts" })).toBeTruthy();
    rerender(<CodeBlock value="text" showTitle={false} showCopy={false} />);
    expect(container.querySelector('[data-slot="code-block-header"]')).toBeNull();
  });

  it("uses hover-only ScrollArea for display and editing", () => {
    const { container, rerender } = render(<CodeBlock value="long source" maxHeight={100} />);
    expect(container.querySelector('[data-slot="scrollarea"]')).toHaveAttribute("data-variant", "hover");
    expect(container.querySelector('[data-slot="scrollarea"]')).toHaveStyle({ maxHeight: "100px" });
    rerender(<CodeBlock value="long source" readOnly={false} />);
    expect(container.querySelector('[data-slot="scrollarea"]')).toHaveAttribute("data-variant", "hover");
    expect(screen.getByRole("textbox")).toBeTruthy();
    expect(container.querySelector(".ui-code-block-editor-mirror")).toHaveAttribute("aria-hidden", "true");
  });

  it("falls back to verbatim text for an unknown language", () => {
    const { container } = render(<CodeBlock value={source} language="unknown-lang" />);
    expect(container.querySelector("code")?.textContent).toBe(source);
  });

  it("edits controlled source using native textarea changes", () => {
    function Editor() {
      const [value, setValue] = useState("old");
      return <CodeBlock value={value} onChange={setValue} readOnly={false} editorLabel="Configuration" />;
    }
    render(<Editor />);
    const editor = screen.getByRole("textbox", { name: "Configuration" });
    fireEvent.change(editor, { target: { value: "new\n  " } });
    expect(editor).toHaveValue("new\n  ");
    expect(editor).toHaveAttribute("spellcheck", "false");
  });

  it("copies the exact source and reports success", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
    render(<CodeBlock value={source} showLineNumbers />);
    fireEvent.click(screen.getByRole("button", { name: "Copy code" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Copied"));
    expect(writeText).toHaveBeenCalledWith(source);
  });

  it("reports clipboard failure without claiming success", async () => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: vi.fn().mockRejectedValue(new Error("denied")) } });
    render(<CodeBlock value="text" />);
    fireEvent.click(screen.getByRole("button", { name: "Copy code" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("Could not copy code"));
    expect(screen.queryByRole("button", { name: "Copied" })).toBeNull();
  });

  it("ignores stale clipboard results after source changes", async () => {
    let resolve: () => void = () => {};
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => new Promise<void>((done) => { resolve = done; }) } });
    const { rerender } = render(<CodeBlock value="old" />);
    fireEvent.click(screen.getByRole("button", { name: "Copy code" }));
    rerender(<CodeBlock value="new" />);
    resolve();
    await waitFor(() => expect(screen.getByRole("status")).toBeEmptyDOMElement());
  });

  it("adapts language and unlabeled fences while leaving inline code alone", () => {
    const { container } = render(<ReactMarkdown components={createCodeBlockMarkdownComponents({ showCopy: false })}>{'Inline `code`.\n\n```js\nconst n = 1;\n```\n\n```\nplain\n```'}</ReactMarkdown>);
    expect(container.querySelectorAll(".ui-code-block")).toHaveLength(2);
    expect(container.querySelector("p code")?.textContent).toBe("code");
    expect(container.querySelector("code.language-js")?.textContent).toBe("const n = 1;\n");
    expect(container.querySelectorAll("pre code")[1].textContent).toBe("plain\n");
    expect(screen.queryByRole("button")).toBeNull();
  });
});

describe("CodeBlock — mobile format", () => {
  const copyButton = (props: Record<string, unknown> = {}) =>
    render(<CodeBlock value="const a = 1;" language="tsx" {...props} />).container.querySelector(
      '[data-slot="code-block-header"] button',
    ) as HTMLButtonElement;

  it("puts the copy control on the thumb floor at mobile", () => {
    const mobile = copyButton({ format: "mobile" }).className;
    expect(mobile).toContain("min-h-11");
    expect(mobile).toContain("min-w-11");
    // The rung grows the target, not the glyph: `size` stays `xs`.
    expect(mobile).not.toContain("min-h-12");
  });

  it("lifts it to 40px on tablet", () => {
    const tablet = copyButton({ format: "tablet" }).className;
    expect(tablet).toContain("min-h-10");
    expect(tablet).not.toContain("min-h-11");
  });

  it("grows the target without growing the header row", () => {
    // There is no `height` on the row to assert against: it is a flex row whose
    // height is its tallest child plus its vertical padding, and jsdom lays
    // nothing out. So the padding pair *is* the height claim — a 44px button
    // with `py-0` is a 44px bar, whereas the 44px button over `py-2` was the
    // 60px header that gave the rung away on a phone.
    const header = (props: Record<string, unknown> = {}) =>
      render(<CodeBlock value="const a = 1;" language="tsx" {...props} />).container.querySelector(
        '[data-slot="code-block-header"]',
      ) as HTMLElement;
    expect(header().className).toContain("py-2");
    for (const rung of ["tablet", "mobile"] as const) {
      const row = header({ format: rung }).className;
      expect(row).toContain("py-0");
      expect(row).not.toContain("py-2");
    }
  });

  it("is byte-identical to the default treatment when asked for desktop", () => {
    const props = { value: "let x = 2;", language: "tsx", showLineNumbers: true };
    // The tooltip wrapper mints a fresh `useId` per mount, so the comparison
    // normalises those — everything else has to match character for character.
    const markup = (container: HTMLElement) =>
      container.innerHTML.replace(/_r_[a-z0-9]+/g, "_r_");
    const plain = render(<CodeBlock {...props} />);
    const explicit = render(<CodeBlock {...props} format="desktop" />);
    expect(markup(explicit.container)).toBe(markup(plain.container));
    const mobile = render(<CodeBlock {...props} format="mobile" />);
    expect(markup(mobile.container)).not.toBe(markup(plain.container));
  });

  it("drops nothing — the header, the numbers and the copy name all survive mobile", () => {
    const { container } = render(
      <CodeBlock
        value={"a\nb\nc"}
        language="tsx"
        filename="hidden.ts"
        showLineNumbers
        format="mobile"
      />,
    );
    expect(container.querySelector('[data-slot="code-block-header"]')).not.toBeNull();
    expect(container.textContent).toContain("hidden.ts");
    expect(container.querySelectorAll(".ui-code-block-line-number")).toHaveLength(3);
    expect(container.querySelector("button")?.getAttribute("aria-label")).toBe("Copy code");
  });
});
