"use client";
import { MotionSystem } from "./motion/MotionSystem";
import { MotionConfig } from "framer-motion";
import { Theme } from "@astryxdesign/core/theme";
import { themes, defaultThemeSlug } from "../astryx-themes";
export function DesignProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <Theme theme={themes[defaultThemeSlug]} mode="dark">
        <MotionSystem />
        {children}
      </Theme>
    </MotionConfig>
  );
}
