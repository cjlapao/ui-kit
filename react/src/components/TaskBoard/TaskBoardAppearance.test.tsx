import { describe, it, expect } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { getSurfaceCornerClass, getSurfaceHoverTokens, SURFACE_CORNERS, SURFACE_NEUTRAL_HOVER } from "../../theme/Theme";
import { getTaskBoardBoardToneTokens, getTaskBoardCardToneTokens } from "../../../../common/taskboard";
import { resolveTaskBoardCardHoverHue, resolveTaskBoardCardTone } from "./context";
import { TaskBoard, sampleTaskBoard, type TaskBoardCard } from "./index";

const roadmap = sampleTaskBoard.roadmap();
const column = (id: string) => document.querySelector(`[data-column-id="${id}"]`) as HTMLElement;
const cardEl = (id: string) => document.querySelector(`[data-card-id="${id}"]`) as HTMLElement;
// The card's surface lives on the shell: the [data-card-id] element is the
// role="button" body, and the actions row hangs beside it, inside the shell.
const cardShell = (id: string) => cardEl(id).closest("[data-card-shell]") as HTMLElement;
const hasAll = (el: Element, classes: string) => classes.split(" ").every((c) => el.classList.contains(c));

describe("TaskBoard corners", () => {
  it("columns default to the md container corner", () => {
    render(<TaskBoard cards={roadmap.cards} columns={roadmap.columns} />);
    expect(column("ideas").classList.contains(getSurfaceCornerClass("rounded-md"))).toBe(true);
  });

  it.each(SURFACE_CORNERS.filter((c) => c !== "auto"))("columnCorner=%s rounds every column, collapsed ones too", (corner) => {
    const columns = roadmap.columns.map((c) => (c.id === "blocked" ? { ...c, collapsed: true } : c));
    render(<TaskBoard cards={roadmap.cards} columns={columns} columnCorner={corner} />);
    for (const c of columns) expect(column(c.id).classList.contains(getSurfaceCornerClass(corner))).toBe(true);
  });

  it("the loading skeleton wells follow columnCorner", () => {
    render(<TaskBoard cards={roadmap.cards} columns={roadmap.columns} loading columnCorner="none" />);
    const well = document.querySelector("[data-taskboard-skeleton] > div")!;
    expect(well.classList.contains("rounded-none")).toBe(true);
  });

  it("the board's Panel defaults to the md corner", () => {
    const { container } = render(<TaskBoard cards={roadmap.cards} columns={roadmap.columns} />);
    expect(container.querySelector("section")!.classList.contains(getSurfaceCornerClass("rounded-md"))).toBe(true);
  });
});

describe("TaskBoard card tone", () => {
  const toned: TaskBoardCard[] = roadmap.cards.map((c) =>
    c.id === "r1" ? { ...c, tone: "rose" } : c.id === "r2" ? { ...c, tone: "emerald" } : c,
  );

  it("a card's tone tints its surface, each card its own colour", () => {
    render(<TaskBoard cards={toned} columns={roadmap.columns} />);
    expect(cardEl("r1").getAttribute("data-tone")).toBe("rose");
    expect(hasAll(cardShell("r1"), getTaskBoardCardToneTokens("rose").solid)).toBe(true);
    expect(hasAll(cardShell("r2"), getTaskBoardCardToneTokens("emerald").solid)).toBe(true);
  });

  it("an untoned card keeps the neutral surface", () => {
    render(<TaskBoard cards={toned} columns={roadmap.columns} />);
    expect(cardEl("r3").hasAttribute("data-tone")).toBe(false);
    expect(cardShell("r3").classList.contains("bg-white")).toBe(true);
  });

  it("on a translucent board a toned card uses the glass tint", () => {
    render(<TaskBoard cards={toned} columns={roadmap.columns} variant="glass" />);
    expect(hasAll(cardShell("r1"), getTaskBoardCardToneTokens("rose").glass)).toBe(true);
    expect(cardShell("r1").classList.contains("bg-white")).toBe(false);
  });

  it("the drag clone keeps the card's tone", () => {
    render(<TaskBoard cards={toned} columns={roadmap.columns} onCardsChange={() => {}} />);
    fireEvent.pointerDown(cardEl("r1"), { clientX: 10, clientY: 10, button: 0 });
    fireEvent(window, new PointerEvent("pointermove", { clientX: 60, clientY: 60 }));
    const clone = document.querySelector("[data-taskboard-clone]")!;
    expect(hasAll(clone, getTaskBoardCardToneTokens("rose").solid)).toBe(true);
    fireEvent(window, new PointerEvent("pointerup", { clientX: 60, clientY: 60 }));
  });
});

describe("TaskBoard board tone", () => {
  const field = sampleTaskBoard.fieldOps();
  const blue = getTaskBoardBoardToneTokens("blue");
  const violet = getTaskBoardBoardToneTokens("violet");
  const laneHeader = (id: string) => document.querySelector(`[data-lane-column-header="${id}"]`) as HTMLElement;
  const laneLabelCell = () => {
    const stickies = Array.from(document.querySelectorAll("[data-lane-grid] .sticky.left-0"));
    return stickies.find((el) => !el.classList.contains("top-0")) as HTMLElement;
  };

  it("an untoned card follows the board's tone, one step lighter", () => {
    render(<TaskBoard cards={roadmap.cards} columns={roadmap.columns} tone="blue" />);
    expect(hasAll(cardShell("r3"), blue.cardSolid)).toBe(true);
    expect(cardShell("r3").classList.contains("bg-white")).toBe(false);
    // The rung brings its own ring; the shell keeps the card's composition.
    expect(cardShell("r3").classList.contains("ring-1")).toBe(true);
  });

  it("a card's own tone still beats the board's", () => {
    const mixed: TaskBoardCard[] = roadmap.cards.map((c) => (c.id === "r2" ? { ...c, tone: "emerald" } : c));
    render(<TaskBoard cards={mixed} columns={roadmap.columns} tone="blue" />);
    expect(hasAll(cardShell("r2"), getTaskBoardCardToneTokens("emerald").solid)).toBe(true);
    expect(hasAll(cardShell("r1"), blue.cardSolid)).toBe(true);
  });

  it("lanes darken their fixed column and headers instead", () => {
    render(<TaskBoard cards={field.cards} columns={field.columns} lanes={field.lanes} layout="lanes" tone="violet" />);
    expect(hasAll(laneHeader("intake"), violet.chromeSolid)).toBe(true);
    expect(hasAll(laneLabelCell(), violet.chromeSolid)).toBe(true);
    expect(laneLabelCell().classList.contains(violet.cardSolid.split(" ")[0])).toBe(false);
    expect(hasAll(cardShell("f1"), violet.cardSolid)).toBe(true);
    expect(cardShell("f1").classList.contains("bg-violet-200/70")).toBe(false);
  });

  it("a translucent board takes the glass rungs, blur included", () => {
    render(<TaskBoard cards={field.cards} columns={field.columns} lanes={field.lanes} layout="lanes" tone="violet" variant="glass" />);
    expect(hasAll(cardShell("f1"), violet.cardGlass)).toBe(true);
    expect(cardShell("f1").classList.contains("backdrop-blur-md")).toBe(true);
    expect(hasAll(laneLabelCell(), violet.chromeGlass)).toBe(true);
    expect(laneLabelCell().classList.contains("backdrop-blur-md")).toBe(true);
  });

  it("tone=none keeps every surface exactly the neutral it was", () => {
    render(<TaskBoard cards={roadmap.cards} columns={roadmap.columns} />);
    expect(cardShell("r3").classList.contains("bg-white")).toBe(true);
    render(<TaskBoard cards={field.cards} columns={field.columns} lanes={field.lanes} layout="lanes" />);
    expect(laneHeader("intake").classList.contains("bg-white")).toBe(true);
  });

  it("the drag clone of an untoned card lifts with the board", () => {
    render(<TaskBoard cards={roadmap.cards} columns={roadmap.columns} tone="blue" onCardsChange={() => {}} />);
    fireEvent.pointerDown(cardEl("r3"), { clientX: 10, clientY: 10, button: 0 });
    fireEvent(window, new PointerEvent("pointermove", { clientX: 60, clientY: 60 }));
    const clone = document.querySelector("[data-taskboard-clone]")!;
    expect(hasAll(clone, blue.cardSolid)).toBe(true);
    expect(clone.classList.contains("bg-white")).toBe(false);
    fireEvent(window, new PointerEvent("pointerup", { clientX: 60, clientY: 60 }));
  });
});

describe("TaskBoard cardTone — the default tone for untoned cards", () => {
  const field = sampleTaskBoard.fieldOps();
  const emerald = getTaskBoardCardToneTokens("emerald");
  const violet = getTaskBoardBoardToneTokens("violet");
  const violetOwn = getTaskBoardCardToneTokens("violet");
  const laneHeader = (id: string) => document.querySelector(`[data-lane-column-header="${id}"]`) as HTMLElement;

  it("paints untoned cards with exactly the rung of its own tone", () => {
    const view = render(<TaskBoard cards={roadmap.cards} columns={roadmap.columns} cardTone="emerald" />);
    expect(hasAll(cardShell("r3"), emerald.solid)).toBe(true);
    expect(cardShell("r3").classList.contains("ring-1")).toBe(true);
    const painted = cardShell("r3").className;
    view.unmount();
    // Class-for-class what a board of self-toned cards wears.
    const own: TaskBoardCard[] = roadmap.cards.map((c) => ({ ...c, tone: "emerald" }));
    render(<TaskBoard cards={own} columns={roadmap.columns} />);
    expect(cardShell("r3").className).toBe(painted);
  });

  it("none keeps untoned cards plain on a toned board — and the chrome stays tinted", () => {
    render(
      <TaskBoard cards={field.cards} columns={field.columns} lanes={field.lanes} layout="lanes" tone="violet" cardTone="none" />,
    );
    expect(cardShell("f1").classList.contains("bg-white")).toBe(true);
    expect(hasAll(cardShell("f1"), violet.cardSolid)).toBe(false);
    // Cards opted out; the lanes never did — chrome still follows the board.
    expect(hasAll(laneHeader("intake"), violet.chromeSolid)).toBe(true);
  });

  it("a card's own tone still beats cardTone", () => {
    const mixed: TaskBoardCard[] = roadmap.cards.map((c) => (c.id === "r2" ? { ...c, tone: "rose" } : c));
    render(<TaskBoard cards={mixed} columns={roadmap.columns} cardTone="emerald" />);
    expect(hasAll(cardShell("r2"), getTaskBoardCardToneTokens("rose").solid)).toBe(true);
    expect(hasAll(cardShell("r1"), emerald.solid)).toBe(true);
  });

  it("the drag clone wears the override too", () => {
    render(<TaskBoard cards={roadmap.cards} columns={roadmap.columns} cardTone="violet" onCardsChange={() => {}} />);
    fireEvent.pointerDown(cardEl("r3"), { clientX: 10, clientY: 10, button: 0 });
    fireEvent(window, new PointerEvent("pointermove", { clientX: 60, clientY: 60 }));
    const clone = document.querySelector("[data-taskboard-clone]")!;
    expect(hasAll(clone, violetOwn.solid)).toBe(true);
    expect(clone.classList.contains("shadow-2xl")).toBe(true);
    fireEvent(window, new PointerEvent("pointerup", { clientX: 60, clientY: 60 }));
  });
});

describe("TaskBoard dark surfaces", () => {
  it("the neutral card sits above its well, lit by warm neutrals", () => {
    render(<TaskBoard cards={roadmap.cards} columns={roadmap.columns} />);
    const shell = cardShell("r3");
    // Above the panel, not on it: 800, never the panel's own 900.
    expect(shell.classList.contains("dark:bg-neutral-800")).toBe(true);
    expect(shell.classList.contains("dark:bg-neutral-900")).toBe(false);
    expect(shell.classList.contains("dark:ring-neutral-100/10")).toBe(true);
    // Light mode did not move with it.
    expect(shell.classList.contains("bg-white")).toBe(true);
    expect(shell.classList.contains("ring-black/5")).toBe(true);
  });

  it("the drag clone lifts with the card", () => {
    render(<TaskBoard cards={roadmap.cards} columns={roadmap.columns} onCardsChange={() => {}} />);
    fireEvent.pointerDown(cardEl("r3"), { clientX: 10, clientY: 10, button: 0 });
    fireEvent(window, new PointerEvent("pointermove", { clientX: 60, clientY: 60 }));
    const clone = document.querySelector("[data-taskboard-clone]")!;
    expect(clone.classList.contains("dark:bg-neutral-800")).toBe(true);
    expect(clone.classList.contains("dark:ring-neutral-100/10")).toBe(true);
    fireEvent(window, new PointerEvent("pointerup", { clientX: 60, clientY: 60 }));
  });
});

describe("TaskBoard card hover — clickable cards answer the pointer", () => {
  const open = () => {};
  const toned: TaskBoardCard[] = roadmap.cards.map((c) =>
    c.id === "r1" ? { ...c, tone: "rose" } : c.id === "r2" ? { ...c, tone: "emerald" } : c,
  );
  const shellClasses = (id: string) => cardShell(id).className;
  // The additive neutral veil — the shell's own layer, matched by the one
  // class nothing else on the card wears.
  const hoverVeil = (shell: Element) =>
    Array.from(shell.querySelectorAll("span")).find((s) => s.classList.contains("rounded-[inherit]")) ?? null;

  it("leaves the shell byte-identical when unset, off, or with nothing to click", () => {
    const untouched = render(<TaskBoard cards={toned} columns={roadmap.columns} />);
    const baseline = [shellClasses("r1"), shellClasses("r3")];
    untouched.unmount();
    expect(baseline[0]).not.toMatch(/hover:/);
    const optedOut = render(
      <TaskBoard cards={toned} columns={roadmap.columns} cardHoverable={false} onCardOpen={open} />,
    );
    expect([shellClasses("r1"), shellClasses("r3")]).toEqual(baseline);
    optedOut.unmount();
    const noOpportunity = render(<TaskBoard cards={toned} columns={roadmap.columns} cardHoverable />);
    expect([shellClasses("r1"), shellClasses("r3")]).toEqual(baseline);
    noOpportunity.unmount();
  });

  it("a tinted card washes, presses and ignites its rim in its own hue", () => {
    const hover = getSurfaceHoverTokens("elevated", "rose", "ring");
    render(<TaskBoard cards={toned} columns={roadmap.columns} cardHoverable onCardOpen={open} />);
    const shell = cardShell("r1");
    expect(hasAll(shell, hover.wash)).toBe(true);
    expect(hasAll(shell, hover.pressed)).toBe(true);
    expect(hasAll(shell, hover.rim)).toBe(true);
    expect(shell.classList.contains("transition-[background-color,box-shadow]")).toBe(true);
    expect(shell.classList.contains("transition-shadow")).toBe(false);
    expect(hoverVeil(shell)).toBeNull();
    // The hover follows the resting paint: a neighbouring card hovers its own
    // colour, not the board's accent.
    const emerald = getSurfaceHoverTokens("elevated", "emerald", "ring");
    expect(hasAll(cardShell("r2"), emerald.wash)).toBe(true);
    expect(cardShell("r2").classList.contains(hover.wash.split(" ")[0])).toBe(false);
  });

  it("the right-click menu is an opportunity all by itself", () => {
    const hover = getSurfaceHoverTokens("elevated", "rose", "ring");
    render(<TaskBoard cards={toned} columns={roadmap.columns} cardHoverable onCardContextMenu={() => {}} />);
    expect(hasAll(cardShell("r1"), hover.wash)).toBe(true);
    expect(hasAll(cardShell("r1"), hover.rim)).toBe(true);
  });

  it("an untoned card hovers in the board's default tone", () => {
    const hover = getSurfaceHoverTokens("elevated", "emerald", "ring");
    render(
      <TaskBoard cards={roadmap.cards} columns={roadmap.columns} cardHoverable cardTone="emerald" onCardOpen={open} />,
    );
    expect(hasAll(cardShell("r3"), hover.wash)).toBe(true);
    expect(hasAll(cardShell("r3"), hover.rim)).toBe(true);
  });

  it("with no default tone, untoned cards take the board's own hue", () => {
    const hover = getSurfaceHoverTokens("elevated", "violet", "ring");
    render(<TaskBoard cards={roadmap.cards} columns={roadmap.columns} cardHoverable tone="violet" onCardOpen={open} />);
    expect(hasAll(cardShell("r3"), hover.wash)).toBe(true);
  });

  it("a card that opted out of the hue takes the neutral veil instead", () => {
    render(
      <TaskBoard cards={roadmap.cards} columns={roadmap.columns} cardHoverable tone="violet" cardTone="none" onCardOpen={open} />,
    );
    const shell = cardShell("r3");
    expect(shell.className).not.toMatch(/hover:bg-violet/);
    expect(shell.classList.contains("group")).toBe(true);
    const veil = hoverVeil(shell);
    expect(veil).toBeTruthy();
    expect(hasAll(veil!, SURFACE_NEUTRAL_HOVER.wash)).toBe(true);
    expect(hasAll(veil!, SURFACE_NEUTRAL_HOVER.pressed)).toBe(true);
  });

  it("a plain card on a plain board takes the veil too", () => {
    render(<TaskBoard cards={roadmap.cards} columns={roadmap.columns} cardHoverable onCardOpen={open} />);
    const shell = cardShell("r3");
    expect(shell.classList.contains("group")).toBe(true);
    const veil = hoverVeil(shell);
    expect(veil).toBeTruthy();
    expect(hasAll(veil!, SURFACE_NEUTRAL_HOVER.wash)).toBe(true);
  });

  it("a translucent board's cards hover on the glass rung", () => {
    const hover = getSurfaceHoverTokens("glass", "rose", "ring");
    render(<TaskBoard cards={toned} columns={roadmap.columns} cardHoverable variant="glass" onCardOpen={open} />);
    expect(hasAll(cardShell("r1"), hover.wash)).toBe(true);
    expect(hasAll(cardShell("r1"), hover.rim)).toBe(true);
  });

  it("the in-flight placeholder never answers", () => {
    render(
      <TaskBoard cards={toned} columns={roadmap.columns} cardHoverable onCardOpen={open} onCardsChange={() => {}} />,
    );
    fireEvent.pointerDown(cardEl("r1"), { clientX: 10, clientY: 10, button: 0 });
    fireEvent(window, new PointerEvent("pointermove", { clientX: 60, clientY: 60 }));
    const shell = cardShell("r1");
    expect(shell.classList.contains("opacity-40")).toBe(true);
    expect(shell.className).not.toMatch(/hover:bg-rose/);
    expect(shell.classList.contains("transition-[background-color,box-shadow]")).toBe(false);
    fireEvent(window, new PointerEvent("pointerup", { clientX: 60, clientY: 60 }));
  });

  it("a selected card keeps its selection rim — the ignition yields", () => {
    const hover = getSurfaceHoverTokens("elevated", "rose", "ring");
    render(
      <TaskBoard cards={toned} columns={roadmap.columns} cardHoverable selectedIds={["r1"]} onCardOpen={open} />,
    );
    const shell = cardShell("r1");
    expect(cardEl("r1").getAttribute("data-selected")).toBe("true");
    expect(hasAll(shell, hover.wash)).toBe(true);
    expect(hasAll(shell, hover.pressed)).toBe(true);
    // None of the ignition's classes — the resting ring-2 owns the box-shadow.
    expect(hover.rim.split(" ").some((c) => shell.classList.contains(c))).toBe(false);
    expect(shell.classList.contains("ring-2")).toBe(true);
  });

  it("the hover chain and the paint chain never disagree", () => {
    for (const own of [undefined, "rose", "emerald"] as const)
      for (const cardTone of [undefined, "none", "violet"] as const)
        for (const boardTone of [undefined, "none", "blue"] as const) {
          const where = `${own ?? "-"} / ${cardTone ?? "-"} / ${boardTone ?? "-"}`;
          const hue = resolveTaskBoardCardHoverHue(own, cardTone, boardTone);
          const paint = resolveTaskBoardCardTone(
            own,
            cardTone,
            boardTone && boardTone !== "none" ? getTaskBoardBoardToneTokens(boardTone) : undefined,
          );
          // A tinted paint pairs with a tinted hover; a plain card with the veil.
          expect(hue === undefined, where).toBe(paint === null);
          const expected =
            own ??
            (cardTone !== undefined
              ? cardTone === "none"
                ? undefined
                : cardTone
              : boardTone !== undefined && boardTone !== "none"
                ? boardTone
                : undefined);
          expect(hue, where).toBe(expected);
        }
  });
});
