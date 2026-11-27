import React from "react";
import type { UserAvatarUser } from "@cjlapao/ui-kit";
import type { PlaygroundState } from "../../shared/playground/schema";

/**
 * The one person object, portrait and broken link the preview mounts and the
 * Code view prints.
 *
 * Everything the avatar can draw comes from here, so the snippet is a
 * transcription of the specimen rather than a story about it: the four people
 * below are the whole `user` prop, the two URLs are the whole `image` prop, and
 * `GlyphMark` is the element the `icon` prop is handed.
 */

/** An offline-safe portrait: a data URI, so no CDN and no flaky network. */
export const PORTRAIT =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64'><rect width='64' height='64' fill='#6366f1'/><circle cx='32' cy='24' r='12' fill='#fff'/><ellipse cx='32' cy='62' rx='20' ry='14' fill='#fff'/></svg>",
  );

/** A URL that cannot resolve, for the branch that recovers from a failed load. */
export const BROKEN = "https://example.invalid/avatar-missing.png";

/**
 * The people, each stripped one step further so the fallback chain has
 * something to fall through: a full record, then a handle, then an e-mail,
 * then nobody at all.
 */
const PEOPLE: Record<string, UserAvatarUser | null> = {
  named: {
    name: "Ada Lovelace",
    username: "ada",
    email: "ada@analytical.io",
    avatarUrl: PORTRAIT,
  },
  handle: { username: "ghopper", email: "grace@navy.mil" },
  mail: { email: "katherine@nasa.gov" },
  none: null,
};

export const PERSON_IDS = ["named", "handle", "mail", "none"] as const;

/** The `user` the specimen mounts, exactly as the reader picked it. */
export const userOf = (state: PlaygroundState): UserAvatarUser | null => {
  const picked = String(state.person ?? "named");
  // `null` is one of the people, so the lookup may not fall through it: a
  // `??` here would turn “Nobody” back into Ada.
  return Object.prototype.hasOwnProperty.call(PEOPLE, picked)
    ? PEOPLE[picked]
    : PEOPLE.named;
};

/**
 * The `image` prop — kept separate from `user.avatarUrl` because the two are
 * different props and the component reads them in its own order. The empty
 * string is a real option, not a placeholder: it is a value, so it stops the
 * other one from ever being read.
 */
export const imageOf = (state: PlaygroundState): string | undefined => {
  switch (String(state.picture ?? "user")) {
    case "portrait":
      return PORTRAIT;
    case "broken":
      return BROKEN;
    case "empty":
      return "";
    default:
      return undefined;
  }
};

/** The name that has to survive the trim — the readout says what the avatar chose. */
export const identifierOf = (state: PlaygroundState): string | undefined => {
  const user = userOf(state);
  return user?.name || user?.username || user?.email || undefined;
};

/** An element, not a registry name: `icon` takes either. */
export const GlyphMark: React.FC<{ className?: string }> = ({ className }) => (
  <svg viewBox="0 0 16 16" className={className} aria-hidden="true">
    <path
      d="M8 1.5 9.9 5.9l4.6.4-3.5 3 1.1 4.5L8 11.4l-4.1 2.4 1.1-4.5-3.5-3 4.6-.4z"
      fill="currentColor"
    />
  </svg>
);

/** The `icon` prop: a registry name, an element, or nothing at all. */
export const iconOf = (state: PlaygroundState): string | React.ReactElement | undefined => {
  const picked = String(state.icon ?? "none");
  if (picked === "none") return undefined;
  if (picked === "element") return <GlyphMark />;
  return picked;
};

/** The `children` that replace the inside wholesale — and nothing when off. */
export const templateOf = (state: PlaygroundState): React.ReactNode =>
  state.template === true ? (
    <span className="text-lg" aria-hidden="true">
      🎨
    </span>
  ) : undefined;

/** Names the Code view needs to print the fixture’s JSX. */
export const FIXTURE_NAMES: Record<string, unknown> = { GlyphMark };
