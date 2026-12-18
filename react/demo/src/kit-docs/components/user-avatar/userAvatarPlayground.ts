import { createElement } from "react";
import { ColorSwatches } from "@cjlapao/ui-kit";
import type { TrueColor } from "@cjlapao/ui-kit";
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundDataSource,
  PlaygroundGroup,
} from "../../shared/playground/schema";
import {
  BROKEN,
  FIXTURE_NAMES,
  PORTRAIT,
  iconOf,
  imageOf,
  templateOf,
  userOf,
} from "./userAvatarFixture";
import {
  ICON_OPTIONS,
  PERSON_OPTIONS,
  PICTURE_OPTIONS,
  SHAPE_OPTIONS,
  SIZE_OPTIONS,
  VARIANT_OPTIONS,
  exactPx,
  flag,
  isClickable,
  showsDisabled,
} from "./userAvatarStage";

/**
 * User Avatar on the schema engine: one list of fields that produces the
 * controls column, the values the stage renders and the source the Code view
 * prints.
 *
 * The avatar is a single element with one data prop, which is the easy shape —
 * but three of its props are worth explaining to whoever prints them, and the
 * config is where that happens:
 *
 *   • `user` is a data source (`userAvatarFixture.tsx`), so the object printed
 *     in the Code view is the object the specimen mounts. Its portrait prints as
 *     `PORTRAIT`, a `const` the demo declares, because a 250-character data URI
 *     inside an attribute is honest but unreadable.
 *   • `size` has three spellings and a number wins, so the ladder picker and the
 *     pixel box are two controls over one prop; each one’s `emit` defers to the
 *     other rather than printing the attribute twice.
 *   • `children` is not an attribute at all, so `userAvatarCode` wraps the tag in
 *     the very element the stage mounts.
 *
 * `fields` below is print order, which follows the order the props are declared
 * in `UserAvatarProps` (`react/src/components/UserAvatar.tsx:32-79`) as far as a
 * playground can: the chrome-only levers (`prop: null`, `emit: () => null`)
 * print nothing, so they sit where the reader finds the knobs without meeting
 * them twice — the accordion’s `group` decides where a control appears, this
 * list decides only what the snippet says and in what order. The API table in
 * `UserAvatarPage.tsx` keeps the source’s declaration order independently, and
 * `userAvatarSnippet.test.ts` compares the two lists.
 */

const swatches = (value: string, onSelect: (next: string) => void) =>
  createElement(ColorSwatches, {
    selectable: true,
    size: "sm",
    defaultExpanded: true,
    value: value as TrueColor,
    onSelect: (next: TrueColor) => onSelect(next),
  });

export const USER_AVATAR_GROUPS: PlaygroundGroup[] = [
  { id: "who", title: "Who this is", defaultOpen: true },
  { id: "box", title: "The box", defaultOpen: true },
  { id: "chip", title: "The chip" },
  { id: "inside", title: "What is inside" },
  { id: "interaction", title: "Interaction" },
  { id: "standard", title: "Standard div props" },
];

const userSource: PlaygroundDataSource = {
  id: "user",
  constName: "USER",
  prop: "user",
  value: (state) => userOf(state),
  emit: "source",
  source: (state, h) =>
    h.jsx(userOf(state), {
      names: FIXTURE_NAMES,
      // The portrait is a data URI. Printed inline it would swallow the snippet,
      // so the demo declares it once and the object points at the name.
      replace: { avatarUrl: "PORTRAIT" },
    }),
  label: "The person",
  note:
    "picked from the Person control — whichever identifier survives is both the initial and the name a reader hears",
};

export const userAvatarConfig: PlaygroundConfig = {
  groups: USER_AVATAR_GROUPS,
  data: [userSource],
  fields: [
    {
      id: "person",
      label: "Who the avatar represents",
      group: "who",
      kind: "choice",
      prop: null,
      default: "named",
      options: PERSON_OPTIONS,
      // The person is the data source above, which prints itself.
      emit: () => null,
    },
    {
      id: "size",
      label: "size — the ladder, or PrimeVue’s names",
      group: "box",
      kind: "choice",
      prop: "size",
      default: "md",
      options: SIZE_OPTIONS,
      // A pixel box wins over any of these names, so the ladder stays quiet
      // while one is set.
      emit: (value, state, h) => {
        if (exactPx(state) > 0) return null;
        const picked = String(value ?? "md");
        return picked === "md" ? null : `size=${h.lit(picked)}`;
      },
    },
    {
      id: "exactPx",
      label: "Exact pixel box — a number outranks every name",
      group: "box",
      kind: "number",
      prop: null,
      default: 0,
      min: 0,
      max: 160,
      step: 4,
      emit: (_value, state) => {
        const px = exactPx(state);
        return px > 0 ? `size={${px}}` : null;
      },
    },
    {
      id: "tone",
      label: "tone — the chip the label, icon, initial and glyph are painted on",
      group: "chip",
      kind: "custom",
      prop: "tone",
      default: "neutral",
      render: ({ state, set }) =>
        swatches(String(state.tone ?? "neutral"), (next) => set("tone", next)),
      emit: (value, _state, h) =>
        String(value) === "neutral" ? null : `tone=${h.lit(value)}`,
    },
    {
      id: "shape",
      label: "shape",
      group: "box",
      kind: "choice",
      prop: "shape",
      default: "circle",
      options: SHAPE_OPTIONS,
      control: "segments",
    },
    {
      id: "variant",
      label: "variant — the deprecated spelling of shape",
      group: "box",
      kind: "choice",
      prop: "variant",
      default: "",
      options: VARIANT_OPTIONS,
      // Left at “Not passed” it is the prop the component never sees; set
      // alongside `shape` it loses, which is the point of offering it.
      emit: (value, _state, h) =>
        String(value ?? "").length === 0 ? null : `variant=${h.lit(value)}`,
    },
    {
      id: "label",
      label: "label — text drawn on the chip",
      group: "inside",
      kind: "text",
      prop: "label",
      default: "",
      placeholder: "AR",
    },
    {
      id: "icon",
      label: "icon — a registry name, or your own element",
      group: "inside",
      kind: "choice",
      prop: "icon",
      default: "none",
      options: ICON_OPTIONS,
      // "None" is the playground’s word for not passing the prop at all.
      emit: (value, state, h) => {
        const picked = iconOf(state);
        if (picked === undefined) return null;
        if (typeof picked !== "string") {
          return `icon={${h.jsx(picked, { names: FIXTURE_NAMES })}}`;
        }
        return `icon=${h.lit(String(value))}`;
      },
    },
    {
      id: "onClick",
      label: "onClick — the avatar becomes a real button",
      group: "interaction",
      kind: "toggle",
      prop: "onClick",
      default: false,
      emit: (value) =>
        value === true ? "onClick={() => setProfileOpen(true)}" : null,
    },
    {
      id: "disabled",
      label: "disabled — only a button can be inert",
      group: "interaction",
      kind: "toggle",
      prop: "disabled",
      default: false,
      // Without a handler there is no button to disable: the prop is taken out
      // of the spread and lands nowhere, so offering the switch would be a lie.
      when: showsDisabled,
    },
    {
      id: "picture",
      label: "image — what the picture slot is handed",
      group: "who",
      kind: "choice",
      prop: "image",
      default: "user",
      options: PICTURE_OPTIONS,
      // Four spellings of one prop, including the empty string: it is a value,
      // so it is the one option that keeps `user.avatarUrl` from ever being read.
      emit: (_value, state, h) => {
        const image = imageOf(state);
        if (image === undefined) return null;
        if (image === PORTRAIT) return "image={PORTRAIT}";
        if (image === BROKEN) return "image={BROKEN}";
        return `image=${h.lit(image)}`;
      },
    },
    {
      id: "template",
      label: "children — the template slot, inside and all",
      group: "inside",
      kind: "toggle",
      prop: null,
      default: false,
      // Children are markup, not an attribute: `userAvatarCode` prints them.
      emit: () => null,
    },
    {
      id: "className",
      label: "className — added to the wrapper",
      group: "standard",
      kind: "text",
      prop: "className",
      default: "",
      placeholder: "ring-1 ring-black/10",
    },
    {
      id: "ariaLabel",
      label: "aria-label — the name, if you would rather name it yourself",
      group: "standard",
      kind: "text",
      prop: "aria-label",
      default: "",
      placeholder: "Profile of Ada Lovelace",
    },
    {
      id: "title",
      label: "title — the tooltip, which otherwise repeats the name",
      group: "standard",
      kind: "text",
      prop: "title",
      default: "",
      placeholder: "Open Ada’s profile",
    },
  ],
};

/** Does the printed demo need the portrait `const`? */
const usesPortrait = (state: Parameters<typeof userOf>[0]): boolean =>
  userOf(state)?.avatarUrl === PORTRAIT || imageOf(state) === PORTRAIT;

/**
 * The Code view. A clickable avatar needs somewhere for its click to go, so the
 * demo prints the `useState` the pattern requires; a templated one needs its
 * children, so the tag is built around the element the stage mounted.
 */
export const userAvatarCode = ({ state, h }: PlaygroundCodeContext): string => {
  const lines: string[] = ['import { UserAvatar } from "@cjlapao/ui-kit";'];
  if (isClickable(state)) lines.push('import { useState } from "react";');
  // Before `USER`, which points at it: two module-level consts, and the one that
  // is read first has to be declared first.
  if (usesPortrait(state)) lines.push("", `const PORTRAIT = ${h.lit(PORTRAIT)};`);
  lines.push("", h.decl("user"));

  const children = flag(state, "template")
    ? h.jsx(templateOf(state), { names: FIXTURE_NAMES })
    : undefined;
  const tag = h.element("UserAvatar", h.props(), 0, children);

  const body = [
    "export default function Demo() {",
    ...(isClickable(state)
      ? ["  const [profileOpen, setProfileOpen] = useState(false);", ""]
      : []),
    "  return (",
    h.indent(tag, 2),
    "  );",
    "}",
  ].join("\n");

  return `${lines.join("\n")}\n\n${body}\n`;
};
