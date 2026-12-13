"use client";
import * as SwitchPrimitive from "@radix-ui/react-switch";
import { cn } from "@/lib/utils";

export function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn("relative h-5 w-9 shrink-0 cursor-pointer rounded-pill bg-ink-muted/40 transition-colors duration-fast",
        "data-[state=checked]:bg-accent disabled:cursor-not-allowed disabled:opacity-50", className)}
      {...props}>
      <SwitchPrimitive.Thumb className="block h-4 w-4 translate-x-0.5 rounded-pill bg-white shadow-sm transition-transform duration-base ease-out-expo data-[state=checked]:translate-x-[18px]" />
    </SwitchPrimitive.Root>
  );
}
