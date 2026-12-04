// The one place that talks to WordPress. Pages import these functions and never call fetch() themselves.
// Without WORDPRESS_URL the site runs on the Behance seed, so it can be built and shown before the CMS exists.
import { cache } from "react";
import { seedProjects, seedSite } from "./seed";
import type { Discipline, Img, Project, Site } from "./types";

const WP_URL = process.env.WORDPRESS_URL?.replace(/\/$/, "");
const REVALIDATE_SECONDS = 300; // a safety net: WordPress also asks for a refresh on every save

const RETRY = new Set([429, 502, 503, 504]);

async function wpFetch<T>(path: string): Promise<T> {
  const url = `${WP_URL}/wp-json${path}`;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { next: { revalidate: REVALIDATE_SECONDS, tags: ["wordpress"] } });
    if (res.ok) return res.json() as Promise<T>;
    if (RETRY.has(res.status) && attempt < 4) {
      await new Promise((r) => setTimeout(r, 400 * 2 ** (attempt - 1)));
      continue;
    }
    throw new Error(`WordPress answered ${res.status} for ${path}`);
  }
}

// ---------- WordPress → our model ----------

type WPImage = { src: string; width: number; height: number; alt: string } | null;

type WPProject = {
  slug: string;
  menu_order: number;
  title: { rendered: string };
  excerpt: { rendered: string };
  content: { rendered: string };
  meta: {
    client?: string;
    year?: number;
    role?: string;
    credits?: string;
    behance_url?: string;
    featured?: boolean;
  };
  images: { cover: WPImage; hero: WPImage; gallery: NonNullable<WPImage>[] };
  discipline_list: Discipline[];
};

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”" };

export function decode(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}

const stripTags = (s: string) => decode(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

function img(i: WPImage, fallbackAlt: string): Img | null {
  return i ? { src: i.src, width: i.width || 1600, height: i.height || 1000, alt: i.alt || fallbackAlt } : null;
}

function toProject(p: WPProject): Project {
  const title = decode(p.title.rendered);
  const client = p.meta.client || title;
  const alt = `${title} for ${client}`;
  return {
    slug: p.slug,
    title,
    client,
    year: p.meta.year || 0,
    disciplines: p.discipline_list ?? [],
    summary: stripTags(p.excerpt.rendered),
    contentHtml: p.content.rendered,
    role: p.meta.role ?? "",
    credits: (p.meta.credits ?? "")
      .split("\n")
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const [label, ...rest] = l.split(/\s+[—–-]\s+/);
        return rest.length ? { label, name: rest.join(" – ") } : { label: "", name: label };
      }),
    behance: p.meta.behance_url ?? "",
    featured: Boolean(p.meta.featured),
    order: p.menu_order,
    cover: img(p.images?.cover ?? null, alt),
    hero: img(p.images?.hero ?? null, alt),
    gallery: (p.images?.gallery ?? []).map((g, i) => img(g, `${alt}, picture ${i + 1}`)!),
  };
}

// ---------- Public functions ----------

export const getProjects = cache(async (): Promise<Project[]> => {
  if (!WP_URL) return seedProjects;
  const fields = "slug,menu_order,title,excerpt,content,meta,images,discipline_list";
  const list = await wpFetch<WPProject[]>(`/wp/v2/projects?per_page=100&orderby=menu_order&order=asc&_fields=${fields}`);
  return list.map(toProject);
});

export async function getProject(slug: string): Promise<Project | null> {
  return (await getProjects()).find((p) => p.slug === slug) ?? null;
}

export const getSite = cache(async (): Promise<Site> => {
  if (!WP_URL) return seedSite;
  return { ...seedSite, ...(await wpFetch<Partial<Site>>("/andre/v1/site")) };
});

export { disciplinesOf, leadImage } from "./helpers";
