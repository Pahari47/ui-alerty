"use client";

import type { ReactNode } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function SectionTabs({
  label,
  value,
  onValueChange,
  tabs,
  children,
}: {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  tabs: ReadonlyArray<{ value: string; label: string }>;
  children?: ReactNode;
}) {
  return (
    <Tabs value={value} onValueChange={onValueChange}>
      <TabsList variant="line" aria-label={label} className="h-auto w-full justify-start gap-0 bg-transparent p-0">
        {tabs.map((tab) => (
          <TabsTrigger
            key={tab.value}
            value={tab.value}
            className="h-11 flex-none rounded-none border-b-2 border-transparent px-3 text-sm font-medium text-text-muted shadow-none after:hidden hover:text-text data-active:border-accent data-active:bg-transparent data-active:text-accent data-active:shadow-none"
          >
            {tab.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {children ? <div className="mt-6">{children}</div> : null}
    </Tabs>
  );
}
