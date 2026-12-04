"use client";

// The page change: two curtains with curved edges sweep up over the page, the accent first and
// the ink right behind it, carrying the name of where you are going. The route changes while the
// page is covered, then the curtains carry on upward and uncover the new page. About 0.8 s from
// click to the new page settling; the next route is already being fetched while the curtain
// rises. Reduced motion, or a click with a modifier key: an ordinary navigation.
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";

type Props = { titles: Record<string, string>; disciplines: Record<string, string> };

const EASE_IN = "cubic-bezier(.76, 0, .24, 1)";
const COVER_MS = 380;
const REVEAL_MS = 520;

export function PageTransitions({ titles, disciplines }: Props) {
  const router = useRouter();
  const busy = useRef(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const labelFor = (url: URL) => {
      const p = url.pathname.replace(/\/$/, "") || "/";
      if (p === "/") return { k: "Home", t: "André Batista" };
      if (p === "/about") return { k: "About", t: "About André" };
      if (p === "/work") {
        const d = url.searchParams.get("d");
        return { k: "Index", t: d && disciplines[d] ? disciplines[d] : "All work" };
      }
      const slug = p.match(/^\/work\/([^/]+)$/)?.[1];
      if (slug) return { k: "Project", t: titles[slug] ?? "Project" };
      return { k: "", t: "" };
    };

    const play = async (url: URL) => {
      const el = root.current;
      if (!el || busy.current) return router.push(url.pathname + url.search + url.hash);
      busy.current = true;
      const [a, b] = Array.from(el.querySelectorAll<HTMLElement>(".curtain__panel"));
      const label = el.querySelector<HTMLElement>(".curtain__label")!;
      const { k, t } = labelFor(url);
      label.querySelector(".curtain__k")!.textContent = k;
      label.querySelector(".curtain__t")!.textContent = t;
      el.dataset.on = "1";


      const up = (p: HTMLElement, delay: number) =>
        p.animate([{ transform: "translate3d(0, 100%, 0)" }, { transform: "translate3d(0, -18%, 0)" }], {
          duration: COVER_MS,
          delay,
          easing: EASE_IN,
          fill: "forwards",
        }).finished;
      const words = label.animate(
        [
          { opacity: 0, transform: "translate3d(0, 40px, 0)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 320, delay: COVER_MS - 60, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" },
      );

      const target = url.pathname + url.search;
      // the route is prefetched on click; it is swapped in only once the page is fully covered
      await Promise.all([up(a, 0), up(b, 70)]);
      router.push(target + url.hash);
      // the new route is in place once the address shows it and the page has painted once more
      const start = performance.now();
      while (location.pathname + location.search !== target && performance.now() - start < 3000) {
        await new Promise((r) => setTimeout(r, 16));
      }
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      scrollTo(0, 0);
      await words.finished.catch(() => {});

      const away = (p: HTMLElement, delay: number) =>
        p.animate([{ transform: "translate3d(0, -18%, 0)" }, { transform: "translate3d(0, -120%, 0)" }], {
          duration: REVEAL_MS,
          delay,
          easing: EASE_IN,
          fill: "forwards",
        }).finished;
      label.animate(
        [
          { opacity: 1, transform: "none" },
          { opacity: 0, transform: "translate3d(0, -60px, 0)" },
        ],
        { duration: 260, easing: EASE_IN, fill: "forwards" },
      );
      await Promise.all([away(b, 0), away(a, 80)]);
      el.dataset.on = "";
      el.getAnimations({ subtree: true }).forEach((an) => an.cancel());
      busy.current = false;
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href || a.target === "_blank" || a.hasAttribute("download") || a.dataset.noTransition !== undefined) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname.startsWith("/api/")) return;
      if (url.pathname === location.pathname && url.search === location.search) return; // a hash on this page
      if (url.pathname === location.pathname && url.pathname === "/work") return; // the index filters itself
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      e.preventDefault(); // Next's <Link> sees this and leaves the navigation to us
      router.prefetch(url.pathname + url.search);
      play(url);
    };
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [router, titles, disciplines]);

  return (
    <div className="curtain" ref={root} aria-hidden="true">
      <div className="curtain__panel curtain__panel--a" />
      <div className="curtain__panel curtain__panel--b" />
      <div className="curtain__label">
        <span className="curtain__k" />
        <span className="curtain__t" />
      </div>
    </div>
  );
}
