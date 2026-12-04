"use client";

// The work index: a list of projects where a picture of the project under the pointer follows the
// pointer (the page's signature interaction), a grid view of the same projects, and a filter by
// discipline. The filter and the view live in the URL (?d=branding&view=grid) so they can be shared.
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Discipline, Project } from "@/lib/types";
import { thumbImage } from "@/lib/helpers";

type View = "list" | "grid";
type Props = {
  projects: Project[];
  disciplines: Discipline[];
  /** Home shows a short list and no URL state; /work shows everything. */
  limit?: number;
  syncUrl?: boolean;
  headingId?: string;
};

function withTransition(update: () => void) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (doc.startViewTransition && !reduced) {
    // The rows carry their own names only during a filter change (see site.css), so a page change
    // still moves the whole page as one.
    document.documentElement.dataset.vt = "filter";
    const vt = doc.startViewTransition(() => flushSync(update)) as { finished?: Promise<void> };
    vt.finished?.finally(() => delete document.documentElement.dataset.vt);
  } else update();
}

export function WorkIndex({ projects, disciplines, limit, syncUrl = false, headingId }: Props) {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [filter, setFilter] = useState<string>(syncUrl ? params.get("d") ?? "all" : "all");
  const [view, setView] = useState<View>(syncUrl && params.get("view") === "grid" ? "grid" : "list");

  // Follow the URL when the visitor uses the back button or a footer link to another discipline.
  useEffect(() => {
    if (!syncUrl) return;
    setFilter(params.get("d") ?? "all");
    setView(params.get("view") === "grid" ? "grid" : "list");
  }, [params, syncUrl]);

  const shown = useMemo(() => {
    const list = filter === "all" ? projects : projects.filter((p) => p.disciplines.some((d) => d.slug === filter));
    return limit ? list.slice(0, limit) : list;
  }, [projects, filter, limit]);

  const update = (next: { d?: string; view?: View }) => {
    withTransition(() => {
      if (next.d !== undefined) setFilter(next.d);
      if (next.view !== undefined) setView(next.view);
    });
    if (syncUrl) {
      const q = new URLSearchParams(params.toString());
      const d = next.d ?? filter;
      const v = next.view ?? view;
      if (d === "all") q.delete("d");
      else q.set("d", d);
      if (v === "list") q.delete("view");
      else q.set("view", v);
      router.replace(`${pathname}${q.size ? `?${q}` : ""}`, { scroll: false });
    }
  };

  const count = (slug: string) => projects.filter((p) => slug === "all" || p.disciplines.some((d) => d.slug === slug)).length;

  return (
    <div className="wi" data-view={view}>
      <div className="wi__bar">
        <div className="wi__filters" role="group" aria-label="Filter by discipline" aria-describedby={headingId}>
          {[{ slug: "all", name: "All" }, ...disciplines].map((d) => (
            <button
              key={d.slug}
              type="button"
              className="wi__chip"
              aria-pressed={filter === d.slug}
              onClick={() => update({ d: d.slug })}
            >
              {d.name}
              <span className="wi__count">{count(d.slug)}</span>
            </button>
          ))}
        </div>
        <div className="wi__views" role="group" aria-label="View">
          <button type="button" className="wi__view" aria-pressed={view === "list"} onClick={() => update({ view: "list" })}>
            List
          </button>
          <button type="button" className="wi__view" aria-pressed={view === "grid"} onClick={() => update({ view: "grid" })}>
            Grid
          </button>
        </div>
      </div>

      {view === "list" ? <ListView projects={shown} /> : <GridView projects={shown} />}
      <p className="sr-only" aria-live="polite">
        {shown.length} projects shown
      </p>
    </div>
  );
}

/* ---------- List: rows, with the project's picture following the pointer ---------- */

function ListView({ projects }: { projects: Project[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const peek = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number>(-1);
  const pos = useRef({ x: 0, y: 0, tx: 0, ty: 0, raf: 0 });

  const tick = useCallback(() => {
    const p = pos.current;
    p.x += (p.tx - p.x) * 0.18;
    p.y += (p.ty - p.y) * 0.18;
    if (peek.current) peek.current.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
    if (Math.abs(p.tx - p.x) > 0.3 || Math.abs(p.ty - p.y) > 0.3) p.raf = requestAnimationFrame(tick);
    else p.raf = 0;
  }, []);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !ref.current) return;
    const box = ref.current.getBoundingClientRect();
    const p = pos.current;
    p.tx = e.clientX - box.left;
    p.ty = e.clientY - box.top;
    if (active === -1) {
      p.x = p.tx;
      p.y = p.ty;
    }
    if (!p.raf) p.raf = requestAnimationFrame(tick);
  };

  useEffect(() => () => cancelAnimationFrame(pos.current.raf), []);

  return (
    <div className="wi__listwrap" ref={ref} onPointerMove={onMove} onPointerLeave={() => setActive(-1)} data-active={active > -1 || undefined}>
    <ol className="wi__list">
      {projects.map((p, i) => {
        const t = thumbImage(p);
        return (
          <li key={p.slug} style={{ "--vt": `wi-${p.slug}` } as React.CSSProperties}>
            <Link
              href={`/work/${p.slug}`}
              className="wi__row"
              data-on={active === i || undefined}
              onPointerEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(-1)}
            >
              <span className="wi__thumb" aria-hidden="true">
                {t && <Image src={t.src} alt="" width={t.width} height={t.height} sizes="128px" />}
              </span>
              <span className="wi__title">{p.title}</span>
              <span className="wi__client">{p.client}</span>
              <span className="wi__disc">{p.disciplines.map((d) => d.name).join(", ")}</span>
              <span className="wi__year">{p.year || ""}</span>
            </Link>
          </li>
        );
      })}
    </ol>
      <div className="wi__peek" ref={peek} aria-hidden="true">
        {projects.map((p, i) => {
          const t = thumbImage(p);
          return t ? (
            <Image
              key={p.slug}
              src={t.src}
              alt=""
              width={t.width}
              height={t.height}
              sizes="720px"
              data-on={active === i || undefined}
              loading={i < 6 ? "eager" : "lazy"}
            />
          ) : null;
        })}
      </div>
    </div>
  );
}

/* ---------- Grid: cards with the cover ---------- */

function GridView({ projects }: { projects: Project[] }) {
  return (
    <ul className="wi__grid">
      {projects.map((p, i) => {
        const t = thumbImage(p);
        return (
          <li key={p.slug} style={{ "--vt": `wi-${p.slug}` } as React.CSSProperties}>
            <Link href={`/work/${p.slug}`} className="wi__card">
              <span className="wi__media m-zoom">
                {t && <Image src={t.src} alt={t.alt} width={t.width} height={t.height} sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 420px" priority={i < 3} />}
              </span>
              <span className="wi__meta">
                <span className="wi__title">{p.title}</span>
                <span className="wi__sub">
                  {p.client}
                  {p.year ? ` · ${p.year}` : ""}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
