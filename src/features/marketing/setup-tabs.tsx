"use client";

import { useState } from "react";
import { CodeBlock } from "@/components/ui/code-block";

export function SetupTabs({
  snippets,
}: {
  snippets: { id: string; label: string; code: string }[];
}) {
  const [active, setActive] = useState(0);
  const current = snippets[active] ?? snippets[0];

  function selectTab(index: number) {
    const next = (index + snippets.length) % snippets.length;
    setActive(next);
    document.getElementById(`setup-tab-${snippets[next].id}`)?.focus();
  }

  return (
    <div className="min-w-0">
      <div role="tablist" aria-label="Ping commands" className="flex border-b border-border">
        {snippets.map((snippet, index) => {
          const selected = index === active;
          return (
            <button
              key={snippet.id}
              type="button"
              role="tab"
              id={`setup-tab-${snippet.id}`}
              aria-selected={selected}
              aria-controls="setup-snippet"
              tabIndex={selected ? 0 : -1}
              className={`min-h-11 border-b-2 px-3 text-sm font-medium transition-colors duration-150 sm:min-h-9 ${
                selected
                  ? "border-accent text-text"
                  : "border-transparent text-text-muted hover:text-text"
              }`}
              onClick={() => setActive(index)}
              onKeyDown={(event) => {
                if (event.key === "ArrowRight") {
                  event.preventDefault();
                  selectTab(index + 1);
                } else if (event.key === "ArrowLeft") {
                  event.preventDefault();
                  selectTab(index - 1);
                }
              }}
            >
              {snippet.label}
            </button>
          );
        })}
      </div>
      <div
        id="setup-snippet"
        role="tabpanel"
        aria-labelledby={`setup-tab-${current.id}`}
        className="pt-4"
      >
        <CodeBlock
          key={current.id}
          label={current.label}
          code={current.code}
          note="Send a POST when the job finishes."
          wrap
        />
      </div>
    </div>
  );
}
