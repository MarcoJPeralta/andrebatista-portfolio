// Pure helpers, safe to import from client components (no seed, no fetch).
import type { Discipline, Img, Project } from "./types";

/** The picture that leads a project: its hero, else its widest landscape picture, else its cover. */
export function leadImage(p: Project): Img | null {
  if (p.hero) return p.hero;
  const wide = p.gallery.filter((g) => g.width > g.height).sort((a, b) => b.width - a.width)[0];
  return wide ?? p.cover ?? p.gallery[0] ?? null;
}

/** The small square-ish picture used in lists and cards: the cover, else the lead picture. */
export function thumbImage(p: Project): Img | null {
  return p.cover ?? leadImage(p);
}

const ORDER = ["branding", "campaigns", "events", "spaces", "product"];

/** Every discipline that has at least one project, in a fixed order (unknown ones last). */
export function disciplinesOf(projects: Project[]): Discipline[] {
  const seen = new Map<string, Discipline>();
  for (const p of projects) for (const d of p.disciplines) if (!seen.has(d.slug)) seen.set(d.slug, d);
  const rank = (s: string) => (ORDER.includes(s) ? ORDER.indexOf(s) : 99);
  return [...seen.values()].sort((a, b) => rank(a.slug) - rank(b.slug));
}

export const isWide = (i: Img) => i.width / i.height >= 1.25;

/** The project whose picture fills the home hero: the one chosen in Site settings, else the featured
 *  project with the widest picture. */
export function heroProjectOf(projects: Project[], chosen: string | null): Project | undefined {
  return (
    projects.find((p) => p.slug === chosen) ??
    projects.filter((p) => p.featured).sort((a, b) => (leadImage(b)?.width ?? 0) - (leadImage(a)?.width ?? 0))[0] ??
    projects[0]
  );
}
