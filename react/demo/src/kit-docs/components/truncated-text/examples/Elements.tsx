import { TruncatedText } from "@cjlapao/ui-kit";

const CELL = "Quarterly infrastructure spend — eu-central-1, all reserved instances included";

/**
 * The component writes the same classes and the same attributes onto whichever
 * tag the page asked for, so the choice of `as` is a markup question rather than
 * a behaviour one. The utility that does the clipping relies on `overflow:
 * hidden`, which the CSS box model applies to boxes rather than to runs of
 * inline text: a `span` sitting inside a paragraph keeps the classes and gets the
 * `inline-block` from `className`, which is the page finishing the job — and it
 * drops the wrapper, because the `min-w-0` div the component would otherwise add
 * cannot sit inside a `<p>` any more than a block can.
 */
export default function Elements() {
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
        <TruncatedText text={`${CELL} — as a div`} delay={300} />
      </div>

      <div className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
        <TruncatedText text={`${CELL} — as a paragraph`} as="p" delay={300} />
      </div>

      <p className="rounded-lg border border-neutral-200 p-3 text-sm dark:border-neutral-700">
        <span className="mr-2 text-neutral-500 dark:text-neutral-400">as a span, in a sentence:</span>
        <TruncatedText
          text={CELL}
          as="span"
          delay={300}
          noWrapper
          className="inline-block max-w-[22rem] align-bottom"
        />
      </p>
    </div>
  );
}
