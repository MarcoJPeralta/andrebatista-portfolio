"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Discipline, Project } from "@/lib/types";
import { leadImage } from "@/lib/helpers";
import { ThemeToggle } from "./ThemeToggle";

type Props = { email: string; disciplines: Discipline[]; latest: Project[]; count: number };

const Chevron = () => (
  <svg className="chev" viewBox="0 0 12 12" aria-hidden="true">
    <path d="M3 4.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function SiteNav({ email, disciplines, latest, count }: Props) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [workOpen, setWorkOpen] = useState(false);
  // The desktop mega menu opens on :hover and :focus-within (the kit's CSS). After a click inside it,
  // the pointer is still over it and the clicked link still has focus, so it would stay open over the
  // next page: "dismissed" hides it until the pointer leaves the item or focus comes back to it.
  const [dismissed, setDismissed] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const card = latest[0];
  const cardImg = card ? leadImage(card) : null;

  // Close the phone sheet and the mega menu whenever the page changes.
  useEffect(() => {
    setOpen(false);
    setWorkOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setWorkOpen(false);
        setDismissed(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("nav-open", open);
  }, [open]);

  const current = (href: string) => (pathname === href || (href !== "/" && pathname.startsWith(href)) ? "page" : undefined);

  return (
    <header className={`nav${open ? " is-open" : ""}`} ref={ref}>
      <div className="wrap nav__bar">
        <a className="skip-link" href="#top">
          Skip to content
        </a>
        <Link className="nav__logo" href="/" translate="no">
          <span className="mark" data-mark="arc" aria-hidden="true" />
          André Batista
        </Link>
        <nav className="nav__links" aria-label="Main">
          <div
            className={`nav__item${workOpen ? " is-open" : ""}`}
            data-dismissed={dismissed || undefined}
            onClickCapture={(e) => {
              const link = (e.target as Element).closest("a");
              if (!link) return;
              // the phone's first tap on "Work" only unfolds the list: keep it
              if (open && !workOpen && link.classList.contains("nav__link")) return;
              setDismissed(true);
              requestAnimationFrame(() => (document.activeElement as HTMLElement | null)?.blur());
            }}
            onPointerLeave={() => setDismissed(false)}
            onFocus={(e) => {
              // a keyboard user tabbing back in gets the menu again (the click blurred the old link)
              if (e.target.matches(":focus-visible")) setDismissed(false);
            }}
          >
            <Link
              className="nav__link"
              href="/work"
              aria-current={current("/work")}
              aria-expanded={workOpen}
              onClick={(e) => {
                // On a phone the first tap opens the disciplines; the second goes to the page.
                if (open && !workOpen) {
                  e.preventDefault();
                  setWorkOpen(true);
                }
              }}
            >
              Work <Chevron />
            </Link>
            <div className="nav__menu">
              <div className="wrap grid">
                <div className="menu-col span-3">
                  <p className="t-label">Disciplines</p>
                  {disciplines.map((d) => (
                    <Link key={d.slug} href={`/work?d=${d.slug}`}>
                      {d.name}
                      <span>{disciplineLine[d.slug] ?? "Projects"}</span>
                    </Link>
                  ))}
                </div>
                <div className="menu-col span-3">
                  <p className="t-label">Latest</p>
                  {latest.map((p) => (
                    <Link key={p.slug} href={`/work/${p.slug}`}>
                      {p.title}
                      <span>{p.client}</span>
                    </Link>
                  ))}
                  <Link href="/work">
                    All {count} projects<span>The full index, by year</span>
                  </Link>
                </div>
                {card && cardImg && (
                  <Link className="menu-card span-4 start-9" href={`/work/${card.slug}`}>
                    <div className="panel m-zoom">
                      <Image className="frame__img" src={cardImg.src} alt={cardImg.alt} width={cardImg.width} height={cardImg.height} sizes="400px" />
                    </div>
                    <span className="t-card">{card.title}</span>
                    <span className="t-small muted">{card.summary}</span>
                  </Link>
                )}
              </div>
            </div>
          </div>
          <div className="nav__item">
            <Link className="nav__link" href="/about" aria-current={current("/about")}>
              About
            </Link>
          </div>
          <div className="nav__item">
            <a className="nav__link" href="#contact" onClick={() => setOpen(false)}>
              Contact
            </a>
          </div>
        </nav>
        <div className="nav__actions">
          <ThemeToggle />
          <a className="btn btn--primary" href={`mailto:${email}`}>
            Email André
          </a>
        </div>
        <ThemeToggle className="theme-toggle--bar" />
        <button
          className="nav__toggle"
          type="button"
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Menu"}
          onClick={() => setOpen((o) => !o)}
        >
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            {open ? (
              <path d="M4 4l10 10M14 4L4 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            ) : (
              <path d="M2 5h14M2 13h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            )}
          </svg>
        </button>
      </div>
    </header>
  );
}

const disciplineLine: Record<string, string> = {
  branding: "Names, logos, identities",
  campaigns: "Posters, social, film",
  events: "Launches, parties, festivals",
  spaces: "Stands, lounges, offices",
  product: "Objects and vehicles",
};
