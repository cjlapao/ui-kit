import { useEffect } from "react";

/**
 * Pin the page behind an open bottom sheet.
 *
 * A sheet's scrim swallows the tap that dismisses it, but on a phone a swipe
 * that *begins* on the scrim still scrolls the document underneath, and the
 * sheet rides away with it. Locking the body while the sheet is open is what
 * makes the sheet feel like the only thing on screen.
 *
 * The lock is reference-free by design — only one sheet is ever open at a
 * time, and a picker's popup unmounts on close — so no counting is needed;
 * `overflow` is restored to whatever it was, which for a page that scrolls
 * itself is the empty string.
 */
export function useSheetScrollLock(active: boolean): void {
  useEffect(() => {
    if (!active || typeof document === "undefined") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [active]);
}
