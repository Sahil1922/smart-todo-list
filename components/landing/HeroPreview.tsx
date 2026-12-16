import { ArrowRight, Check, MessageCircle, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { PRIORITY_META } from "@/lib/constants";
import type { Priority } from "@/types/task";
import { cn } from "@/utils/cn";

const items: { title: string; category: string; priority: Priority; due?: string; done?: boolean }[] = [
  { title: "Finish DBMS assignment", category: "Study", priority: "high", due: "Fri" },
  { title: "Buy milk and eggs", category: "Shopping", priority: "medium", done: true },
  { title: "Call the plumber", category: "Personal", priority: "medium" },
  { title: "Email slides to Priya", category: "Work", priority: "low" },
];

/** Static "before → after" illustration for the landing hero. */
export function HeroPreview() {
  return (
    <div className="grid items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-xs font-medium text-zinc-500">
          <MessageCircle className="size-3.5" aria-hidden />
          What you write
        </div>
        <p className="text-[15px] leading-relaxed text-zinc-700">
          ugh so much to do — need to finish the DBMS assignment by friday, grab milk and eggs on the way
          back, call the plumber about the sink, and email the slides to priya
        </p>
      </div>

      <div className="flex justify-center">
        <span className="grid size-10 place-items-center rounded-full bg-indigo-50 text-indigo-600 md:rotate-0 rotate-90">
          <ArrowRight className="size-5" aria-hidden />
        </span>
      </div>

      <div className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2 text-xs font-medium text-zinc-500">
          <Sparkles className="size-3.5 text-indigo-500" aria-hidden />
          What you get
        </div>
        <ul className="space-y-2.5">
          {items.map((item) => (
            <li key={item.title} className="flex items-start gap-3">
              <span
                className={cn(
                  "mt-0.5 grid size-4.5 shrink-0 place-items-center rounded-full border",
                  item.done ? "border-indigo-500 bg-indigo-500 text-white" : "border-zinc-300",
                )}
              >
                {item.done && <Check className="size-3" strokeWidth={3} aria-hidden />}
              </span>
              <div className="min-w-0 flex-1">
                <p className={cn("text-sm", item.done ? "text-zinc-400 line-through" : "text-zinc-800")}>
                  {item.title}
                </p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <Badge>{item.category}</Badge>
                  <Badge className={PRIORITY_META[item.priority].className}>
                    {PRIORITY_META[item.priority].label}
                  </Badge>
                  {item.due && <Badge className="bg-indigo-50 text-indigo-700 ring-indigo-600/15">Due {item.due}</Badge>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
