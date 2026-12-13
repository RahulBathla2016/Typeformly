"use client";
import * as DM from "@radix-ui/react-dropdown-menu";
import * as P from "@radix-ui/react-popover";
import { cn } from "@/lib/utils";

const panel = "z-50 rounded-card border border-border bg-bg p-1 shadow-md origin-[var(--radix-popper-transform-origin)] " +
  "data-[state=open]:animate-pop-in data-[state=closed]:animate-pop-out";

export const DropdownMenu = DM.Root;
export const DropdownMenuTrigger = DM.Trigger;
export const DropdownMenuSeparator = () => <DM.Separator className="my-1 h-px bg-border" />;

export function DropdownMenuContent({ className, sideOffset = 6, align = "end", ...p }: DM.DropdownMenuContentProps) {
  return <DM.Portal><DM.Content sideOffset={sideOffset} align={align} className={cn(panel, "min-w-[180px]", className)} {...p} /></DM.Portal>;
}

export function DropdownMenuItem({ danger, className, ...p }: DM.DropdownMenuItemProps & { danger?: boolean }) {
  return (
    <DM.Item className={cn("flex cursor-pointer select-none items-center gap-2 rounded-control px-2.5 py-1.5 outline-none transition-colors",
      "data-[highlighted]:bg-bg-hover", danger ? "text-danger" : "text-ink", className)} {...p} />
  );
}

export const Popover = P.Root;
export const PopoverTrigger = P.Trigger;
export function PopoverContent({ className, sideOffset = 8, ...p }: P.PopoverContentProps) {
  return <P.Portal><P.Content sideOffset={sideOffset} className={cn(panel, "p-2", className)} {...p} /></P.Portal>;
}
