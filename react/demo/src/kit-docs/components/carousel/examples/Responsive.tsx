import { Carousel } from "@cjlapao/ui-kit";

const GALLERIES = [
  "Coastal erosion, 2019",
  "Harbour cranes, 1974",
  "Salt flats at dusk",
  "Night ferry, deck four",
  "Dune grass after the storm",
  "Lighthouse keeper's log",
];

/**
 * One option per breakpoint, and the component sorts them ascending before it
 * looks: the first option whose `breakpoint` is at least the window width wins, so
 * the widest option has to be listed last for it to ever apply on a wide screen.
 * The resize listener is attached only while this array is non-empty, and a server
 * render sees a width of zero — which matches the smallest breakpoint you gave.
 */
export const Responsive = () => (
  <Carousel
    items={GALLERIES}
    numVisible={1}
    gap={16}
    responsiveOptions={[
      { breakpoint: 640, numVisible: 1, numScroll: 1 },
      { breakpoint: 1024, numVisible: 2, numScroll: 2 },
      { breakpoint: 1536, numVisible: 3, numScroll: 3 },
    ]}
    renderItem={(gallery) => (
      <figure className="rounded-xl bg-neutral-100 p-4 dark:bg-neutral-800">
        <figcaption className="text-sm text-neutral-700 dark:text-neutral-200">
          {gallery}
        </figcaption>
        <p className="mt-1 text-xs text-neutral-400">Silver gelatin print</p>
      </figure>
    )}
  />
);

export default Responsive;
