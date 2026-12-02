"use client";

import dynamic from "next/dynamic";

const Agentation =
  process.env.NODE_ENV === "development"
    ? dynamic(() => import("agentation").then((mod) => mod.Agentation), { ssr: false })
    : null;

/** Renders the Agentation component feedback overlay in development only. */
export function AgentationMount() {
  if (!Agentation) return null;
  return <Agentation appName="KnackHound" />;
}
