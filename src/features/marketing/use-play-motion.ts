"use client";

import { useLayoutEffect, useState } from "react";

/** True only after mount when the user has not asked for reduced motion. */
export function usePlayMotion() {
  const [play, setPlay] = useState(false);

  useLayoutEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPlay(!media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return play;
}
