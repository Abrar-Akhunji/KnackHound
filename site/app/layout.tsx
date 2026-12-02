import { siteName, tagline } from "@/lib/brand";
import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Geist, Geist_Mono } from "next/font/google";
import { SiteShell } from "@/components/SiteShell";
import { stats } from "@/lib/registry";
import { siteOrigin } from "@/lib/seo";
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import { DesignProvider } from "@/components/DesignProvider";
import "./globals.css";
import "./studio.css";
import "./knackhound.css";
import "./home.css";

// Self-hosted at build time: no third-party font request reaches visitors.
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = Geist({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap", preload: false });

export const metadata: Metadata = {
  ...(siteOrigin ? { metadataBase: new URL(siteOrigin) } : {}),
  title: `${siteName} — ${tagline}`,
  description: `${siteName} finds the right skill for your AI agent's task across ${stats.skills} curated skills and ${stats.resources} developer resources, and says so when nothing fits. Works with Claude, ChatGPT, Gemini, Codex, Cursor and any MCP client.`,
  applicationName: siteName,
  authors: [{ name: "Abrar Akhunji" }],
  openGraph: {
    title: siteName,
    description: tagline,
    type: "website",
    siteName,
  },
  twitter: { card: "summary_large_image", title: siteName, description: tagline },
};

export const viewport: Viewport = {
  themeColor: "#0D0C0A",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`dark ${display.variable} ${body.variable} ${mono.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(location.pathname==="/"&&!matchMedia("(prefers-reduced-motion: reduce)").matches){document.documentElement.dataset.preload="active";}}catch{}`,
          }}
        />
      </head>
      <body>
        <DesignProvider>
          <SiteShell>{children}</SiteShell>
        </DesignProvider>
      </body>
    </html>
  );
}
