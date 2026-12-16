import Link from "next/link";
import { Check } from "lucide-react";
import { APP_NAME } from "@/lib/constants";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 font-semibold tracking-tight text-zinc-900">
      <span className="grid size-7 place-items-center rounded-lg bg-zinc-900 text-white">
        <Check className="size-4" strokeWidth={3} aria-hidden />
      </span>
      {APP_NAME}
    </Link>
  );
}
