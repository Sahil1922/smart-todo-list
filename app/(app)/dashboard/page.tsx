import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { PageHeader } from "@/components/layout/PageHeader";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" description="Dump everything on your mind. We'll turn it into checkpoints." />
      <DashboardView />
    </>
  );
}
