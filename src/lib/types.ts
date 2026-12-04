export type Img = { src: string; width: number; height: number; alt: string };

export type Discipline = { slug: string; name: string };

export type Project = {
  slug: string;
  title: string;
  client: string;
  year: number;
  disciplines: Discipline[];
  summary: string;
  contentHtml: string;
  role: string;
  credits: { label: string; name: string }[];
  behance: string;
  featured: boolean;
  order: number;
  cover: Img | null;
  hero: Img | null;
  gallery: Img[];
};

export type Site = {
  headline: string;
  intro: string;
  heroProject: string | null;
  statement: string;
  statementAccent: string;
  aboutHtml: string;
  portrait: Img | null;
  experience: { role: string; company: string; years: string }[];
  clients: string[];
  email: string;
  location: string;
  availability: string;
  behance: string;
  instagram: string;
  linkedin: string;
};
