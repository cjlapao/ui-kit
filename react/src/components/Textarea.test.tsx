import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import Textarea from "./Textarea";
import { CONTROL_SIZES, INPUT_VARIANTS, TRUE_COLORS } from "../theme/Theme";

const field = () => screen.getByRole("textbox");

describe("Textarea — tone and size", () => {
  it("builds a focus ring for every TrueColor", () => {
    // The hand-written map covered 7 of 21; the rest fell back to neutral.
    for (const tone of TRUE_COLORS) {
      const { unmount } = render(<Textarea tone={tone} />);
      expect(field().className).toContain(`focus:ring-${tone}-400/60`);
      expect(field().className).toContain(`focus:border-${tone}-400`);
      unmount();
    }
  });

  it("draws the focus ring inset so a clipping ancestor cannot shear it", () => {
    render(<Textarea />);
    expect(field().className).toContain("focus:ring-inset");
  });

  it("supports the whole shared control scale", () => {
    // Five steps now, not the three it defined locally.
    for (const size of CONTROL_SIZES) {
      const { unmount } = render(<Textarea size={size} />);
      expect(field().className).toMatch(/min-h-\d+/);
      unmount();
    }
  });
});

describe("Textarea — surfaces", () => {
  it("matches Input's variants", () => {
    const { unmount } = render(<Textarea variant="flat" />);
    expect(field().className).toContain("border-neutral-300");
    expect(field().className).not.toContain("shadow-sm");
    unmount();

    render(<Textarea variant="underline" />);
    expect(field().className).toContain("border-b");
    expect(field().className).toContain("rounded-none");
  });

  it("renders every shared input variant", () => {
    for (const variant of INPUT_VARIANTS) {
      const { unmount } = render(<Textarea variant={variant} />);
      expect(field().className).toMatch(/rounded|border/);
      unmount();
    }
  });

  it("is translucent on glass and carries a glow on gradient", () => {
    const { unmount } = render(<Textarea variant="glass" />);
    expect(field().className).toContain("backdrop-blur-md");
    expect(field().className).toContain("bg-white/45");
    unmount();

    const { container } = render(<Textarea variant="gradient" tone="violet" />);
    const glow = container.querySelector("[aria-hidden]") as HTMLElement;
    expect(glow).not.toBeNull();
    expect(glow.style.boxShadow).toContain("var(--color-violet-600)");
  });

  it("uses a border-only focus on underline, which has no box to ring", () => {
    render(<Textarea variant="underline" tone="emerald" />);
    expect(field().className).toContain("focus:border-emerald-400");
    expect(field().className).not.toContain("focus:ring-2");
  });

  it("inherits the glass tint through the shared tokens", () => {
    // No change in this component's own classes — proof the fix lives in the
    // token and not in whichever file was open at the time.
    render(<Textarea variant="glass" tone="amber" />);
    const cls = field().className;
    expect(cls).toContain("bg-amber-100/45");
    expect(cls).toContain("dark:bg-amber-500/10");
    expect(cls).not.toContain("bg-white/45");
  });

  it("follows fillTone when it arrives after mount", () => {
    // The classes memo once omitted the `variantTokens` inputs: a caller who
    // set `fillTone` after the first render (the playground's HueControl, an
    // app hydrating its theme) kept the previous wash and hover rim forever —
    // a ghost + `fillTone="neutral"` + `tone="blue"` field hopped to neutral
    // only once the tone was touched, because `focusClass` was the only dep
    // those props could reach.
    const { rerender } = render(<Textarea variant="ghost" tone="blue" />);
    expect(field().className).toContain("bg-blue-100");

    rerender(<Textarea variant="ghost" tone="blue" fillTone="neutral" />);
    const cls = field().className;
    expect(cls).toContain("bg-neutral-200");
    expect(cls).toContain("hover:bg-neutral-300");
    expect(cls).toContain("hover:border-blue-300");
    expect(cls).not.toContain("bg-blue-100");

    // And the reverse trip, so the rim is proven to move with `tone` while
    // the wash stays with `fillTone`.
    rerender(<Textarea variant="ghost" tone="emerald" fillTone="neutral" />);
    const moved = field().className;
    expect(moved).toContain("bg-neutral-200");
    expect(moved).toContain("hover:border-emerald-300");
    expect(moved).not.toContain("hover:border-blue-300");
  });
});

describe("Textarea — label, help text and counter", () => {
  it("renders help text and links it to the control", () => {
    // The prop existed but was never rendered — it was silently dropped.
    render(<Textarea helpText="Markdown is supported." />);

    const help = screen.getByText("Markdown is supported.");
    expect(help).toBeInTheDocument();
    expect(field().getAttribute("aria-describedby")).toBe(help.id);
  });

  it("colours help text by validation state", () => {
    const { unmount } = render(
      <Textarea helpText="Required" validationStatus="error" />,
    );
    expect(screen.getByText("Required").className).toContain("text-rose-600");
    expect(field()).toHaveAttribute("aria-invalid", "true");
    unmount();

    render(<Textarea helpText="Good" validationStatus="success" />);
    expect(screen.getByText("Good").className).toContain("text-emerald-600");
    expect(field()).not.toHaveAttribute("aria-invalid");
  });

  it("associates the label with the control", () => {
    render(<Textarea label="Description" />);
    expect(screen.getByLabelText("Description")).toBe(field());
  });

  it("shows a counter only with maxLength, and flags the limit", () => {
    const { unmount } = render(<Textarea showCount defaultValue="abc" />);
    expect(screen.queryByText(/\/\d+/)).toBeNull();
    unmount();

    const { unmount: u2 } = render(
      <Textarea showCount maxLength={10} defaultValue="abc" />,
    );
    expect(screen.getByText("3/10")).toBeInTheDocument();
    u2();

    render(<Textarea showCount maxLength={3} defaultValue="abc" />);
    expect(screen.getByText("3/3").className).toContain("text-rose-600");
  });

  it("renders no footer when there is nothing to put in it", () => {
    const { container } = render(<Textarea />);
    expect(container.querySelectorAll("span")).toHaveLength(0);
  });

  it("shares the status surface with Input byte-for-byte", () => {
    // The status tint used to be a local copy; Textarea silently missed the
    // inset focus ring its siblings got. Now it imports FIELD_STATUS_CLASSES.
    render(<Textarea validationStatus="error" />);
    const cls = field().className;
    expect(cls).toContain("focus-within:ring-2");
    expect(cls).toContain("focus-within:ring-inset");
    expect(cls).toContain("focus-within:ring-rose-500/60");
  });
});

describe("Textarea — autoGrow", () => {
  // jsdom runs no layout: `scrollHeight` is 0 and the computed style is
  // silent, so the hook's fallback line box is 16 × 1.5 = 24px and the
  // clamp — not the guess — is what lands on the element. Tests that want
  // content stub `scrollHeight` on the element, the `ScrollArea.test.tsx`
  // idiom, and trigger a measure by typing.
  const ta = (view: ReturnType<typeof render>): HTMLTextAreaElement => {
    const node = view.container.querySelector<HTMLTextAreaElement>("textarea");
    if (!node) throw new Error("no textarea rendered");
    return node;
  };

  const stubScroll = (el: HTMLTextAreaElement, value: number) =>
    Object.defineProperty(el, "scrollHeight", {
      configurable: true,
      value,
    });

  const type = (el: HTMLTextAreaElement, value: string) =>
    fireEvent.input(el, { target: { value } });

  it("leaves a field that does not ask for it exactly as it was", () => {
    // The byte-identical twin: absent, `false` and the plain field must not
    // differ by one class, one attribute — not even a stray `rows` or a
    // written `height`.
    const plain = render(<Textarea rows={4} />);
    const plainClass = ta(plain).className;
    const plainRows = ta(plain).getAttribute("rows");
    plain.unmount();

    const off = render(<Textarea autoGrow={false} rows={4} />);
    expect(ta(off).className).toBe(plainClass);
    expect(ta(off).getAttribute("rows")).toBe(plainRows);
    expect(ta(off).style.height).toBe("");
    expect(ta(off).style.overflowY).toBe("");
    off.unmount();

    const bare = render(<Textarea />);
    expect(ta(bare).hasAttribute("rows")).toBe(false);
    expect(ta(bare).style.height).toBe("");
  });

  it("drops the size token's floor at every rung, and keeps it otherwise", () => {
    for (const size of CONTROL_SIZES) {
      const pinned = render(<Textarea size={size} />);
      expect(ta(pinned).className).toMatch(/min-h-\d+/);
      pinned.unmount();

      const grown = render(<Textarea size={size} autoGrow />);
      expect(ta(grown).className).not.toMatch(/min-h-\d+/);
      // …but it still wears the size — padding and type scale are not the floor.
      expect(ta(grown).className).toContain("text-");
      grown.unmount();
    }
  });

  it("forces resize-none, because a grip and a measured height disagree", () => {
    const view = render(<Textarea autoGrow resize="both" />);
    const resizeTokens = ta(view)
      .className.split(/\s+/)
      .filter((token) => token.startsWith("resize"));
    expect(resizeTokens).toEqual(["resize-none"]);
  });

  it("makes rows the floor the element agrees with", () => {
    // `rows={1}` alone starts input-sized — the consumer's exact ask.
    const viaRows = render(<Textarea autoGrow rows={1} />);
    expect(ta(viaRows).getAttribute("rows")).toBe("1");
    expect(ta(viaRows).style.height).toBe("24px"); // 1 × 24px fallback line
    viaRows.unmount();

    // `minRows` wins over `rows` when both are given.
    const viaMin = render(<Textarea autoGrow minRows={3} rows={1} />);
    expect(ta(viaMin).getAttribute("rows")).toBe("3");
    expect(ta(viaMin).style.height).toBe("72px");
    viaMin.unmount();

    // Neither, a zero and a NaN all land on the one-line honest floor.
    for (const props of [
      {},
      { minRows: 0 },
      { minRows: Number("abc") },
      { minRows: -4 },
    ]) {
      const view = render(<Textarea autoGrow {...props} />);
      expect(ta(view).getAttribute("rows")).toBe("1");
      expect(ta(view).style.height).toBe("24px");
      view.unmount();
    }
  });

  it("grows to the content, clamped between the floors it was given", () => {
    const view = render(<Textarea autoGrow maxRows={0} />);
    const el = ta(view);
    stubScroll(el, 300);
    type(el, "x".repeat(300)); // an uncontrolled keystroke: no re-render
    expect(el.style.height).toBe("300px");
    expect(el.style.overflowY).toBe("hidden");
    view.unmount();

    // The default ceiling is eight rows — 192px on the fallback line box —
    // and past it the field scrolls instead of eating the page.
    const capped = render(<Textarea autoGrow />);
    const cappedEl = ta(capped);
    stubScroll(cappedEl, 300);
    type(cappedEl, "x".repeat(300));
    expect(cappedEl.style.height).toBe("192px");
    expect(cappedEl.style.overflowY).toBe("auto");

    // Shrinking re-measures too: `auto` first, so the box lets go.
    stubScroll(cappedEl, 0);
    type(cappedEl, "");
    expect(cappedEl.style.height).toBe("24px");
    expect(cappedEl.style.overflowY).toBe("hidden");
  });

  it("re-measures when the value changes from outside", () => {
    // Controlled: a prefill, an undo, a page holding the text — no keystroke,
    // so no input event, only the layout effect on the value deps.
    const view = render(<Textarea autoGrow value="" readOnly maxRows={3} />);
    const el = ta(view);
    stubScroll(el, 300);
    view.rerender(
      <Textarea autoGrow value={"a".repeat(300)} readOnly maxRows={3} />,
    );
    expect(el.style.height).toBe("72px"); // 3 rows, not the 300px of content
    expect(el.style.overflowY).toBe("auto");
  });

  it("keeps the caller's ref honest while measuring through its own", () => {
    const node = { current: null as HTMLTextAreaElement | null };
    const view = render(<Textarea autoGrow ref={node} />);
    expect(node.current).toBe(ta(view));
    expect(node.current?.style.height).toBe("24px");
  });
});

describe("Textarea — onSend", () => {
  const ta = (view: ReturnType<typeof render>): HTMLTextAreaElement => {
    const node = view.container.querySelector<HTMLTextAreaElement>("textarea");
    if (!node) throw new Error("no textarea rendered");
    return node;
  };

  // `fireEvent.keyDown` answers `false` when the event was prevented —
  // which is exactly the question this contract asks per branch: send
  // prevents the newline, every bail leaves it native.

  it("plain Enter sends the raw text and swallows the newline", () => {
    const onSend = vi.fn();
    const view = render(<Textarea defaultValue="  hello  " onSend={onSend} />);
    expect(fireEvent.keyDown(ta(view), { key: "Enter" })).toBe(false);
    // Raw and untrimmed — the page decides what to trim, as Chat does.
    expect(onSend).toHaveBeenCalledWith("  hello  ");
  });

  it("modified Enter is a native newline, not a send", () => {
    for (const modifier of [
      { shiftKey: true },
      { ctrlKey: true },
      { altKey: true },
      { metaKey: true },
    ]) {
      const onSend = vi.fn();
      const view = render(<Textarea defaultValue="text" onSend={onSend} />);
      // `true` — not prevented, so the browser keeps the newline.
      expect(fireEvent.keyDown(ta(view), { key: "Enter", ...modifier })).toBe(true);
      expect(onSend).not.toHaveBeenCalled();
      view.unmount();
    }
  });

  it("a blank Enter does nothing at all — not even a newline", () => {
    // The Chat send button is disabled on `!draft.trim()`; the keyboard
    // path agrees, and swallows the newline a bare textarea would insert
    // into an empty box — an autoGrow field grows a row for nothing with it.
    for (const blank of ["", "   ", "\n\t "]) {
      const onSend = vi.fn();
      const view = render(<Textarea defaultValue={blank} onSend={onSend} />);
      expect(fireEvent.keyDown(ta(view), { key: "Enter" })).toBe(false);
      expect(onSend).not.toHaveBeenCalled();
      view.unmount();
    }
  });

  it("Enter mid-IME-composition belongs to the IME", () => {
    // The InputMask guard: a CJK user pressing Enter to commit a candidate
    // must not ship half-formed text downstream.
    const onSend = vi.fn();
    const view = render(<Textarea defaultValue="にほんご" onSend={onSend} />);
    expect(
      fireEvent.keyDown(ta(view), { key: "Enter", isComposing: true }),
    ).toBe(true);
    expect(onSend).not.toHaveBeenCalled();
  });

  it("a readOnly field is inert", () => {
    const onSend = vi.fn();
    const view = render(<Textarea defaultValue="text" readOnly onSend={onSend} />);
    expect(fireEvent.keyDown(ta(view), { key: "Enter" })).toBe(true);
    expect(onSend).not.toHaveBeenCalled();
  });

  it("the page's own onKeyDown speaks first — and can veto", () => {
    const heard: string[] = [];
    const view = render(
      <Textarea
        defaultValue="text"
        onKeyDown={() => heard.push("caller")}
        onSend={() => heard.push("send")}
      />,
    );
    fireEvent.keyDown(ta(view), { key: "Enter" });
    expect(heard).toEqual(["caller", "send"]);
    view.unmount();

    // A prevented event is the page saying "this Enter is mine".
    const vetoed = vi.fn();
    const second = render(
      <Textarea
        defaultValue="text"
        onKeyDown={(event) => event.preventDefault()}
        onSend={vetoed}
      />,
    );
    fireEvent.keyDown(ta(second), { key: "Enter" });
    expect(vetoed).not.toHaveBeenCalled();
  });

  it("still runs the page's onKeyDown when there is no send", () => {
    const onKeyDown = vi.fn();
    const view = render(<Textarea defaultValue="text" onKeyDown={onKeyDown} />);
    fireEvent.keyDown(ta(view), { key: "Enter" });
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    // And keys that are not Enter keep reaching it too — the wrapper
    // intercepts nothing else.
    fireEvent.keyDown(ta(view), { key: "a" });
    expect(onKeyDown).toHaveBeenCalledTimes(2);
  });

  it("twin — no callbacks, today's exact render", () => {
    // `useId` seeds differently per root, so the id is scrubbed; everything
    // else — attributes, classes, element order — must match byte for byte.
    const scrub = (html: string) => html.replace(/ ?id="[^"]*"/g, "");
    const baseline = render(<Textarea rows={3} defaultValue="text" />);
    const html = scrub(baseline.container.outerHTML);
    baseline.unmount();
    const explicit = render(
      <Textarea rows={3} defaultValue="text" onSend={undefined} onKeyDown={undefined} />,
    );
    expect(scrub(explicit.container.outerHTML)).toBe(html);
  });
});

describe("Textarea — overflow bar", () => {
  /** Make the element report overflowing content jsdom cannot lay out. */
  const overflow = (el: HTMLElement, scrollHeight: number): void => {
    Object.defineProperty(el, "scrollHeight", {
      configurable: true,
      value: scrollHeight,
    });
  };

  const bar = () =>
    document.querySelector<HTMLElement>('[data-slot="textarea-scrollbar"]');
  const handle = () =>
    document.querySelector<HTMLElement>('[data-slot="textarea-handle"]');

  it("wears the kit's own bar once the content overflows", () => {
    render(<Textarea defaultValue="a story" />);
    const el = field();
    overflow(el, 400);
    fireEvent.input(el);
    expect(bar()).not.toBeNull();
    expect(bar()).toHaveAttribute("data-state", "visible");
    expect(bar()).toHaveAttribute("role", "scrollbar");
    expect(bar()).toHaveAttribute("aria-orientation", "vertical");
    expect(bar()).toHaveAttribute("aria-controls", el.id);
    expect(bar()).toHaveAttribute("aria-hidden", "true");
    expect(bar()).toHaveAttribute("aria-valuenow");
    // The exact ScrollArea format: the lane, the grip, the pill.
    expect(bar()!.className).toContain("w-2.5");
    expect(bar()!.className).toContain("p-[3px]");
    expect(handle()).not.toBeNull();
    expect(handle()!.className).toContain("rounded-full");
    expect(handle()!.className).toContain("cursor-grab");
    // The native bar steps aside only now, while the kit's stands in.
    expect(el.className).toContain("[scrollbar-width:none]");
    expect(el.className).toContain("[&::-webkit-scrollbar]:hidden");
  });

  it("draws nothing when the text fits — the original field, attribute for attribute", () => {
    const { container } = render(<Textarea defaultValue="short" />);
    // jsdom lays nothing out: scrollHeight is 0, so nothing overflows and
    // nothing is mounted, added or re-classed.
    expect(bar()).toBeNull();
    expect(handle()).toBeNull();
    expect(field().className).not.toContain("scrollbar-width");
    // The wrapper — the field's own parent — gained neither classes nor the
    // positioning context; only its parent (the root) ever had any.
    const wrapper = field().parentElement as HTMLElement;
    expect(wrapper.hasAttribute("class")).toBe(false);
    expect(container.outerHTML).not.toContain("scrollbar");
  });

  it("writes the textarea's own scrollTop when the thumb is dragged", () => {
    render(<Textarea defaultValue="an epic" />);
    const el = field();
    overflow(el, 400);
    fireEvent.input(el);
    const thumb = handle()!;
    const track = thumb.parentElement as HTMLElement;
    Object.defineProperty(track, "clientHeight", {
      configurable: true,
      value: 200,
    });
    const written: number[] = [];
    Object.defineProperty(el, "scrollTop", {
      configurable: true,
      get: () => 0,
      set: (value: number) => written.push(value),
    });
    thumb.setPointerCapture = vi.fn();
    fireEvent(el, new Event("scroll")); // the thumb learns the live geometry
    fireEvent(
      thumb,
      new MouseEvent("pointerdown", { bubbles: true, clientY: 0 }),
    );
    fireEvent(
      thumb,
      new MouseEvent("pointermove", { bubbles: true, clientY: 44 }),
    );
    // travel = 200 − 24 = 176, scrollable = 400: 44px of pointer is 100 of scroll.
    expect(written).toHaveLength(1);
    expect(written[0]).toBeCloseTo(100);
  });

  it("hides the bar again when the overflowing text comes back", () => {
    render(<Textarea defaultValue="a story" />);
    const el = field();
    overflow(el, 400);
    fireEvent.input(el);
    expect(bar()).not.toBeNull();
    overflow(el, 0);
    fireEvent.input(el);
    expect(bar()).toBeNull();
    expect(el.className).not.toContain("scrollbar-width");
  });
});
