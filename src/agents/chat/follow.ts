import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";

const NEAR = "0px 0px 80px";
const MOVED_PX = 4;

function scrollerOf(mark: HTMLElement | null) {
  return mark?.closest(".talk-body") ?? null;
}

// A new question goes to the end of the conversation. An answer that grows only takes along
// whoever is already there, so nobody loses the place while reading.
export function useFollow(count: number, grown: string) {
  const end = useRef<HTMLDivElement>(null);
  const near = useRef(true);
  // Where the page left the conversation. Above it, the person has moved since.
  const reached = useRef(0);
  const [place, setPlace] = useState({ near: true, seen: grown });

  function jump() {
    near.current = true;
    end.current?.scrollIntoView({ block: "end" });
    reached.current = scrollerOf(end.current)?.scrollTop ?? 0;
  }

  const look = useEffectEvent((entry: IntersectionObserverEntry | undefined) => {
    near.current = entry?.isIntersecting ?? true;
    setPlace({ near: near.current, seen: grown });
  });
  useEffect(() => {
    const mark = end.current;
    const root = scrollerOf(mark);
    if (mark === null || root === null) {
      return undefined;
    }

    const observer = new IntersectionObserver((entries) => look(entries.at(-1)), {
      root,
      rootMargin: NEAR,
    });
    observer.observe(mark);

    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => jump(), [count]);
  useLayoutEffect(() => {
    const moved = (scrollerOf(end.current)?.scrollTop ?? 0) < reached.current - MOVED_PX;
    if (near.current && !moved) {
      jump();
    }
  }, [grown]);

  return { end, away: !place.near && place.seen !== grown, jump };
}
