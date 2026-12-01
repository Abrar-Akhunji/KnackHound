import { siteName } from "@/lib/brand";
import type { Metadata } from "next";
import { SiteShell } from "@/components/SiteShell";
import { stats } from "@/lib/registry";
import { siteOrigin } from "@/lib/seo";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import { DesignProvider } from "@/components/DesignProvider";
import "./globals.css";
import "./studio.css";
import "./knackhound.css";
export const metadata: Metadata = {
  ...(siteOrigin ? { metadataBase: new URL(siteOrigin) } : {}),
  title: `${siteName} — Agent skills and developer resources`,
  description: `Explore ${stats.skills} agent skills and ${stats.resources} developer resources across ${stats.domains} domains. Browse instructions, inspect sources, and connect with MCP.`,
  authors: [{ name: "Abrar Akhunji" }],
  openGraph: {
    title: siteName,
    description:
      "Agent instructions and developer resources, collected in one place.",
    type: "website",
  },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body>
        <DesignProvider>
          <SiteShell>{children}</SiteShell>
        </DesignProvider>
      </body>
    </html>
  );
}
