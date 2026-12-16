import type { Metadata } from "next";
import { Lock } from "lucide-react";
import type { ReactNode } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { BackupManager } from "@/components/settings/BackupManager";
import { CategoriesManager } from "@/components/settings/CategoriesManager";

export const metadata: Metadata = { title: "Settings" };

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-6">
      <h2 className="font-semibold text-zinc-900">{title}</h2>
      <p className="mt-1 text-sm text-zinc-500">{description}</p>
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  return (
    <>
      <PageHeader title="Settings" description="Manage categories, backups and privacy." />

      <div className="space-y-4">
        <Section title="Categories" description="Built-in categories plus your own. You can also add one while editing a task.">
          <CategoriesManager />
        </Section>

        <Section
          title="Backup and restore"
          description="Download your lists as a JSON file, or import one to restore them on this or another browser."
        >
          <BackupManager />
        </Section>

        <Section title="Privacy" description="How your data is handled.">
          <ul className="space-y-2 text-sm text-zinc-600">
            <li className="flex gap-2">
              <Lock className="mt-0.5 size-4 shrink-0 text-zinc-400" aria-hidden />
              Your lists and tasks are stored only in this browser. There is no account and no database.
            </li>
            <li className="flex gap-2">
              <Lock className="mt-0.5 size-4 shrink-0 text-zinc-400" aria-hidden />
              Text is sent for AI processing only when you press &ldquo;Create checklist&rdquo;. Saved tasks are never uploaded.
            </li>
            <li className="flex gap-2">
              <Lock className="mt-0.5 size-4 shrink-0 text-zinc-400" aria-hidden />
              Clearing your browser data deletes your lists, and they don&rsquo;t sync between browsers or devices. Export a backup to keep them safe or move them.
            </li>
          </ul>
        </Section>
      </div>
    </>
  );
}
