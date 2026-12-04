import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ClientList } from "@/components/ClientList";
import { getProjects, getSite } from "@/lib/wordpress";
import { disciplinesOf, isWide } from "@/lib/helpers";

export const metadata: Metadata = {
  title: "About",
  description: "André Batista, designer and creative director in Lisbon: what he does, who he has worked for and how to reach him.",
};

export default async function AboutPage() {
  const [site, projects] = await Promise.all([getSite(), getProjects()]);
  const disciplines = disciplinesOf(projects);
  const counts = disciplines.map((d) => ({ ...d, n: projects.filter((p) => p.disciplines.some((x) => x.slug === d.slug)).length }));
  const years = projects.map((p) => p.year).filter(Boolean);
  // Without a portrait, a picture of the work stands beside the words.
  const picture =
    site.portrait ??
    projects
      .filter((p) => p.featured)
      .flatMap((p) => p.gallery)
      .find((g) => !isWide(g) && g.height >= 1000) ??
    null;

  return (
    <main id="top" className="page about">
      <article className="page__flow">
      <section className="page__head" aria-labelledby="about-h">
        <div className="wrap grid">
          <div className="span-6" data-enter>
            <h1 id="about-h">
              About André. <span className="muted">Designer and creative director, {site.location.split(",")[0]}.</span>
            </h1>
            <div className="prose about__text" dangerouslySetInnerHTML={{ __html: site.aboutHtml }} />
            <div className="btn-row">
              <a className="btn btn--primary" href={`mailto:${site.email}`}>
                Email André
              </a>
              <Link className="btn btn--secondary" href="/work">
                See the work
              </Link>
            </div>
          </div>
          {picture && (
            <div className="span-5 start-8 about__picture">
              <Image src={picture.src} alt={picture.alt} width={picture.width} height={picture.height} sizes="(max-width: 1023px) 100vw, 520px" priority />
            </div>
          )}
        </div>
      </section>

      <section className="page__body" aria-labelledby="what-h">
        <div className="wrap grid">
          <div className="span-4">
            <h2 id="what-h">What he does</h2>
          </div>
          <ul className="rows span-7 start-6">
            {counts.map((d) => (
              <li key={d.slug}>
                <Link className="rows__name link" href={`/work?d=${d.slug}`}>
                  {d.name}
                </Link>
                <span className="rows__value">
                  {d.n} {d.n === 1 ? "project" : "projects"}
                </span>
              </li>
            ))}
            {years.length > 0 && (
              <li>
                <span className="rows__name">Earliest project shown</span>
                <span className="rows__value">{Math.min(...years)}</span>
              </li>
            )}
          </ul>
        </div>
      </section>

      {site.experience.length > 0 && (
        <section className="page__body" aria-labelledby="exp-h">
          <div className="wrap grid">
            <div className="span-4">
              <h2 id="exp-h">Experience</h2>
            </div>
            <ul className="rows span-7 start-6">
              {site.experience.map((e, i) => (
                <li key={i}>
                  <span className="rows__name">
                    {e.role}
                    {e.company && <span className="muted">, {e.company}</span>}
                  </span>
                  <span className="rows__value">{e.years}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="page__body clients" aria-labelledby="about-clients-h">
        <div className="wrap">
          <div className="section-head">
            <h2 id="about-clients-h">Clients</h2>
          </div>
          <ClientList clients={site.clients} projects={projects} />
        </div>
      </section>
      </article>
    </main>
  );
}
