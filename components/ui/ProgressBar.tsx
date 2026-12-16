import { cn } from "@/utils/cn";

export function ProgressBar({
  percent,
  label,
  barClassName = "bg-indigo-500",
  className,
}: {
  percent: number;
  /** Accessible name, e.g. "This week progress". */
  label: string;
  barClassName?: string;
  className?: string;
}) {
  const value = Math.min(100, Math.max(0, percent));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className={cn("h-1.5 w-full overflow-hidden rounded-full bg-zinc-100", className)}
    >
      <div
        className={cn("h-full rounded-full transition-[width] duration-300", barClassName)}
        style={{ width: `${value}%` }}
      />
    </div>
  );
}
