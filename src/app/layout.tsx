import type { Metadata, Viewport } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import "@/styles/kit/system.css";
import "@/styles/kit/cards.css";
import "@/styles/kit/motion.css";
import "@/styles/kit/layout.css";
import "@/styles/site.css";
import { SiteNav } from "@/components/SiteNav";
import { SiteFooter } from "@/components/SiteFooter";
import { KitRuntime } from "@/components/KitRuntime";
import { PageTransitions } from "@/components/PageTransitions";
import { THEME_SCRIPT } from "@/lib/theme";
import { Suspense } from "react";
import { getProjects, getSite } from "@/lib/wordpress";
import { disciplinesOf } from "@/lib/helpers";

const schibsted = Schibsted_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-schibsted", display: "swap" });

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "André Batista: designer and creative director in Lisbon",
    template: "%s · André Batista",
  },
  description:
    "Brand identities, advertising campaigns, events and spaces by André Batista, designer and creative director in Lisbon.",
  openGraph: { type: "website", siteName: "André Batista", locale: "en_GB" },
  twitter: { card: "summary_large_image" },
  other: { "page-type": "service", "site-kind": "other" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#dedad3" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0d0c" },
  ],
  colorScheme: "light dark",
  viewportFit: "cover",
};

// The kit's entrance and moments read these classes from the very first frame (references/motion.md, moments.md).
const HEAD_SCRIPT =
  "document.documentElement.classList.add('m-enter','mo-js');" +
  "setTimeout(function(){document.documentElement.classList.add('m-enter-done')},700);" +
  "setTimeout(function(){document.documentElement.classList.add('mo-safe')},2500);" +
  "window.__momentsManual=true;";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [site, projects] = await Promise.all([getSite(), getProjects()]);
  const disciplines = disciplinesOf(projects);
  const latest = projects.slice(0, 3);

  return (
    <html
      lang="en"
      data-type="service"
      data-radius="soft"
      data-buttons="arrow"
      data-motion=""
      className={schibsted.variable}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT + HEAD_SCRIPT }} />
      </head>
      <body>
        {/* deal: palette putty-black-teal (+ dark) · type schibsted · nav-mega · buttons arrow (restyled) · mark arc ·
            moments word-highlight + photo-chapters (home) · hero: 3D work wall · close: email band · curtain transitions */}
        <SiteNav email={site.email} disciplines={disciplines} latest={latest} count={projects.length} />
        {children}
        <SiteFooter site={site} disciplines={disciplines} projects={projects} />
        <KitRuntime />
        <Suspense>
          <PageTransitions
            titles={Object.fromEntries(projects.map((p) => [p.slug, p.title]))}
            disciplines={Object.fromEntries(disciplines.map((d) => [d.slug, d.name]))}
          />
        </Suspense>
      </body>
    </html>
  );
}
