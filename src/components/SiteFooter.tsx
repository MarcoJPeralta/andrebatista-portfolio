import Link from "next/link";
import type { Discipline, Project, Site } from "@/lib/types";
import { CopyEmail } from "./CopyEmail";
import { LocalTime } from "./LocalTime";

type Props = { site: Site; disciplines: Discipline[]; projects: Project[] };

/**
 * The closing band, on every page: an inverted ground, the question, the email address set at
 * display size (the main action itself, with a copy button beside it), then one quiet row of facts
 * and links, and André's name across the whole width as the last word.
 */
export function SiteFooter({ site, disciplines }: Props) {
  const year = new Date().getFullYear();
  const city = site.location.split(",")[0];
  const [user, domain] = site.email.split("@");
  const elsewhere = [
    { href: site.behance, label: "Behance" },
    { href: site.instagram, label: "Instagram" },
    { href: site.linkedin, label: "LinkedIn" },
  ].filter((l) => l.href);

  return (
    <footer className="footer closing contact ground-inverse" id="contact" aria-labelledby="close-h">
      <div className="wrap contact__wrap">
        <div className="contact__head">
          <p className="t-label contact__kicker">
            <span className="hero3d__dot" aria-hidden="true" />
            {site.availability || "Contact"}
          </p>
          <h2 id="close-h" className="contact__title">
            Have a brief? <span className="muted">Write to André.</span>
          </h2>
        </div>

        <div className="contact__mail">
          <a className="contact__email" href={`mailto:${site.email}`} aria-label={`Email André at ${site.email}`} data-no-transition>
            <span className="contact__email-text">
              {user}
              <wbr />
              <span className="contact__at">@</span>
              {domain}
            </span>
            <span className="contact__email-arrow" aria-hidden="true">
              <svg viewBox="0 0 24 24">
                <path d="M6 18 18 6M8 6h10v10" />
              </svg>
            </span>
          </a>
          <CopyEmail email={site.email} />
        </div>

        <div className="contact__row">
          <dl className="contact__facts">
            <div>
              <dt>Studio</dt>
              <dd>{site.location}</dd>
            </div>
            <div>
              <dt>Local time</dt>
              <dd>
                <LocalTime timeZone="Europe/Lisbon" />
              </dd>
            </div>
          </dl>
          <nav className="contact__links" aria-label="Footer">
            <ul>
              <li>
                <Link href="/work">Work</Link>
              </li>
              {disciplines.slice(0, 5).map((d) => (
                <li key={d.slug}>
                  <Link href={`/work?d=${d.slug}`}>{d.name}</Link>
                </li>
              ))}
              <li>
                <Link href="/about">About</Link>
              </li>
              {elsewhere.map((l) => (
                <li key={l.label}>
                  <a href={l.href} rel="me noopener" target="_blank">
                    {l.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>

      <div className="wrap contact__legal">
        <span>&copy; {year} André Batista</span>
        <span>Designer and creative director in {city}</span>
      </div>
    </footer>
  );
}
