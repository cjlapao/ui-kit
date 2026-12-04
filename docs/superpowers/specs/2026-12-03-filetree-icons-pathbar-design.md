# FileTree upgrades: file-type icons, editable path bar, sticky header

Date: 2026-12-03 · Component: `react/src/components/FileTree.tsx`
Status: approved by the user in dialogue (map wins, starter map kept, address-bar input with forgiving exit)

## 1. `fileIcons` — the extension map

New props on `FileTree`:

```ts
/** One file-type icon: a registry name, a React element, or an SVG component. */
type FileTreeIcon = string | ReactElement | IconComponent;

fileIcons?: Record<string, FileTreeIcon>; // keys: ".go", "Dockerfile", "*"
fileIcon?: FileTreeIcon;                  // unmatched files, @default "File"
```

- **The map wins.** A user-map hit replaces even the icon the data carries — the map is
  the app's deliberate declaration, data is a suggestion. Rows the map misses keep their
  data icon; rows with nothing get `fileIcon`.
- **Matching** on the lowercased node label, in order: exact filename (`"dockerfile"`,
  `".env"`) → longest dot-suffix (`.test.tsx` beats `.tsx`) → `"*"`.
- **Built-in starter map** (kept, per approval): common extensions → existing kit icon
  *names* (a table of strings, no bundle cost), consulted **after** the data icon —
  the starter fills what nobody chose; only the user's map overrides a chosen icon.
  Final order: user map → data `icon` → starter map → `fileIcon`.
- Folders are never consulted; an empty folder is indistinguishable from a file to the
  tree (pre-existing `Tree` limitation — branches are nodes with children).
- Resolution happens where FileTree decorates the current folder's children before
  handing them to `Tree`; `Tree` itself does not learn about file types.

## 2. Click-to-edit path bar

The header name becomes a `<button>` holding the joined label chain
(`/home/user/Documents`). Click or Enter swaps it for an input, caret at end.

- **Enter commits.** Normalization: trim, collapse `//`, strip trailing `/`; segments
  match case-insensitively from the roots; the leading `rootLabel` segment is optional
  (`/home/user` and `home/user` both work).
- **Valid** = the chain lands on a node with children at or below the `topId` ceiling —
  the same browsable rule as double-click enter. Files and above-ceiling paths are
  invalid.
- Commit: navigate via the existing `goTo`, close the input, focus lands on the first
  row through the existing focus relay.
- **Invalid:** red ring + `aria-invalid`, input stays open for a fix.
  **Escape or blur** revert to the label. No dev warnings — user input is not a misconfig.

## 3. Sticky header, scrolling body

Wrapper: `flex h-full w-full min-h-0 flex-col`. Header: `shrink-0`. Body around the
tree: `min-h-0 flex-1 overflow-y-auto`. Always on — `h-full` inside an auto-height
parent resolves to `auto`, so flow-placed usage is unchanged; inside a sized panel the
header pins and rows scroll.

## 4. Surface & verification

- New PropsTable rows: `fileIcons`, `fileIcon`.
- Tests: path open/commit/revert/blur/error, boundary + file-path rejection,
  case-insensitivity, leading-label both ways; map precedence (user > data > starter >
  default), longest-suffix, filename key, `*`; scroll structure.
- Probe + docs page updated (knob for a sample map, keyboard row for the input, path
  example); the usual green suites + screenshots.
