import { cn } from "@/utils/cn";

/** Grey placeholder block shown while saved data loads. */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-2xl bg-zinc-200/60", className)} />;
}
