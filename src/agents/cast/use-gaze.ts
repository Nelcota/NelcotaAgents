import { type RefObject, useEffect } from "react";

const REACH = 1.2;
const TRAVEL = 2.6;

// The eyes follow the mouse with a style on one element, without rendering React again.
export function useGaze(eyes: RefObject<HTMLElement | null>, active: boolean) {
  useEffect(() => {
    const element = eyes.current;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (element === null || !active) {
      return;
    }

    let frame = 0;

    function follow(event: PointerEvent) {
      if (event.pointerType !== "mouse" || calm.matches) {
        return;
      }

      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const box = element?.parentElement?.getBoundingClientRect();
        if (element === null || box === undefined || box.width === 0) {
          return;
        }

        const x = event.clientX - box.left - box.width / 2;
        const y = event.clientY - box.top - box.height * 0.45;
        const distance = Math.max(1, Math.hypot(x, y));
        const share = (Math.min(1, distance / (box.width * REACH)) * TRAVEL) / distance;
        element.style.translate = `${x * share}% ${y * share}%`;
      });
    }

    window.addEventListener("pointermove", follow, { passive: true });

    return () => {
      window.removeEventListener("pointermove", follow);
      cancelAnimationFrame(frame);
      element.style.translate = "";
    };
  }, [eyes, active]);
}
