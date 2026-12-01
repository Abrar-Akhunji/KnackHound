import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";

/** Thin wrapper the Dithercn docs examples import as `@/components/icon`. */
export function Icon({ icon, size = 18, className }: { icon: IconSvgElement; size?: number; className?: string }) {
  return <HugeiconsIcon icon={icon} size={size} className={className} />;
}
