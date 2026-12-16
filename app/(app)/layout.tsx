import type { ReactNode } from "react";
import { MobileNav, Sidebar } from "@/components/layout/AppNav";
import { StorageBanner } from "@/components/layout/StorageBanner";
import { TodoProvider } from "@/components/providers/TodoProvider";
import { Logo } from "@/components/ui/Logo";

/**
 * Shared shell for the app pages (Dashboard, My Lists, Settings).
 * TodoProvider lives here so lists and tasks survive moving between pages;
 * it loads them from LocalStorage and saves every change.
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <TodoProvider>
    <div className="flex min-h-dvh">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center border-b border-zinc-200 bg-white px-5 md:hidden">
          <Logo href="/dashboard" />
        </header>
        <main className="mx-auto w-full max-w-4xl flex-1 px-5 pt-8 pb-28 md:px-10 md:pt-10 md:pb-16">
          <StorageBanner />
          {children}
        </main>
      </div>
      <MobileNav />
    </div>
    </TodoProvider>
  );
}
