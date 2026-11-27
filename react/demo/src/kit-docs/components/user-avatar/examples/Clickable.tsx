import { useState } from "react";
import { UserAvatar } from "@cjlapao/ui-kit";

/**
 * The keyboard story this component has is one prop deep: `onClick` is what
 * makes the wrapper a native `<button>`, so `Tab` reaches it and `Enter` /
 * `Space` press it. A plain avatar is `role="img"` content and stays out of the
 * tab order — a list of people is not a list of buttons — and a disabled one is
 * dimmed and inert rather than a div the mouse can still poke.
 */
export default function Clickable() {
  const [opened, setOpened] = useState<string | null>(null);

  return (
    <div className="flex flex-wrap items-center gap-6">
      <UserAvatar
        size="lg"
        tone="indigo"
        user={{ name: "Ada Lovelace" }}
        onClick={() => setOpened("Ada Lovelace")}
      />
      <UserAvatar
        size="lg"
        tone="sky"
        user={{ username: "ghopper" }}
        onClick={() => setOpened("grace")}
        disabled
      />
      <UserAvatar size="lg" user={{ name: "Katherine Johnson" }} />
      <p
        aria-live="polite"
        className="text-sm text-neutral-600 dark:text-neutral-300"
      >
        {opened
          ? `Opened ${opened}’s profile.`
          : "Nothing opened yet — the first two are buttons, the third is content."}
      </p>
    </div>
  );
}
