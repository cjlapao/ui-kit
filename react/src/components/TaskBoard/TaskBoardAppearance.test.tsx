import { describe, it, expect } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import { getSurfaceCornerClass, SURFACE_CORNERS } from "../../theme/Theme";
import { getTaskBoardBoardToneTokens, getTaskBoardCardToneTokens } from "../../../../common/taskboard";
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
