"use client";

import { useEffect } from "react";

type SearchTool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations: { readOnlyHint: boolean };
  execute(input: { task?: unknown }, options?: { signal?: AbortSignal }): Promise<unknown>;
};

type ModelContext = {
  registerTool(tool: SearchTool, options?: { signal: AbortSignal }): void;
};

export function KitWebMcp() {
  useEffect(() => {
    const context = (document as Document & { modelContext?: ModelContext }).modelContext ??
      (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
    if (typeof context?.registerTool !== "function") return;

    const registration = new AbortController();
    context.registerTool({
      name: "find_task_kit",
      description: "Find source-traceable skills, resources, and verification checks for an AI agent task.",
      inputSchema: {
        type: "object",
        properties: {
          task: { type: "string", description: "A brief describing the task and its constraints.", minLength: 1, maxLength: 2000 },
        },
        required: ["task"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true },
      async execute({ task }, options) {
        if (typeof task !== "string" || !task.trim() || task.length > 2000) {
          throw new Error("Provide a task description between 1 and 2,000 characters.");
        }
        const response = await fetch("/api/kit?" + new URLSearchParams({ task: task.trim(), format: "card" }), {
          signal: options?.signal,
        });
        if (!response.ok) throw new Error("KnackHound could not retrieve a task kit.");
        return { content: [{ type: "text", text: JSON.stringify(await response.json()) }] };
      },
    }, { signal: registration.signal });

    return () => registration.abort();
  }, []);

  return null;
}
