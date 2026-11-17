"use client";

import { Search } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cx } from "@/components/ui/cx";
import { fieldLabelClass } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function Toolbar({
  searchId,
  search,
  onSearch,
  searchLabel = "Search",
  searchPlaceholder,
  quietSearch = false,
  children,
  trailing,
  onClear,
}: {
  searchId: string;
  search: string;
  onSearch: (value: string) => void;
  searchLabel?: string;
  searchPlaceholder?: string;
  quietSearch?: boolean;
  children?: ReactNode;
  trailing?: ReactNode;
  onClear?: () => void;
}) {
  const clear = onClear ? (
    <Button type="button" variant="ghost" onClick={onClear}>
      Clear filters
    </Button>
  ) : null;

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
      <div
        className={cx(
          "flex w-full max-w-sm flex-col gap-1.5",
          trailing ? "sm:w-auto sm:min-w-48 sm:flex-1" : false,
        )}
      >
        <Label htmlFor={searchId} className={fieldLabelClass}>
          {searchLabel}
        </Label>
        <div className="relative">
          <Search
            aria-hidden="true"
            className={cx(
              "pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2",
              quietSearch ? "text-text-subtle/60" : "text-text-subtle",
            )}
            strokeWidth={1.75}
          />
          <Input
            id={searchId}
            type="search"
            value={search}
            placeholder={searchPlaceholder}
            placeholderTone={quietSearch ? "quiet" : "default"}
            autoComplete="off"
            className="pl-9"
            onChange={(event) => onSearch(event.target.value)}
          />
        </div>
      </div>
      {children}
      {trailing ? (
        <div className="flex items-center justify-end gap-2 sm:ml-auto">
          {clear}
          {trailing}
        </div>
      ) : (
        clear
      )}
    </div>
  );
}
