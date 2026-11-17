"use client";

import { MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { IconButton } from "@/components/ui/icon-button";

export type RowAction = {
  label: string;
  onSelect: () => void;
  destructive?: boolean;
  disabled?: boolean;
  overflow?: boolean;
};

export function RowActions({
  actions,
  menuLabel = "More actions",
}: {
  actions: RowAction[];
  menuLabel?: string;
}) {
  const marked = actions.some((action) => action.overflow);
  const inline = marked ? actions.filter((action) => !action.overflow) : actions.length > 2 ? actions.slice(0, 1) : actions;
  const menu = marked ? actions.filter((action) => action.overflow) : actions.length > 2 ? actions.slice(1) : [];

  return (
    <div className="flex flex-wrap items-center gap-2">
      {inline.map((action) => (
        <Button
          key={action.label}
          type="button"
          variant={action.destructive ? "destructive" : "secondary"}
          disabled={action.disabled}
          onClick={action.onSelect}
        >
          {action.label}
        </Button>
      ))}
      {menu.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <IconButton label={menuLabel}>
              <MoreHorizontal aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </IconButton>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-44 border border-border bg-surface shadow-md">
            {menu.map((action) => (
              <DropdownMenuItem
                key={action.label}
                variant={action.destructive ? "destructive" : "default"}
                disabled={action.disabled}
                className="min-h-9 cursor-pointer"
                onSelect={action.onSelect}
              >
                {action.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </div>
  );
}
