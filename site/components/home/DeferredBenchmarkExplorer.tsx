"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { BenchmarkExplorerProps } from "./BenchmarkExplorer";

const BenchmarkExplorer = dynamic(
  () => import("./BenchmarkExplorer").then((module) => module.BenchmarkExplorer),
  { ssr: false },
);

export function DeferredBenchmarkExplorer(props: BenchmarkExplorerProps) {
  const anchor = useRef<HTMLElement>(null);
  const [nearby, setNearby] = useState(false);

  useEffect(() => {
    if (!anchor.current) return;
    if (!("IntersectionObserver" in window)) {
      setNearby(true);
      return;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      setNearby(true);
    }, { rootMargin: "600px" });
    observer.observe(anchor.current);
    return () => observer.disconnect();
  }, []);

  return <section ref={anchor} aria-label="Interactive benchmark results">{nearby && <BenchmarkExplorer {...props} />}</section>;
}
