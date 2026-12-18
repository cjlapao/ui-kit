import { useEffect, useState } from "react";

/**
 * Can anything on this device hover?
 *
 * `group-hover` is a affordance a thumb cannot perform, and a component that
 * hides something behind it has no way to tell that it is now invisible. Three
 * places in the kit need to ask the question — `SpeedDial`'s `circle` fan
 * reveals its item labels on the open state instead, `ExpandableButton` does
 * the same for its reserved-focus paint, and `SidePanel` wears its resize
 * bar's hover rung at rest — so it is asked once, here.
 *
 * It starts `true` and is corrected in an effect: the first paint keeps the
 * desktop class list (which is what the byte-identical tests pin, and what
 * server markup renders), and a `change` listener covers the mouse that gets
 * unplugged. A missing `matchMedia` — jsdom, an old WebView — leaves it `true`.
 *
 * Which is why a media query is only ever the *polishing* half of a mobile
 * fix, never the only half: a device that is never asked, or an engine that
 * cannot answer, keeps the desktop look. Anything that must hold on a phone
 * needs a prop or a rung the host can pin, and the query merely makes the
 * default right. `SpeedDial` documents that split, and its format rung is the
 * dependable half there.
 */
export function useCanHover(): boolean {
  const [canHover, setCanHover] = useState(true);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return undefined;
    const query = window.matchMedia("(hover: none)");
    const report = () => setCanHover(!query.matches);
    report();
    query.addEventListener?.("change", report);
    return () => query.removeEventListener?.("change", report);
  }, []);
  return canHover;
}
