"use client";

import { use } from "react";
import { TodoContext } from "@/components/providers/TodoProvider";

/** Access lists, tasks and the actions that change them. */
export function useTodos() {
  const ctx = use(TodoContext);
  if (!ctx) throw new Error("useTodos must be used inside <TodoProvider>");
  return ctx;
}
