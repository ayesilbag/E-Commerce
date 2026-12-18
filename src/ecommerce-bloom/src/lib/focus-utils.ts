import type { FocusEvent } from "react";

/** Keeps viewport position when a fixed UI element receives focus. */
export function restoreScrollAfterFocus(_event: FocusEvent<HTMLElement>) {
  const scrollY = window.scrollY;
  const scrollX = window.scrollX;

  requestAnimationFrame(() => {
    if (window.scrollY !== scrollY || window.scrollX !== scrollX) {
      window.scrollTo({ top: scrollY, left: scrollX, behavior: "instant" });
    }
  });
}

/** Radix dialog/sheet: avoid focus jumping to fixed bottom controls. */
export function preventAutoFocusScroll(event: Event) {
  event.preventDefault();
}
