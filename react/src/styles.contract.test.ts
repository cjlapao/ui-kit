import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Source-level guard for the class-name contract between the components and
 * the published stylesheet. The dist-level twin (scripts/check-css-contract.mjs,
 * run as `postbuild`) verifies the built artifacts; this test fails earlier
 * and without a build, by checking the sources:
 *
 *   1. Every component stylesheet imported by a .ts/.tsx under src/ must be
 *      inside src/styles.css's @import closure. dist/index.css (exported as
 *      ./styles.css) is generated from that entry alone — the Tailwind CLI
 *      step in tsup.config.ts overwrites the CSS tsup emits from the .tsx
 *      imports — so an orphan import silently never ships. FilterBar's
 *      collapsed-search CSS leaked exactly this way in 0.2.36–0.2.39.
 *   2. Every contract-prefixed class a component emits must have a rule in
 *      that closure, so the built JS and the published CSS cannot drift.
  *   3. A handful of layout promises live only in the stylesheet, where no unit
  *      test reaches — jsdom performs no layout. They are asserted here, from
  *      the source text, so a refactor cannot quietly drop them and leave the
  *      pixel probe as their only witness.
 *
 * Add a prefix to CONTRACT_PREFIXES when a component ships raw CSS hooks
 * Tailwind can never generate from scanning.
 */

const CONTRACT_PREFIXES = [
  "fb-",
  "startup-stage-",
  "pill-",
  "panel-",
  "status-node-",
];
const SRC = path.dirname(fileURLToPath(import.meta.url));
const ENTRY = path.join(SRC, "styles.css");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap(entry => {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) return walk(full);
    return /\.(ts|tsx)$/.test(entry) && !/\.(test\.ts|test\.tsx|d\.ts)$/.test(entry) ? [full] : [];
  });
}

/** Transitive closure of relative @imports starting at `file`. */
function cssClosure(file: string, seen = new Set<string>()): Set<string> {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const match of readFileSync(file, "utf8").matchAll(/@import\s+["'](\.[^"']+)["']/g)) {
    cssClosure(path.resolve(path.dirname(file), match[1]), seen);
  }
  return seen;
}

/** Contract-prefixed class tokens appearing in `text` (bounded both ways). */
function contractTokens(text: string): string[] {
  const pattern = new RegExp(
    `(^|[^0-9A-Za-z_-])((?:${CONTRACT_PREFIXES.map(p => p.slice(0, -1)).join("|")})-[0-9A-Za-z-]+[0-9A-Za-z])(?![0-9A-Za-z_-])`,
    "gm",
  );
  return [...text.matchAll(pattern)].map(match => match[2]);
}

describe("styles.css contract", () => {
  const closure = cssClosure(ENTRY);
  const sources = walk(SRC);

  it("imports every component stylesheet that a .ts/.tsx imports", () => {
    const orphans: string[] = [];
    for (const file of sources) {
      for (const match of readFileSync(file, "utf8").matchAll(/import\s+["'](\.[^"']+\.css)["']/g)) {
        const target = path.resolve(path.dirname(file), match[1]);
        if (!closure.has(target)) {
          orphans.push(`${path.relative(SRC, file)} → ${path.relative(SRC, target)}`);
        }
      }
    }
    expect(orphans, "orphaned component CSS — add it to the @import list in src/styles.css").toEqual([]);
  });

  it("ships a rule for every contract class the components emit", () => {
    const stylesheet = [...closure].map(file => readFileSync(file, "utf8")).join("\n");
    const missing: string[] = [];
    for (const file of sources) {
      for (const token of new Set(contractTokens(readFileSync(file, "utf8")))) {
        // `.token` at a selector position: not swallowed by a longer class name.
        if (!new RegExp(`(^|[^\\w.\\-])\\.${token.replace(/-/g, "\\-")}(?![\\w-])`).test(stylesheet)) {
          missing.push(`${token} (${path.relative(SRC, file)})`);
        }
      }
    }
    expect(missing, "contract classes with no rule in the styles.css closure").toEqual([]);
  });

  /* FilterBar.css read from the closure, not by path: a stylesheet that drifted
     out of `styles.css` publishes nothing, and a test reading it by path would be
     measuring a file nobody ships. */
  const filterBarSheet = [...closure]
    .filter(file => file.endsWith("FilterBar.css"))
    .map(file => readFileSync(file, "utf8"))
    .join("\n");
  const bodies = (selector: string) =>
    [...filterBarSheet.matchAll(/([^}]+)\{([^}]*)\}/g)]
      .filter(rule => rule[1].includes(selector))
      .map(rule => rule[2].replace(/\s+/g, " ").trim());

  /* The one-row mode's promise, spelled out where it is actually kept. Chips
     that shrink to fit turn "one row" into a lie the eye can read: a row of
     first letters is not a scrolled row, it is a squeezed one wearing its
     clothes. Both halves are needed — `flex: 0 0 auto` so an item never gives up
     width, and `max-content` on the row so the row itself is as wide as what it
     holds and the window carries the overflow (and the ResizeObserver that
     writes `data-fb-scroll` sees the row grow). */
  it("refuses the squeeze in one-row mode", () => {
    expect(filterBarSheet, "FilterBar.css is not in the styles.css closure").not.toBe("");
    const scroll = '[data-fb-overflow="scroll"]';
    expect(bodies(`${scroll} .fb-chip`).join(" ")).toMatch(/flex: 0 0 auto/);
    expect(bodies(`${scroll} .fb-text-fields`).join(" ")).toMatch(/flex: 0 0 auto/);
    expect(bodies(`${scroll} .fb-chip-row`).join(" ")).toMatch(/width: max-content/);
  });

  /* The compact footprint, same kind of promise: the component ships no CSS of
     its own, so `data-fb-width="fit"` is nothing until a sheet carries the rule.
     Both halves are needed — `max-content` is what lets the bar grow with what it
     holds, and `max-width: 100%` is what keeps a compact bar from handing its
     overflow problem to the page. */
  it("sizes a compact bar to its content and caps it at its container", () => {
    const fit = bodies('[data-fb-width="fit"]').join(" ");
    expect(fit, "no rule carries the compact footprint").toMatch(/width: max-content/);
    expect(fit).toMatch(/max-width: 100%/);
  });
});
