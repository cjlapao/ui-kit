import { describe, expect, it } from "vitest";
import { LABEL_PANEL_HEIGHT, ellipsizeLabel, labelMaxWidth, labelPalette, parseColor, placeLabels } from "../../../../common/labels";

// Ten pixels a character keeps the boxes exact without a canvas.
const measure = (text: string) => text.length * 10;
const options = { width: 800, height: 400, maxWidth: 2000, measure };
const label = (id: string, priority = false) => ({ id, x: 100, y: 100, text: "aaa", priority });

describe("canvas label placement", () => {
  it.each([
    ["top", 79, 70], ["right", 112, 91], ["left", 46, 91],
  ] as const)("prefers the %s position while keeping other sides for collisions", (preferredPosition, x, y) => {
    const placed = placeLabels([label("a"), label("b")], { ...options, preferredPosition, keepOuts: [{ x: 100, y: 100 }] });
    expect(placed).toHaveLength(2);
    expect(placed[0]).toMatchObject({ x, y });
    expect(placed[1]).not.toMatchObject({ x, y });
  });
  it("falls back from the preferred position when a node or viewport edge blocks it", () => {
    const [blocked] = placeLabels([label("a")], { ...options, preferredPosition: "top", keepOuts: [{ x: 100, y: 78 }] });
    expect(blocked).toMatchObject({ x: 112, y: 91 });
    const [edge] = placeLabels([{ ...label("a"), y: 5 }], { ...options, preferredPosition: "top" });
    expect(edge).toMatchObject({ x: 112, y: -4 });
  });
  it("walks the corners — right, above, left, below — before dropping", () => {
    const placed = placeLabels(["a", "b", "c", "d", "e"].map(id => label(id)), options);
    expect(placed.map(({ id, x, y }) => [id, x, y])).toEqual([
      ["a", 112, 91], ["b", 79, 70], ["c", 46, 91], ["d", 79, 112],
    ]);
    expect(placed.every(box => box.height === LABEL_PANEL_HEIGHT)).toBe(true);
  });
  it("never drops the priority label, and still counts its box as taken", () => {
    const placed = placeLabels([label("shield"), label("star", true), label("next")], options);
    expect(placed.map(({ id, x, y }) => [id, x, y])).toEqual([
      ["shield", 112, 91], ["star", 112, 91], ["next", 79, 70],
    ]);
  });
  it("ellipsizes to the cap with one surviving character at the limit", () => {
    expect(ellipsizeLabel("a".repeat(20), 60, measure)).toEqual({ text: `${"a".repeat(5)}…`, truncated: true });
    expect(ellipsizeLabel("ok", 60, measure)).toEqual({ text: "ok", truncated: false });
    expect(ellipsizeLabel("a".repeat(9), 5, measure)).toEqual({ text: "a…", truncated: true });
    const [fitted] = placeLabels([{ id: "l", x: 400, y: 200, text: "a".repeat(20), priority: false }], { ...options, maxWidth: 60 });
    expect(fitted).toMatchObject({ text: `${"a".repeat(5)}…`, truncated: true, width: 72 });
  });
  it("keeps panels inside the viewport, corners first and the label last", () => {
    // The node hugs the right edge: right and above overflow, left is the first corner that fits.
    const [hugging] = placeLabels([{ id: "l", x: 95, y: 50, text: "aaa", priority: false }], { width: 100, height: 100, maxWidth: 2000, measure });
    expect(hugging).toMatchObject({ x: 41, y: 41, width: 42 });
    // No corner of a far-off node fits, so it simply never appears.
    expect(placeLabels([{ id: "l", x: 1000, y: 1000, text: "aaa", priority: false }], { width: 100, height: 100, maxWidth: 2000, measure })).toEqual([]);
  });
  it("caps the placed list", () => {
    const spread = Array.from({ length: 30 }, (_, i) => ({ id: `n${i}`, x: 50 + i * 60, y: 100, text: "aaa", priority: false }));
    expect(placeLabels(spread, { ...options, max: 5 })).toHaveLength(5);
    expect(placeLabels(spread.slice(0, 12), options)).toHaveLength(12);
  });
  it("steps around anchors a panel would smother", () => {
    // The dot sits exactly where a's right corner would land; above is the first corner clear of it.
    const near = placeLabels([label("a")], { ...options, keepOuts: [{ x: 120, y: 100 }] });
    expect(near.map(({ id, x, y }) => [id, x, y])).toEqual([["a", 79, 70]]);
    // All four corners sit on dots, so an ordinary label drops rather than smothering one.
    const ring = [{ x: 120, y: 100 }, { x: 100, y: 78 }, { x: 80, y: 100 }, { x: 100, y: 122 }];
    expect(placeLabels([label("a")], { ...options, keepOuts: ring })).toEqual([]);
    // Even then the priority label survives — back on its right corner, dots be damned.
    expect(placeLabels([label("a", true)], { ...options, keepOuts: ring }).map(({ x, y }) => [x, y])).toEqual([[112, 91]]);
    // A node's own dot never blocks its own corners; the 12 px gap already clears it.
    expect(placeLabels([label("a")], { ...options, keepOuts: [{ x: 100, y: 100 }] }).map(({ x, y }) => [x, y])).toEqual([[112, 91]]);
  });
  it("asks fat anchors to raise their pad or watch their label drop", () => {
    // A hub's keep-out square reaches past the default corners, so an ordinary
    // label finds every corner smothered and drops…
    const hub = [{ x: 100, y: 100, radius: 12 }];
    expect(placeLabels([label("a")], { ...options, keepOuts: hub })).toEqual([]);
    // …until the entry pushes its corners outside its own ring (pad ≥ 12 + 3 + 2).
    expect(placeLabels([{ ...label("a"), pad: 17 }], { ...options, keepOuts: hub }).map(({ x, y }) => [x, y])).toEqual([[117, 91]]);
  });
  it("keeps a priority label on the canvas — a smothered corner first, the clamp last", () => {
    // Corner cluster, top edge: only left and below are on-canvas and both sit on
    // dots — a smothered but visible corner beats any off-card fallback.
    const edge = { width: 120, height: 40, maxWidth: 2000, measure };
    const dots = [{ x: 60, y: 2, radius: 30 }, { x: 100, y: 23, radius: 10 }];
    const smothered = placeLabels([{ id: "p", x: 100, y: 2, text: "aaa", priority: true }], { ...edge, keepOuts: dots });
    expect(smothered.map(({ x, y }) => [x, y])).toEqual([[46, -7]]);
    // And when every corner is off-card — the wide-pad anchor in the bottom-right
    // of a narrow canvas — the priority chip is clamped back into view, not lost.
    const corner = placeLabels([{ id: "p", x: 70, y: 32, text: "aaaaa", priority: true, pad: 25 }], { width: 80, height: 40, maxWidth: 2000, measure });
    expect(corner.map(({ x, y }) => [x, y])).toEqual([[10, 14]]);
    // Ordinary labels keep dropping rather than smothering or hugging an edge.
    expect(placeLabels([{ id: "l", x: 70, y: 32, text: "aaaaa", pad: 25 }], { width: 80, height: 40, maxWidth: 2000, measure })).toEqual([]);
  });
  it("graduates the chip width with the zoom between the same bounds everywhere", () => {
    expect(labelMaxWidth(0)).toBe(72);
    expect(labelMaxWidth(0.4)).toBe(92);
    expect(labelMaxWidth(0.6)).toBe(118);
    expect(labelMaxWidth(2)).toBe(240);
  });
});

describe("canvas label palette", () => {
  it("follows the surface behind the canvas, in both themes", () => {
    expect(labelPalette("rgb(23, 23, 23)", "#f5f5f5")).toEqual({ fill: "rgba(10,10,10,.95)", border: "rgba(255,255,255,.20)", text: "#f5f5f5" });
    expect(labelPalette("white", "#404040")).toEqual({ fill: "rgba(255,255,255,.95)", border: "rgba(0,0,0,.14)", text: "#404040" });
    // Tailwind v4 hands computed styles to getComputedStyle as color(srgb …).
    expect(labelPalette("color(srgb 0.0905095 0.0905347 0.090537)", "#f5f5f5").fill).toBe("rgba(10,10,10,.95)");
  });
  it("keeps the theme's text when it reads on the chip and swaps it when it does not", () => {
    // A mid-grey body color reads on the page but not on a chip of its own side.
    expect(labelPalette("rgb(23, 23, 23)", "#737373").text).toBe("#f5f5f5");
    expect(labelPalette("white", "#d4d4d4").text).toBe("#404040");
    // A text color the theme chose for this surface is kept as it is.
    expect(labelPalette("rgb(23, 23, 23)", "#e5e7eb").text).toBe("#e5e7eb");
    expect(labelPalette("white", "#171717").text).toBe("#171717");
  });
  it("treats an unparseable background as light and parses both color notations", () => {
    expect(labelPalette("canvas", "#404040").fill).toBe("rgba(255,255,255,.95)");
    expect(labelPalette("#111", "#f5f5f5").fill).toBe("rgba(10,10,10,.95)");
    expect(labelPalette("rgba(0, 0, 0 / 0.5)", "#f5f5f5").fill).toBe("rgba(10,10,10,.95)");
  });
  it("reads Tailwind v4's oklch tokens — the dark surface that hid in an unknown notation", () => {
    // getComputedStyle answers dark:bg-neutral-900 as exactly this string; the walk
    // found the right surface but the palette called it unparseable and went light.
    expect(labelPalette("oklch(0.205 0 0)", "#f5f5f5").fill).toBe("rgba(10,10,10,.95)");
    expect(labelPalette("oklch(0.205 0 0 / 0.9)", "#f5f5f5").fill).toBe("rgba(10,10,10,.95)");
    expect(labelPalette("oklch(0.985 0.002 247.839)", "#404040").fill).toBe("rgba(255,255,255,.95)");
    // The docs page's deep-blue backdrop is dark too, chroma and all.
    expect(labelPalette("oklch(0.129 0.042 264.695)", "#f5f5f5").fill).toBe("rgba(10,10,10,.95)");
  });
});

describe("parseColor", () => {
  it("knows every notation getComputedStyle answers with", () => {
    expect(parseColor("#f5f5f5")).toEqual([245, 245, 245, 1]);
    expect(parseColor("#fff8")).toEqual([255, 255, 255, 136 / 255]);
    expect(parseColor("rgb(23, 23, 23)")).toEqual([23, 23, 23, 1]);
    expect(parseColor("rgb(0 0 0 / 50%)")).toEqual([0, 0, 0, .5]);
    expect(parseColor("color(srgb 0.5 0.25 0 / 0.5)")).toEqual([128, 64, 0, .5]);
    expect(parseColor("transparent")).toEqual([0, 0, 0, 0]);
    expect(parseColor("canvas")).toBeNull();
  });
  it("converts oklch and oklab to sRGB bytes with the alpha attached", () => {
    expect(parseColor("oklch(0 0 0)")).toEqual([0, 0, 0, 1]);
    expect(parseColor("oklch(1 0 0)")).toEqual([255, 255, 255, 1]);
    // neutral-900 (#171717) and its zero-alpha sibling the walk must skip.
    expect(parseColor("oklch(0.205 0 0)")).toEqual([23, 23, 23, 1]);
    expect(parseColor("oklch(0 0 0 / 0)")).toEqual([0, 0, 0, 0]);
    expect(parseColor("oklch(20.5% none none)")).toEqual([23, 23, 23, 1]);
    expect(parseColor("oklch(0.628 0.258 29.234)")?.[0]).toBeGreaterThan(200); // Tailwind red-500 leads red
    expect(parseColor("oklab(0.205 0 0)")).toEqual([23, 23, 23, 1]);
  });
});
