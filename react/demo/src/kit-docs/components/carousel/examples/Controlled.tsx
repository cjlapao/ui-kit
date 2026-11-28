import { useState } from "react";
import { Carousel } from "@cjlapao/ui-kit";

const CHAPTERS = [
  "Opening the box",
  "Charging the dock",
  "Pairing the first device",
  "Installing the update",
  "Signing in offline",
];

/**
 * The app owns the page here, so the carousel's own wrap animation never runs:
 * both clone re-anchors sit behind an `if (!isControlled)` guard. `onPageChange`
 * still fires in this mode, which is the only way the app learns what a dot click
 * or a swipe just did — and the reason the buttons below read from `page` rather
 * than from a counter of their own.
 */
export const Controlled = () => {
  const [page, setPage] = useState(0);

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {CHAPTERS.map((chapter, index) => (
          <button
            key={chapter}
            type="button"
            onClick={() => setPage(index)}
            aria-pressed={index === page}
            className="rounded-md border border-neutral-300 px-2 py-1 text-xs text-neutral-700 aria-pressed:bg-neutral-900 aria-pressed:text-white dark:border-neutral-600 dark:text-neutral-200 dark:aria-pressed:bg-neutral-100 dark:aria-pressed:text-neutral-900"
          >
            {chapter}
          </button>
        ))}
      </div>

      <Carousel
        items={CHAPTERS}
        page={page}
        onPageChange={(next) => setPage(next)}
        ariaLabel="Setup chapters"
        renderItem={(chapter, index) => (
          <div className="rounded-xl bg-neutral-100 p-6 text-sm text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
            <p className="text-xs uppercase tracking-widest text-neutral-400">
              Step {index + 1}
            </p>
            <p className="mt-1">{chapter}</p>
          </div>
        )}
      />

      <p className="text-xs text-neutral-500">
        Showing step {page + 1} of {CHAPTERS.length}, because the app was told.
      </p>
    </div>
  );
};

export default Controlled;
