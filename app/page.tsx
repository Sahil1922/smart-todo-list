import {
  ClipboardPaste,
  Keyboard,
  ListChecks,
  Mic,
  ShieldCheck,
  Tag,
  WandSparkles,
  type LucideIcon,
} from "lucide-react";
import { HeroPreview } from "@/components/landing/HeroPreview";
import { ButtonLink } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { APP_NAME } from "@/lib/constants";

const inputModes: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: Keyboard, title: "Type", body: "Write a sentence, a paragraph or a brain dump. No special format needed." },
  { icon: Mic, title: "Speak", body: "Say it out loud. Your words become editable text before anything is created." },
  { icon: ClipboardPaste, title: "Paste", body: "Drop in a copied WhatsApp chat or notes and pull the tasks out of it." },
];

const features: { icon: LucideIcon; title: string; body: string }[] = [
  { icon: WandSparkles, title: "One action, one checkpoint", body: "AI splits what you wrote into separate tasks, without duplicates or losing context." },
  { icon: Tag, title: "Categories and priorities", body: "Study, Work, Shopping and more, plus your own. Deadlines are only added when you mention them." },
  { icon: ListChecks, title: "Lists and progress", body: "Keep separate checklists and see what's done and what's left at a glance." },
  { icon: ShieldCheck, title: "No account, stays on your device", body: "Your lists are saved in this browser. Back them up or move them with a JSON export." },
];

const steps = [
  { title: "Dump it all out", body: "Type, speak or paste everything on your mind." },
  { title: "Review the checklist", body: "Edit, remove or re-prioritise the tasks before saving." },
  { title: "Tick things off", body: "Check tasks off and watch your progress grow." },
];

export default function LandingPage() {
  return (
    <div className="bg-white">
      <header className="sticky top-0 z-10 border-b border-zinc-100 bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo />
          <ButtonLink href="/dashboard" size="sm">
            Open app
          </ButtonLink>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-5 pt-16 pb-20 sm:pt-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="mb-4 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
              <WandSparkles className="size-3.5" aria-hidden />
              AI-powered to-do lists
            </p>
            <h1 className="text-4xl font-semibold tracking-tight text-balance text-zinc-900 sm:text-5xl">
              Write it like a message. Get it back as a checklist.
            </h1>
            <p className="mt-5 text-lg text-pretty text-zinc-600">
              Describe everything you need to do the way you&apos;d jot it on paper or send it on WhatsApp.{" "}
              {APP_NAME} turns it into clear, organised tasks.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <ButtonLink href="/dashboard" size="lg">
                Start for free
              </ButtonLink>
              <ButtonLink href="#how-it-works" variant="secondary" size="lg">
                How it works
              </ButtonLink>
            </div>
            <p className="mt-4 text-sm text-zinc-500">No sign-up. Nothing to install.</p>
          </div>

          <div className="mt-16">
            <HeroPreview />
          </div>
        </section>

        <section className="border-t border-zinc-100 bg-zinc-50 py-20">
          <div className="mx-auto max-w-6xl px-5">
            <h2 className="text-center text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
              Three ways to get it out of your head
            </h2>
            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {inputModes.map(({ icon: Icon, title, body }) => (
                <div key={title} className="rounded-2xl border border-zinc-200 bg-white p-6">
                  <span className="grid size-10 place-items-center rounded-xl bg-zinc-900 text-white">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <h3 className="mt-4 font-semibold text-zinc-900">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">{body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20">
          <div className="mx-auto grid max-w-6xl gap-x-10 gap-y-8 px-5 sm:grid-cols-2">
            {features.map(({ icon: Icon, title, body }) => (
              <div key={title} className="flex gap-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="font-semibold text-zinc-900">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-zinc-600">{body}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-16 border-t border-zinc-100 bg-zinc-50 py-20">
          <div className="mx-auto max-w-4xl px-5">
            <h2 className="text-center text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
              How it works
            </h2>
            <ol className="mt-10 grid gap-4 sm:grid-cols-3">
              {steps.map((step, i) => (
                <li key={step.title} className="rounded-2xl border border-zinc-200 bg-white p-6">
                  <span className="font-mono text-sm text-indigo-600">0{i + 1}</span>
                  <h3 className="mt-2 font-semibold text-zinc-900">{step.title}</h3>
                  <p className="mt-1.5 text-sm text-zinc-600">{step.body}</p>
                </li>
              ))}
            </ol>
            <div className="mt-12 text-center">
              <ButtonLink href="/dashboard" size="lg">
                Make your first checklist
              </ButtonLink>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-100 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 text-sm text-zinc-500 sm:flex-row">
          <Logo />
          <p>Your lists stay in your browser.</p>
        </div>
      </footer>
    </div>
  );
}
