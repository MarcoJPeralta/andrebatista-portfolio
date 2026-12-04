import Link from "next/link";

export default function NotFound() {
  return (
    <main id="top" className="page">
      <article className="page__flow">
      <section className="page__head" aria-labelledby="nf-h">
        <div className="wrap">
          <h1 id="nf-h">
            This page is not here. <span className="muted">The project may have moved or been taken down.</span>
          </h1>
          <div className="btn-row">
            <Link className="btn btn--primary" href="/work">
              See all projects
            </Link>
            <Link className="btn btn--secondary" href="/">
              Go to the home page
            </Link>
          </div>
        </div>
      </section>
      </article>
    </main>
  );
}
