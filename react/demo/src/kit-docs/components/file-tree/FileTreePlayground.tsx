import { useEffect, useRef, useState, type ReactNode } from "react";
import { FileTree } from "@cjlapao/ui-kit";
import type { FileTreeIcon, FileTreeProps, FileTreeQuickLink } from "@cjlapao/ui-kit";
import {
  Playground,
  usePlayground,
  type PlaygroundPreviewProps,
  type PlaygroundState,
} from "../../shared/playground";
import {
  boundaryOf,
  CAPTION_ATTR,
  datasetNameOf,
  fileSystemOf,
  fileIconsSampleOnOf,
  gitTagsOnOf,
  quickLinksOnOf,
  seedSelectedIds,
  ROOT_ATTR,
  STAGE_CLASS,
} from "./fileTreeFixture";
import { fileTreeCode, fileTreeConfig, plainProps } from "./fileTreePlayground";

const quote = (value: string): string => `“${value}”`;

/**
 * The preview. The browser keeps its own current folder — the page hands over data
 * and steps back — so the reader's double-clicks and ↑ clicks land inside the
 * component. The caption above it is written back from the DOM the component just
 * produced, which is the only way it can stay true to a folder the page does not
 * own; `onCurrentChange` is the trigger that re-runs the read.
 */
const Browser = ({ state, data }: PlaygroundPreviewProps) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const captionRef = useRef<HTMLParagraphElement | null>(null);
  // The reader's own re-roots do not touch the playground state, so the caption
  // listens for the component's report to know when to re-read the DOM.
  const [current, setCurrent] = useState<string | null>(null);
  // Same arrangement for the search term: the reader commits it inside the
  // component, and the caption learns of it through the report — which is also
  // what makes the caption re-read the DOM at that moment.
  const [term, setTerm] = useState("");

  // The seed is a one-shot read by Tree, so it is handed exactly like topId —
  // an explicit prop, printed by the field's own emit and keyed for remount.
  const seedIds = seedSelectedIds(
    datasetNameOf(state),
    String(state.startSelected ?? "none"),
  );

  const props: FileTreeProps = {
    items: fileSystemOf(state),
    ...plainProps(state),
    ...(boundaryOf(state) === "none"
      ? {}
      : { topId: boundaryOf(state) as string }),
    ...(seedIds.length ? { defaultSelectedIds: seedIds } : {}),
    ...(quickLinksOnOf(state) && data.quickLinks
      ? { quickLinks: data.quickLinks as FileTreeQuickLink[] }
      : {}),
    ...(fileIconsSampleOnOf(state) && data.fileIconsMap
      ? { fileIcons: data.fileIconsMap as Record<string, FileTreeIcon> }
      : {}),
    // Reporting only — the component stays uncontrolled; the callback never feeds
    // a prop back in, so the snippet and the browser agree on every value.
    onCurrentChange: setCurrent,
    onSearchTermChange: setTerm,
  };

  useEffect(() => {
    const root = rootRef.current;
    const caption = captionRef.current;
    if (!root || !caption) return;
    const toolbar = root.querySelector<HTMLElement>('[role="toolbar"]');
    // The bar now holds three kinds of button: ↑ carries the bar's only
    // aria-label, the name carries the whole path as its title, chips carry
    // neither. (While a path is being typed the name is an input, so the
    // caption says so instead.)
    const up = toolbar?.querySelector<HTMLButtonElement>("button[aria-label]");
    const nameButton = toolbar?.querySelector<HTMLButtonElement>("button[title]");
    const typing = toolbar?.querySelector("input") ?? null;
    // The search trigger is labelled like ↑ and carries no title like the name, so
    // it needs naming out of the chip count itself: it opens a field, it never
    // re-roots anything.
    const searchButton =
      toolbar?.querySelector<HTMLButtonElement>("button[aria-controls]") ?? null;
    const chips = [...(toolbar?.querySelectorAll("button") ?? [])].filter(
      (button) =>
        button !== up && button !== nameButton && button !== searchButton,
    );
    const name = nameButton?.textContent ?? "";
    const path = nameButton?.getAttribute("title") ?? "";
    const parts: string[] = [];
    if (typing) {
      parts.push("The header name is open as an input — Enter visits, Escape backs out");
    } else if (name) {
      parts.push(`The header reads ${quote(name)} at ${path}`);
    } else {
      parts.push("The header has no bold name — rootLabel is empty and no ceiling is set");
    }
    parts.push(
      up && up.disabled
        ? state.locked === true
          ? "↑ is dark because the page pinned this root"
          : "↑ is disabled; this is as high as the browser goes"
        : "↑ climbs one level",
    );
    if (chips.length > 0) {
      const shut = chips.filter((chip) => (chip as HTMLButtonElement).disabled).length;
      parts.push(
        state.locked === true
          ? `all ${chips.length} chips are dark while the root is pinned`
          : shut === 0
            ? `all ${chips.length} chips can re-root the tree`
            : `${shut} of ${chips.length} chips name ids the tree cannot reach and render disabled`,
      );
    }
    if (searchButton) {
      parts.push(
        term
          ? `the term ${quote(term)} is what filters this folder — Enter committed it, and clearing the field releases it at once`
          : "Search waits at the end of the toolbar — typing is not a search, Enter is",
      );
    }
    caption.textContent = `${parts.join("; ")}.`;
  }, [state, data, current, term]);

  return (
    <div className={`flex w-full flex-col items-center gap-3 ${STAGE_CLASS}`}>
      <p
        className="w-full max-w-sm text-xs leading-5 text-neutral-500 dark:text-neutral-400"
        {...{ [CAPTION_ATTR]: "" }}
        ref={captionRef}
      />
      <div
        className="w-full max-w-sm rounded-lg border border-neutral-200 dark:border-neutral-800"
        {...{ [ROOT_ATTR]: "" }}
        ref={rootRef}
      >
        <FileTree {...props} />
      </div>
    </div>
  );
};

/* A new file system, a new ceiling, new chips, a new icon map or new pills is a new
 * browser rather than a live edit: where the reader had browsed to belongs to the data
 * they were handed. */
const Stage = (props: PlaygroundPreviewProps) => (
  <Browser
    key={[
      props.state.dataset,
      props.state.boundary,
      props.state.quickLinks,
      props.state.fileIcons,
      props.state.gitTags,
      // A new seed is a new browser: defaultSelectedIds is read once, the
      // same one-shot life the reader would get in their own page.
      String(props.state.startSelected ?? "none"),
      // Turning the search off is a new browser too: a committed term with no
      // field to clear it from is a filter nobody can see the source of.
      String(props.state.showSearch ?? false),
    ].join(":")}
    {...props}
  />
);

const hintFor = (state: PlaygroundState): ReactNode => {
  if (String(state.dataset) === "none") {
    return (
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        Nothing was handed over: the header still stands over an empty body. That
        body is <code>Tree</code>&apos;s, so{" "}
        <code>emptyMessage</code> is the control that gives an empty browser words
        — type some while this is on.
      </p>
    );
  }
  if (String(state.dataset) === "loose") {
    return (
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        A lone file at the top level: nothing can be entered, and ↑ is disabled
        because the implicit top is already the ceiling. The browser is still a
        header over rows — the rows are simply leaves.
      </p>
    );
  }
  if (String(state.boundary) !== "none") {
    return (
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        The ceiling is set to {quote(String(state.boundary))}: everything above it
        is hidden outright — those rows are never rendered — the bold header name
        is the ceiling node itself, and ↑ starts disabled there. Enter{" "}
        <b>Documents</b> and ↑ wakes up; climb back and it stops again.
      </p>
    );
  }
  if (state.locked === true) {
    return (
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        The page pins this browser to its root: double-click and Enter no longer
        enter a folder, ↑ and the chips are dark, and the bold name opens no
        address bar. A single click still selects and opens folders in place —
        the tree is browsable, it just never leaves. And the page is not pinned:{" "}
        <code>onActivate</code> would still report, and a page moving{" "}
        <code>currentId</code> would still move the browser.
      </p>
    );
  }
  if (String(state.startSelected ?? "none") !== "none") {
    return (
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        The page handed these rows already chosen — the fill is the data&apos;s,
        not a click&apos;s. On the full tree they live under <b>Documents</b>:
        double-click it and they wear the tint without being touched; switch the
        tint or the wear and they answer live. A one-shot seed, like{" "}
        <code>defaultSelectedIds</code> in your own page — change the pick and
        the browser is reborn.
      </p>
    );
  }
  if (String(state.variant ?? "soft") === "solid") {
    return (
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        A chosen row now wears the tint the way the kit&apos;s own glyph does:
        the fill is the tone, the text its inversion. An unchosen row never
        commits — hover only previews the fill at a quarter tone. Under
        checkboxes the box inverts on the filled row, a white disc carrying the
        tone as ink, so it never vanishes into its own bar.
      </p>
    );
  }
  if (quickLinksOnOf(state)) {
    return (
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        The Downloads chip names an id the data does not have, so it renders
        disabled — a chip that cannot be clicked, not a chip that does nothing.
        Double-click <b>Documents</b> or Enter it to re-root under the chips, then
        click Home to jump back.
      </p>
    );
  }
  if (fileIconsSampleOnOf(state)) {
    return (
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        With the map on, <b>README.md</b> trades the File glyph its data carried for
        Book: a hit in the map is a declaration and overrules even the icon the row
        came with. <b>notes.txt</b> matches nothing, so its data icon stays. Folders
        are never consulted — the map is a file-type layer, not a row restyler.
      </p>
    );
  }
  if (gitTagsOnOf(state)) {
    const below = String(state.tagPlacement ?? "trailing") === "below";
    return (
      <p className="text-xs text-neutral-500 dark:text-neutral-400">
        Six rows wear <code>TreeItem.trailing</code> pills — <b>home</b> and{" "}
        <b>etc</b> badge the folder that holds a change, and the file rows spell
        out the status, the +2 / −1 counts, an untracked marker and a conflict.{" "}
        {below ? (
          <>
            Under the name, on a line of their own: the label gets the whole
            first line back, and a set too wide for the row scrolls sideways
            instead of eating it — the fade at an edge is the cue that more is
            waiting there.
          </>
        ) : (
          <>
            Right-aligned on the name&rsquo;s line, coloured by the
            tag&apos;s tone, tooltip from its title; when the row runs out of
            room it is the name that loses letters.
          </>
        )}{" "}
        Decoration only: filter for “modified” and nothing answers, and a
        row&apos;s accessible name stays the bare label.
      </p>
    );
  }
  return (
    <p className="text-xs text-neutral-500 dark:text-neutral-400">
      Double-click a folder — or press <kbd>Enter</kbd> on a focused row — to enter
      it; ↑ climbs back out, and rows keep Tree&apos;s keys. The bold header name is
      a button too: click it to type a path like{" "}
      <code>home/user/Pictures</code> and Enter visits it. The chevron still opens a
      folder in place without entering it; that affordance is Tree&apos;s and the
      browser does not touch it. Switch the stage to Code for the{" "}
      <code>&lt;FileTree /&gt;</code> these settings make, file system and all.
    </p>
  );
};

export function FileTreePlayground() {
  const playground = usePlayground(fileTreeConfig);
  return (
    <Playground
      playground={playground}
      code={fileTreeCode}
      preview={Stage}
      filename="FileTreeDemo.tsx"
      hint={hintFor}
    />
  );
}

export default FileTreePlayground;
