import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { WorkIndex } from "@/components/WorkIndex";
import { ClientList } from "@/components/ClientList";
import { getProjects, getSite } from "@/lib/wordpress";
import { disciplinesOf, heroProjectOf, isWide, leadImage, thumbImage } from "@/lib/helpers";
import { WorkWall, type WallItem } from "@/components/WorkWall";
import type { Img, Project } from "@/lib/types";

const Arrow = () => (
  <svg className="m-arrow" viewBox="0 0 12 12" aria-hidden="true">
    <path className="m-arrow__stem" d="M1 6h8" />
    <path className="m-arrow__head" d="M4.5 2.5 8 6l-3.5 3.5" />
  </svg>
);

/** One chapter per discipline: the first project in it (featured first) with a wide picture not used above. */
function chapters(projects: Project[], heroSlug: string | undefined) {
  const order = ["branding", "campaigns", "events", "spaces", "product"];
  const used = new Set<string>(heroSlug ? [heroSlug] : []);
  const out: { discipline: string; project: Project; image: Img }[] = [];
  for (const slug of order) {
    const pool = projects
      .filter((p) => !used.has(p.slug) && p.disciplines.some((d) => d.slug === slug))
      .sort((a, b) => Number(b.featured) - Number(a.featured));
    for (const p of pool) {
      const lead = leadImage(p);
      const image =
        p.gallery.find((g) => isWide(g) && g.width >= 1600) ??
        p.gallery.find((g) => isWide(g) && g.width >= 1200) ??
        (lead && lead.width >= 1200 ? lead : null);
      if (image) {
        out.push({ discipline: p.disciplines.find((d) => d.slug === slug)!.name, project: p, image });
        used.add(p.slug);
        break;
      }
    }
    if (out.length === 4) break;
  }
  return out;
}

/** The headline with its last word in the accent: the place, in the default "Creative direction in Lisbon". */
function Headline({ text }: { text: string }) {
  const i = text.lastIndexOf(" ");
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)} <span className="hero3d__accent">{text.slice(i + 1)}</span>
    </>
  );
}

function Statement({ text, accent }: { text: string; accent: string }) {
  if (!accent) return <>{text}</>;
  const i = text.toLowerCase().indexOf(accent.toLowerCase());
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <strong>{text.slice(i, i + accent.length)}</strong>
      {text.slice(i + accent.length)}
    </>
  );
}

export default async function Home() {
  const [site, projects] = await Promise.all([getSite(), getProjects()]);
  const disciplines = disciplinesOf(projects);
  const heroProject = heroProjectOf(projects, site.heroProject);
  const featured = projects.filter((p) => p.featured);
  const years = projects.map((p) => p.year).filter(Boolean);
  const firstYear = Math.min(...years);
  const lastYear = Math.max(...years);
  // The wall: the featured projects' covers, newest first.
  const wall: WallItem[] = (featured.length >= 8 ? featured : projects)
    .map((p) => ({ p, img: thumbImage(p) }))
    .filter((x) => x.img)
    .map(({ p, img }) => ({ slug: p.slug, title: p.title, client: p.client, src: img!.src, width: img!.width, height: img!.height }));
  const chaps = chapters(projects, heroProject?.slug);
  const clientCount = site.clients.length;

  return (
    <main id="top">
      <section className="hero hero3d" data-enter aria-labelledby="hero-h">
        <div className="wrap">
          <div className="hero-text hero3d__grid">
            <p className="hero3d__kicker t-label">
              <span className="hero3d__dot" aria-hidden="true" />
              André Batista · Designer and creative director · {projects.length} projects, {firstYear}–{lastYear}
            </p>
            <h1 id="hero-h" className="hero3d__title">
              <Headline text={site.headline} />
            </h1>
            <div className="hero3d__foot">
              <p className="hero__lead">{site.intro}</p>
              <div className="btn-row">
                <Link className="btn btn--primary" href="/work">
                  See the work
                </Link>
                <a className="btn btn--secondary" href={`mailto:${site.email}`}>
                  Email André
                </a>
              </div>
            </div>
          </div>
        </div>
        <WorkWall items={wall} />
      </section>

      <section className="section" id="work" aria-labelledby="work-h">
        <div className="wrap">
          <div className="section-head section-head--row">
            <div>
              <h2 id="work-h">
                Selected work. <span className="muted">{projects.length} projects since {firstYear}, {featured.length} of them here.</span>
              </h2>
            </div>
            <Link className="link" href="/work">
              See all {projects.length} projects
            </Link>
          </div>
          <Suspense>
            <WorkIndex projects={featured.length >= 6 ? featured : projects} disciplines={disciplines} limit={6} headingId="work-h" />
          </Suspense>
        </div>
      </section>

      <section className="section statement" aria-labelledby="statement-h" data-moment="word-highlight">
        <div className="wrap">
          <h2 id="statement-h" className="t-label muted">
            How André works
          </h2>
          <p className="mo-wh__text statement__text">
            <Statement text={site.statement} accent={site.statementAccent} />
          </p>
        </div>
      </section>

      {chaps.length >= 3 && (
        <section className="section" data-moment="photo-chapters" aria-labelledby="chapters-h">
          <div className="wrap mo-ph">
            <div className="mo-ph__head">
              <h2 id="chapters-h">
                {chaps.length === 3 ? "Three" : "Four"} ways in, one designer. <span className="muted">Logo, campaign, event, stand.</span>
              </h2>
            </div>
            <ol className="mo-ph__list">
              {chaps.map((c) => (
                <li className="mo-ph__ch" key={c.project.slug}>
                  <figure className="mo-ph__pic">
                    <Image src={c.image.src} alt={c.image.alt} width={c.image.width} height={c.image.height} sizes="(max-width: 767px) 240vw, (max-width: 1440px) 100vw, 1280px" />
                  </figure>
                  <h3>
                    {c.discipline}: {c.project.title}
                  </h3>
                  <p>
                    {c.project.summary}{" "}
                    <Link className="link" href={`/work/${c.project.slug}`}>
                      See the project
                    </Link>
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <section className="section clients" aria-labelledby="clients-h">
        <div className="wrap">
          <div className="section-head">
            <h2 id="clients-h">
              Clients. <span className="muted">{clientCount} brands André has made work for.</span>
            </h2>
          </div>
          <ClientList clients={site.clients} projects={projects} exclude={[heroProject?.slug ?? ""]} />
        </div>
      </section>
    </main>
  );
}
