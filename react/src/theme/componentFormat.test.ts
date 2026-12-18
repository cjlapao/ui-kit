/**
 * The kit's view ladder is theme-owned data: one vocabulary — `desktop`,
 * `tablet`, `mobile` — that every component's `format` prop speaks, declared
 * once in `common/theme/ComponentFormat.ts` and published through the shared
 * `Theme.ts` re-export line, exactly like the transparency scale.
 *
 * Two claims live here. The ladder is the three rungs, in the documented
 * order — the order is the ladder, and a component iterating it for a
 * control column must see roomy-to-minimal. And `STAT_CARD_FORMATS` is the
 * array itself, not a copy: identity is what keeps the component and the
 * theme from drifting, and what lets a layout component hand its `format`
 * straight down without a cast or a translation table.
 */
import { describe, it, expect } from "vitest";
import { COMPONENT_FORMATS } from "./Theme";
import { STAT_CARD_FORMATS } from "../components/StatCard";
import { GANTT_FORMATS } from "../components/Gantt";
import { MULTI_TOGGLE_FORMATS } from "../components/MultiToggle";
import { CODE_BLOCK_FORMATS } from "../components/CodeBlock";
import { SPEED_DIAL_FORMATS } from "../components/SpeedDial";
import { FILTER_BAR_FORMATS } from "../components/FilterBar";

describe("component formats", () => {
  it("is the three-rung ladder, roomy to minimal", () => {
    expect(COMPONENT_FORMATS).toEqual(["desktop", "tablet", "mobile"]);
  });

  it("is the array StatCard exports — identity, not a copy", () => {
    expect(STAT_CARD_FORMATS).toBe(COMPONENT_FORMATS);
  });

  it("is the array Gantt exports — identity, not a copy", () => {
    expect(GANTT_FORMATS).toBe(COMPONENT_FORMATS);
  });

  // The three thumb-rung components (2026-12-16) alias the same array, so a
  // host can lift one shared `format` state and hand it to all of them.
  it("is the array MultiToggle exports — identity, not a copy", () => {
    expect(MULTI_TOGGLE_FORMATS).toBe(COMPONENT_FORMATS);
  });

  it("is the array CodeBlock exports — identity, not a copy", () => {
    expect(CODE_BLOCK_FORMATS).toBe(COMPONENT_FORMATS);
  });

  it("is the array SpeedDial exports — identity, not a copy", () => {
    expect(SPEED_DIAL_FORMATS).toBe(COMPONENT_FORMATS);
  });

  // The bar in the app chrome joined the ladder on 2026-12-18, so a host can lift
  // one `format` state to the header, the board and the filter strip together.
  it("is the array FilterBar exports — identity, not a copy", () => {
    expect(FILTER_BAR_FORMATS).toBe(COMPONENT_FORMATS);
  });
});
