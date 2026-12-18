#!/usr/bin/env node
/**
 * Re-anchor line citations in docs after the source they cite moved.
 *
 * The docs pages cite source lines (`:485-563`, `styles.css:1236-1244`,
 * `registry.ts:192`). When a component grows, every citation below the edit is
 * stale. This walks `git diff HEAD` for each cited file, turns that into a
 * piecewise old-line → new-line map, and rewrites the citations in the docs
 * files given on the command line. Files that did not change map to themselves,
 * so only real drift moves. Every rewrite is printed as old → new, so the diff
 * can be reviewed by eye.
 *
 * A bare `:NNN` names the file the page documents (`--docs-file`, defaulting to
 * ExpandableButton.tsx). A bare citation that butts against a named one
 * (`registry.ts:192,:441`) inherits it, and one whose sentence already named
 * `styles.css` follows that — the conventions the prose actually uses.
 *
 * Usage: node scripts/recite-doc-citations.mjs <docsFile>… [--docs-file NAME]
 *
 * Once per move, and before the source is committed: the map is HEAD → working
 * tree, so the citations it reads are expected to still be in HEAD coordinates.
 * Run it twice and every number moves twice. Commit the source and the docs
 * together, and the next run starts from a clean baseline.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const docs = args.filter((a) => !a.startsWith("--"));
const flagIndex = args.indexOf("--docs-file");
const DEFAULT_FILE = flagIndex === -1 ? "ExpandableButton.tsx" : args[flagIndex + 1];

const git = (cmd) => execFileSync("git", cmd, { cwd: ROOT, encoding: "utf8" });
const read = (fn, path) => {
  try {
    return fn(path);
  } catch {
    return null;
  }
};
const committed = (path) => read((p) => git(["show", `HEAD:${p}`]), path);
const onDisk = (path) => read((p) => readFileSync(`${ROOT}/${p}`, "utf8"), path);

/** `@@ -a,b +c,d @@` headers as a piecewise old-line → new-line map. */
const makeMap = (path) => {
  const before = committed(path);
  const after = onDisk(path);
  if (before === null || after === null) return null;
  const lines = after.split("\n").length;
  if (before === after) return { lines, map: (n) => n };
  const hunks = [
    ...git(["diff", "--unified=0", "--no-color", "HEAD", "--", path]).matchAll(
      /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm,
    ),
  ].map((m) => ({
    oldStart: Number(m[1]),
    oldCount: m[2] === undefined ? 1 : Number(m[2]),
    newStart: Number(m[3]),
    newCount: m[4] === undefined ? 1 : Number(m[4]),
  }));
  const map = (n) => {
    let shift = 0;
    for (const h of hunks) {
      if (n < h.oldStart) return n + shift;
      if (n < h.oldStart + h.oldCount) {
        // Inside a changed run: follow the replacement, clamped into it. A line
        // that was deleted lands on the head of its own hunk, which is where a
        // reader should be sent anyway.
        return h.newCount === 0
          ? h.newStart
          : h.newStart + Math.min(n - h.oldStart, h.newCount - 1);
      }
      shift += h.newCount - h.oldCount;
    }
    return n + shift;
  };
  return { lines, map };
};

const cache = new Map();
/** Find a cited name on disk and build its map; null when nothing matches. */
const resolve = (name) => {
  if (cache.has(name)) return cache.get(name);
  const candidates = name.includes("/")
    ? [name]
    : [name, `react/src/${name}`, `react/src/components/${name}`];
  const path = candidates.find((c) => onDisk(c) !== null);
  const entry = path ? makeMap(path) : null;
  cache.set(name, entry);
  return entry;
};

const CITATION =
  /(?:(\.?[\w./-]*\.(?:tsx|ts|css|md))?:|(?<![\w:.\-]):)(\d{2,4})(?:-(\d{2,4}))?(?!(?:[A-Za-z%]|\.(?=[0-9])))/g;

for (const doc of docs) {
  const text = onDisk(doc);
  if (text === null) {
    console.error(`not found: ${doc}`);
    continue;
  }
  const log = [];
  let inherited = null;
  let lastEnd = -1;

  const rewrite = (written, match) => {
    if (written !== match) log.push(`${match} → ${written}`);
    return written;
  };

  const next = text.replace(
    CITATION,
    (match, named, from, to, offset) => {
      const gap = offset - lastEnd;
      const sentence = text.slice(Math.max(0, offset - 80), offset);
      let file = named;
      if (!file) {
        if (inherited && gap <= 2) file = inherited;
        else if (/styles\.css/.test(sentence)) file = "styles.css";
        else file = DEFAULT_FILE;
      }
      const entry = resolve(file) ?? resolve(DEFAULT_FILE);
      const pick = (raw) => {
        const number = Number(raw);
        if (entry.lines && number > entry.lines) {
          const other = resolve(DEFAULT_FILE);
          return other && number <= other.lines ? other.map(number) : number;
        }
        return entry.map(number);
      };
      const head = pick(from);
      const tail = to === undefined ? null : pick(to);
      inherited = file;
      lastEnd = offset + match.length;
      const prefix = named ? `${named}:` : ":";
      return rewrite(
        tail === null
          ? `${prefix}${head}`
          : `${prefix}${Math.min(head, tail)}-${Math.max(head, tail)}`,
        match,
      );
    },
  );

  if (next !== text) writeFileSync(`${ROOT}/${doc}`, next);
  console.log(`\n${doc}: ${log.length} of ${(text.match(CITATION) ?? []).length} citations rewritten`);
  for (const line of log) console.log(`  ${line}`);
}
