import { TruncatedText } from "@cjlapao/ui-kit";

const FILE =
  "releases/2026.03.14/build-8841-linux-x86_64-gnu.tar.zst — the artifact the reader is about to download";

/**
 * The `min-w-0` div the component adds by default is not decoration: it is what
 * lets a flex child give up room to its siblings instead of pushing them out of
 * the row. `noWrapper` takes it away for pages that would rather do that sizing
 * themselves — which means saying `min-w-0 flex-1` in `className`, or watching
 * the row overflow, as the middle one below does.
 */
export default function Wrapper() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3 rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Wrapper on
        </span>
        <TruncatedText text={FILE} delay={300} />
        <span className="shrink-0 text-xs text-neutral-500 dark:text-neutral-400">41 MB</span>
      </div>

      <div className="flex items-center gap-3 overflow-x-auto rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Wrapper off
        </span>
        <TruncatedText text={FILE} delay={300} noWrapper />
        <span className="shrink-0 text-xs text-neutral-500 dark:text-neutral-400">41 MB</span>
      </div>

      <div className="flex items-center gap-3 rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
        <span className="shrink-0 text-[10px] font-semibold uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
          Done by hand
        </span>
        <TruncatedText
          text={FILE}
          delay={300}
          noWrapper
          className="min-w-0 flex-1"
        />
        <span className="shrink-0 text-xs text-neutral-500 dark:text-neutral-400">41 MB</span>
      </div>
    </div>
  );
}
