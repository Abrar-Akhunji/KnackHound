"use client";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { MotionConfig } from "framer-motion";
import { Theme } from "@astryxdesign/core/theme";
import { themes, defaultThemeSlug } from "../astryx-themes";
import { AgentationMount } from "./AgentationMount";
// Load GSAP and Lenis only for visitors who can use the pointer effects and smooth wheel scrolling.
const MotionSystem = dynamic(() => import("./motion/MotionSystem").then((module) => module.MotionSystem), { ssr: false });
export function DesignProvider({ children }: { children: React.ReactNode }) {
  const [enablePointerMotion, setEnablePointerMotion] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)");
    const update = () => setEnablePointerMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <Theme theme={themes[defaultThemeSlug]} mode="dark">
        {enablePointerMotion && <MotionSystem />}
        <AgentationMount />
        {children}
      </Theme>
    </MotionConfig>
  );
}
