import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Gallery } from "@/components/Gallery";
import { getProject, getProjects } from "@/lib/wordpress";
import { leadImage, thumbImage } from "@/lib/helpers";

type Params = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getProjects()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const p = await getProject((await params).slug);
  if (!p) return {};
  const img = leadImage(p);
  return {
    title: `${p.title} for ${p.client}`,
    description: p.summary,
    openGraph: { title: p.title, description: p.summary, images: img ? [{ url: img.src, width: img.width, height: img.height, alt: img.alt }] : [] },
  };
}

export default async function ProjectPage({ params }: Params) {
  const { slug } = await params;
  const projects = await getProjects();
  const i = projects.findIndex((p) => p.slug === slug);
  if (i < 0) notFound();
  const p = projects[i];
  const next = projects[(i + 1) % projects.length];
  const hero = leadImage(p);
  // The hero is shown above; the gallery holds every other picture.
  const gallery = p.gallery.filter((g) => g.src !== hero?.src);
  const nextImg = thumbImage(next);
  // WordPress content that is only the summary again adds nothing.
  const body = p.contentHtml.replace(/<[^>]+>/g, "").trim() === p.summary.trim() ? "" : p.contentHtml;

  const facts = [
    { k: "Client", v: p.client },
    { k: "Year", v: p.year ? String(p.year) : "" },
    { k: "Discipline", v: p.disciplines.map((d) => d.name).join(", ") },
    { k: "Role", v: p.role },
  ].filter((f) => f.v);

  return (
    <main id="top" className="page project">
      <article className="page__flow">
      <section className="page__head project__head" aria-labelledby="project-h">
        <div className="wrap grid">
          <div className="span-7" data-enter>
            <p className="t-label muted project__crumbs">
              <Link href="/work">Work</Link>
              {p.disciplines[0] && (
                <>
                  {" / "}
                  <Link href={`/work?d=${p.disciplines[0].slug}`}>{p.disciplines[0].name}</Link>
                </>
              )}
            </p>
            <h1 id="project-h">{p.title}</h1>
            {p.summary && <p className="t-lead project__summary">{p.summary}</p>}
          </div>
          <dl className="project__facts span-4 start-9">
            {facts.map((f) => (
              <div key={f.k}>
                <dt>{f.k}</dt>
                <dd>{f.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {hero && (
        <div className="project__hero">
          <Image src={hero.src} alt={hero.alt} width={hero.width} height={hero.height} sizes="100vw" priority />
        </div>
      )}

      {(body || p.credits.length > 0) && (
        <section className="project__body" aria-label="About the project">
          <div className="wrap grid">
            {body && <div className="prose span-7" dangerouslySetInnerHTML={{ __html: body }} />}
            {p.credits.length > 0 && (
              <dl className="project__credits span-4 start-9">
                {p.credits.map((c, n) => (
                  <div key={n}>
                    {c.label && <dt>{c.label}</dt>}
                    <dd>{c.name}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </section>
      )}

      {gallery.length > 0 && (
        <section className="project__gallery" aria-label="Pictures">
          <div className="wrap">
            <Gallery images={gallery} title={p.title} />
          </div>
        </section>
      )}

      <section className="project__end" aria-label="More work">
        <div className="wrap">
          {p.behance && (
            <p className="project__behance">
              <a className="link" href={p.behance} target="_blank" rel="noopener">
                The full case on Behance
              </a>
            </p>
          )}
          {next && next.slug !== p.slug && (
            <Link className="next" href={`/work/${next.slug}`}>
              <span className="t-label muted">Next project</span>
              <span className="next__title">{next.title}</span>
              <span className="next__client muted">{next.client}</span>
              {nextImg && (
                <span className="next__media m-zoom" aria-hidden="true">
                  <Image src={nextImg.src} alt="" width={nextImg.width} height={nextImg.height} sizes="(max-width: 767px) 100vw, 480px" />
                </span>
              )}
            </Link>
          )}
        </div>
      </section>
      </article>
    </main>
  );
}
