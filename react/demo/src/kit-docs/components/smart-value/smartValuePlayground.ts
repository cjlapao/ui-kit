/**
 * The Smart Value playground: one declaration of the component's options, which
 * produces the controls column, the props the stage renders and the source the
 * Code view prints.
 *
 * `SmartValue` has nine props, and five of them are barely visible: what the
 * reader is actually looking at is decided by what the *app* declares. So the
 * column is mostly the app — the group, its tone, which definitions it offers,
 * and whether the page hands a resolver of its own. Each of those is a real
 * prop in the printed snippet, and each one moves a badge between emerald,
 * violet, amber and rose.
 */
import type {
  PlaygroundCodeContext,
  PlaygroundConfig,
  PlaygroundDataSource,
  PlaygroundField,
  PlaygroundGroup,
  PlaygroundState,
} from "../../shared/playground";
import type { SmartValueProps } from "@cjlapao/ui-kit";
import {
  CALLER_VALUE,
  GROUP_ID,
  GROUP_LABEL,
  SEEDS,
  VALUE_TEXT,
  type ResolverState,
} from "./smartValueFixture";

/* ------------------------------------------------------------- predicates */

const on = (state: PlaygroundState, id: string): boolean => state[id] === true;

const str = (state: PlaygroundState, id: string, fallback: string): string => {
  const value = state[id];
  return typeof value === "string" && value.length > 0 ? value : fallback;
};

/**
 * A string field that is allowed to be empty: `""` is a value the component has
 * an answer for — it returns a span holding nothing — so it may not collapse
 * back to the default the way a blank choice would.
 */
const textOf = (state: PlaygroundState, id: string, fallback: string): string =>
  typeof state[id] === "string" ? (state[id] as string) : fallback;

/** Whether the app is declaring anything at all. */
export const declaresGroups = (state: PlaygroundState): boolean => on(state, "groupsOn");

/** Whether the page is answering for the kit. */
export const hasResolver = (state: PlaygroundState): boolean =>
  on(state, "customResolve");

/* --------------------------------------------------------------- controls */

export const GROUPS: PlaygroundGroup[] = [
  { id: "value", title: "The string", defaultOpen: true },
  { id: "declare", title: "What the app declares", defaultOpen: true },
  { id: "resolver", title: "The caller's resolver", defaultOpen: false },
  { id: "open", title: "How it opens", defaultOpen: true },
];

export const FIELDS: PlaygroundField[] = [
  {
    id: "value",
    label: "Value",
    group: "value",
    kind: "text",
    default: VALUE_TEXT,
    prop: "value",
    alwaysEmit: true,
    multiline: true,
  },
  {
    id: "groupsOn",
    label: "Pass the group",
    group: "declare",
    kind: "toggle",
    default: true,
    prop: null,
  },
  {
    id: "groupTone",
    label: "Group tone",
    group: "declare",
    kind: "choice",
    default: "violet",
    prop: null,
    control: "select",
    options: [
      { label: "Violet", value: "violet" },
      { label: "Blue", value: "blue" },
      { label: "Emerald", value: "emerald" },
      { label: "Amber", value: "amber" },
      { label: "Rose", value: "rose" },
    ],
    when: (state) => declaresGroups(state),
  },
  { id: "hasRegion", label: "Declare REGION", group: "declare", kind: "toggle", default: true, prop: null },
  { id: "hasEmpty", label: "Declare EMPTY with an empty value", group: "declare", kind: "toggle", default: true, prop: null },
  { id: "hasSecret", label: "Declare SECRET as secret", group: "declare", kind: "toggle", default: true, prop: null },
  { id: "hasBoot", label: "Declare BOOT as a runtime value", group: "declare", kind: "toggle", default: true, prop: null },
  {
    id: "wrongCase",
    label: "Declare it as Timeout, not TIMEOUT",
    group: "declare",
    kind: "toggle",
    default: true,
    prop: null,
  },
  {
    id: "customResolve",
    label: "Hand SmartValue a resolve of your own",
    group: "resolver",
    kind: "toggle",
    default: false,
    prop: null,
  },
  {
    id: "resolveState",
    label: "What it answers",
    group: "resolver",
    kind: "choice",
    default: "runtime",
    prop: null,
    control: "segments",
    options: [
      { label: "resolved", value: "resolved" },
      { label: "runtime", value: "runtime" },
      { label: "missing", value: "missing" },
    ],
    when: (state) => hasResolver(state),
  },
  {
    id: "defaultViewMode",
    label: "Opens showing",
    group: "open",
    kind: "choice",
    default: "token",
    prop: "defaultViewMode",
    control: "segments",
    options: [
      { label: "The tokens", value: "token" },
      { label: "The values", value: "value" },
    ],
  },
  {
    id: "flagMissing",
    label: "Mark unresolvable tokens",
    group: "open",
    kind: "toggle",
    default: true,
    docDefault: true,
    prop: "flagMissing",
  },
  {
    id: "tone",
    label: "Eye colour",
    group: "open",
    kind: "choice",
    default: "blue",
    prop: "tone",
    control: "select",
    options: [
      { label: "Blue", value: "blue" },
      { label: "Violet", value: "violet" },
      { label: "Emerald", value: "emerald" },
      { label: "Amber", value: "amber" },
      { label: "Rose", value: "rose" },
    ],
  },
  {
    id: "alwaysShowToggle",
    label: "Keep the eye visible",
    group: "open",
    kind: "toggle",
    default: false,
    prop: "alwaysShowToggle",
  },
];

/* --------------------------------------------------------------- the data */

/** The group the app declares, from the levers that decide what is in it. */
export function groupsOf(state: PlaygroundState): unknown[] {
  const include = (id: string, key: keyof typeof SEEDS): unknown[] =>
    state[id] === true ? [SEEDS[key]] : [];
  const variables: unknown[] = [
    ...include("hasRegion", "REGION"),
    ...include("hasEmpty", "EMPTY"),
    ...include("hasSecret", "SECRET"),
    ...include("hasBoot", "BOOT"),
    ...include("wrongCase", "TIMEOUT"),
  ];
  return [
    {
      id: GROUP_ID,
      label: GROUP_LABEL,
      tone: str(state, "groupTone", "violet"),
      variables,
    },
  ];
}

/**
 * The answer the page's resolver gives for every token but REGION, in the
 * state's own words. `REGION` is answered separately, which is the whole
 * argument for `resolve`: one name on the page is a host name the kit cannot know.
 */
export function callerAnswer(state: PlaygroundState): { value: string; state: ResolverState } {
  const answer = str(state, "resolveState", "runtime") as ResolverState;
  if (answer === "resolved") return { value: CALLER_VALUE, state: "resolved" };
  if (answer === "missing") return { value: "", state: "missing" };
  return { value: "[BOOT]", state: "runtime" };
}

/** The one answer the page always gives itself. */
export const CALLER_REGION = { value: CALLER_VALUE, state: "resolved" } as const;

/** The function the snippet prints — a right-hand side, as `h.const` expects. */
export function resolverSource(state: PlaygroundState): string {
  const answer = callerAnswer(state);
  return `(variable) =>
  variable.name === "REGION"
    ? { value: ${JSON.stringify(CALLER_REGION.value)}, state: "resolved" }
    : { value: ${JSON.stringify(answer.value)}, state: ${JSON.stringify(answer.state)} }`;
}

/** The same function, mounted: built from the state, never from the printed text. */
export function resolverOf(
  state: PlaygroundState,
): (variable: { name: string }) => { value: string; state: ResolverState } {
  const answer = callerAnswer(state);
  return (variable) =>
    variable.name === "REGION"
      ? { value: CALLER_REGION.value, state: "resolved" }
      : { value: answer.value, state: answer.state };
}

export const DATA: PlaygroundDataSource[] = [
  {
    id: "groups",
    constName: "GROUPS",
    prop: "groups",
    label: "The variables the app offers",
    note: "the group's id is what a token's middle segment has to name",
    emit: "literal",
    value: (state) => groupsOf(state),
    when: (state) => declaresGroups(state),
  },
  {
    id: "resolve",
    constName: "resolve",
    prop: "resolve",
    label: "The page's own resolver",
    note: "the host's own name is the app's to know, which is why the kit guesses nothing",
    emit: "source",
    value: (state) => resolverOf(state),
    source: (state) => resolverSource(state),
    when: (state) => hasResolver(state),
  },
];

/* --------------------------------------------------------------- the code */

export function smartValueCode({ state, h }: PlaygroundCodeContext): string {
  const declarations: string[] = [];
  if (declaresGroups(state)) declarations.push(h.decl("groups"));
  if (hasResolver(state)) declarations.push(h.decl("resolve"));
  return h.snippet({
    imports: ["SmartValue"],
    decls: declarations,
    body: h.demo(h.element("SmartValue", h.props(), 0)),
  });
}

export const SMART_VALUE_CONFIG: PlaygroundConfig = {
  groups: GROUPS,
  fields: FIELDS,
  data: DATA,
};

/* ------------------------------------------------------------------ props */

/** The props for the stage, from the same fields the Code view prints. */
export function smartValuePropsOf(
  state: PlaygroundState,
  data: Record<string, unknown>,
): SmartValueProps {
  const props: Record<string, unknown> = {
    value: textOf(state, "value", VALUE_TEXT),
  };
  if (declaresGroups(state)) props.groups = data.groups;
  if (hasResolver(state)) props.resolve = data.resolve;

  const mode = str(state, "defaultViewMode", "token");
  if (mode !== "token") props.defaultViewMode = mode;

  if (state.flagMissing === false) props.flagMissing = false;

  const tone = str(state, "tone", "blue");
  if (tone !== "blue") props.tone = tone;

  if (on(state, "alwaysShowToggle")) props.alwaysShowToggle = true;

  return props as unknown as SmartValueProps;
}

/**
 * The value is `useState(defaultViewMode)`, so the prop is read once. Changing
 * the picker has to remount, or the stage would show one mode while the snippet
 * printed another.
 */
export function stageKeyOf(state: PlaygroundState): string {
  return `${String(state.value ?? "")}::${String(state.defaultViewMode ?? "token")}`;
}

/* ------------------------------------------------------------------- hint */

/**
 * One line under the controls about what the reader is looking at. Every branch
 * is a consequence of the state, not an invitation to believe a knob does more
 * than it does.
 */
export function smartValueHintFor(state: PlaygroundState): string {
  const value = textOf(state, "value", VALUE_TEXT);

  if (!/\{\{/.test(value)) {
    return (
      "That string holds no token, so the component returns before any badge exists: a " +
      "plain span with the className you gave it, no pills, no eye, and nothing to reveal " +
      "on hover. Type a {{var::app::REGION}} to get the rest of it back."
    );
  }
  if (!declaresGroups(state)) {
    return (
      "Nothing is passed to look the tokens up in, so nothing can be called unknown: " +
      "unknown is a group failing to have the name, and there is no group. Every badge " +
      "takes the fallback blue, and in value view every one of them reads empty rather " +
      "than not found — the rose colour and the dashed rim only appear inside a group."
    );
  }
  if (hasResolver(state)) {
    return (
      "REGION is answered by the page rather than the group, and everything else by the " +
      "answer you picked — so the values the group declares are no longer what the badges " +
      "print. The group still decides whether a token counts as unknown, and in token view " +
      "it still decides the colour."
    );
  }
  if (state.flagMissing === false) {
    return (
      "The unresolvable token keeps its rose pill but loses the dashed rim and the ! marker. " +
      "Its title still names it, which is the half a pointer can reach; the dashed rim was " +
      "the half a reader could see."
    );
  }
  if (state.wrongCase === false) {
    return (
      "The group declares Timeout while the token spells TIMEOUT, and the second match is " +
      "what finds it: exact key first, then case-insensitive, because a hand-typed token " +
      "with the wrong case is the common failure rather than an edge case."
    );
  }
  if (!on(state, "alwaysShowToggle")) {
    return (
      "The eye is at opacity-0 until the row is hovered or focused, so a screenshot of this " +
      "state shows a value with no control in it. The same reveal answers a keyboard: " +
      "group-focus-within sits beside group-hover in the class list."
    );
  }
  if (String(state.defaultViewMode ?? "token") === "value") {
    return (
      "Opened on the values, which is the prop — and only the prop, once: defaultViewMode " +
      "seeds a useState, so the picker remounts the value rather than re-rendering it, and " +
      "the eye is the switch a reader uses."
    );
  }
  return (
    "Token view colours each badge by the group it came from; value view colours it by how " +
    "it resolved — emerald for a value, violet for a runtime one, amber for declared-but-empty "
    + "and rose for a token no group has ever heard of."
  );
}
