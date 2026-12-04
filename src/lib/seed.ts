// Content before WordPress is connected: the projects copied from Behance (the same file the
// WordPress import reads) and the same default words the Site settings page starts with.
import raw from "../../wordpress/mu-plugins/andre-portfolio/seed-projects.json";
import type { Img, Project, Site } from "./types";

type SeedProject = {
  slug: string;
  title: string;
  client: string;
  year: number;
  disciplines: string[];
  tags: string[];
  summary: string;
  behance: string;
  cover: string;
  images: [string, number, number][];
  order: number;
};

const CDN = "https://mir-s3-cdn-cf.behance.net/";

export const seedProjects: Project[] = (raw as SeedProject[])
  .map((p) => {
    const gallery: Img[] = p.images.map(([path, width, height], i) => ({
      src: CDN + "project_modules/" + path,
      width,
      height,
      alt: `${p.title} for ${p.client}, picture ${i + 1}`,
    }));
    // The hero is the widest landscape picture, the same rule the WordPress import follows.
    const hero = [...gallery].filter((g) => g.width > g.height).sort((a, b) => b.width - a.width)[0] ?? null;
    return {
      slug: p.slug,
      title: p.title,
      client: p.client,
      year: p.year,
      disciplines: p.disciplines.map((name) => ({ slug: name.toLowerCase(), name })),
      summary: p.summary,
      contentHtml: `<p>${p.summary}</p>`,
      role: "",
      credits: [],
      behance: p.behance,
      featured: p.year >= 2019 && p.images.length >= 5,
      order: raw.length - 1 - p.order,
      cover: { src: CDN + "projects/" + p.cover, width: 808, height: 632, alt: `${p.title} for ${p.client}` },
      hero,
      gallery,
    } satisfies Project;
  })
  .sort((a, b) => a.order - b.order);

export const seedSite: Site = {
  headline: "Creative direction in Lisbon",
  intro:
    "André Batista is a designer and creative director. Since 2010 he has drawn identities, campaigns, events and stands for Volvo, Decathlon, Time Out, Montepio and TVCine.",
  heroProject: "mehler-shaping-the-future",
  statement:
    "One idea for each brief, carried from the logo to the poster, the stand and the room people walk into.",
  statementAccent: "room",
  aboutHtml:
    "<p>André Batista is a designer and creative director based in Lisbon. Since 2010 he has worked on brand identities, advertising campaigns, events and retail spaces, and on product design.</p><p>He is a designer at Wmk, Portugal.</p>",
  portrait: null,
  experience: [{ role: "Designer", company: "Wmk, Portugal", years: "Today" }],
  clients: [
    "Montepio",
    "Associação Mutualista",
    "TVCine & Séries",
    "CUF",
    "Lusitania Seguros",
    "LG",
    "José de Mello Saúde",
    "Volvo",
    "Decathlon",
    "SAGIES",
    "DanCake",
    "O Boticário",
    "Time Out",
    "NOS",
    "Delta",
    "MEO",
    "Compal Veggie",
    "PT",
  ],
  email: "andrefhbatista@gmail.com",
  location: "Lisbon, Portugal",
  availability: "",
  behance: "https://www.behance.net/andrebatista",
  instagram: "",
  linkedin: "",
};
