"use client";

import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { fieldLabelClass } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function Toolbar({
  searchId,
  search,
  onSearch,
  searchLabel = "Search",
  searchPlaceholder,
  children,
  onClear,
}: {
  searchId: string;
  search: string;
  onSearch: (value: string) => void;
  searchLabel?: string;
  searchPlaceholder?: string;
  children?: ReactNode;
  onClear?: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <div className="flex w-full max-w-sm flex-col gap-1.5">
        <Label htmlFor={searchId} className={fieldLabelClass}>
          {searchLabel}
        </Label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-subtle"
            strokeWidth={1.75}
          />
          <Input
            id={searchId}
            type="search"
            value={search}
            placeholder={searchPlaceholder}
            autoComplete="off"
            className="pl-9"
            onChange={(event) => onSearch(event.target.value)}
          />
        </div>
      </div>
      {children}
      {onClear ? (
        <Button type="button" variant="ghost" onClick={onClear}>
          Clear filters
        </Button>
      ) : null}
    </div>
  );
}
