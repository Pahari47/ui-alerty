"use client";

import { useState } from "react";
import { Blip, type BlipMood } from "@/components/ui/blip";
import { Button } from "@/components/ui/button";

export function BlipEmpty({
  title,
  cta,
  mood,
}: {
  title: string;
  cta: { label: string; onClick: () => void };
  mood: Extract<BlipMood, "bored" | "flatlined">;
}) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const shown: BlipMood = hovered || focused ? "perked" : mood;

  return (
    <div className="flex flex-col items-center gap-6 px-4 py-16 text-center">
      <Blip mood={shown} />
      <p className="max-w-[40ch] text-balance text-base font-normal leading-6 text-text">{title}</p>
      <Button
        type="button"
        onClick={cta.onClick}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      >
        {cta.label}
      </Button>
    </div>
  );
}
