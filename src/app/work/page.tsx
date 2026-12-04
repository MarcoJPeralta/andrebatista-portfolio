import type { Metadata } from "next";
import { Suspense } from "react";
import { WorkIndex } from "@/components/WorkIndex";
import { getProjects } from "@/lib/wordpress";
import { disciplinesOf } from "@/lib/helpers";

export const metadata: Metadata = {
  title: "Work",
  description: "Every project by André Batista: brand identities, campaigns, events, spaces and product design.",
};

export default async function WorkPage() {
  const projects = await getProjects();
  const disciplines = disciplinesOf(projects);
  const years = projects.map((p) => p.year).filter(Boolean);
  const from = Math.min(...years);
  const to = Math.max(...years);

  return (
    <main id="top" className="page">
      <article className="page__flow">
      <section className="page__head" aria-labelledby="work-h">
        <div className="wrap">
          <h1 id="work-h" data-enter>
            Work. <span className="muted">{projects.length} projects, {from} to {to}.</span>
          </h1>
        </div>
      </section>
      <section className="page__body" aria-label="Projects">
        <div className="wrap">
          <Suspense>
            <WorkIndex projects={projects} disciplines={disciplines} syncUrl headingId="work-h" />
          </Suspense>
        </div>
      </section>
      </article>
    </main>
  );
}
