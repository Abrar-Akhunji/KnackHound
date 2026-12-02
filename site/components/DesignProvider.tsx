"use client";
import dynamic from "next/dynamic";
import { MotionConfig } from "framer-motion";
import { Theme } from "@astryxdesign/core/theme";
import { themes, defaultThemeSlug } from "../astryx-themes";
import { AgentationMount } from "./AgentationMount";
import { SitePreloader } from "./motion/SitePreloader";
// Smooth scrolling, the cursor follower and magnetic links are enhancements, so GSAP and Lenis
// load after the page is interactive instead of in every page's startup bundle.
const MotionSystem = dynamic(() => import("./motion/MotionSystem").then((module) => module.MotionSystem), { ssr: false });
export function DesignProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <Theme theme={themes[defaultThemeSlug]} mode="dark">
        <SitePreloader />
        <MotionSystem />
        <AgentationMount />
        {children}
      </Theme>
    </MotionConfig>
  );
}
