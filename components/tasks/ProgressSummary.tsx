import { ProgressBar } from "@/components/ui/ProgressBar";
import type { Progress } from "@/types/task";

export function ProgressSummary({ progress, label }: { progress: Progress; label: string }) {
  const stats = [
    { name: "Total", value: progress.total },
    { name: "Completed", value: progress.completed },
    { name: "Pending", value: progress.pending },
  ];

  return (
    <section aria-label={`${label} progress`} className="rounded-2xl border border-zinc-200 bg-white p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-medium text-zinc-600">{label}</h2>
        <span className="text-2xl font-semibold tabular-nums text-zinc-900">{progress.percent}%</span>
      </div>
      <ProgressBar percent={progress.percent} label={`${label} completion`} className="mt-3" />
      <dl className="mt-4 grid grid-cols-3 gap-2">
        {stats.map((s) => (
          <div key={s.name} className="rounded-xl bg-zinc-50 px-3 py-2.5">
            <dt className="text-xs text-zinc-500">{s.name}</dt>
            <dd className="mt-0.5 text-lg font-semibold tabular-nums text-zinc-900">{s.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
