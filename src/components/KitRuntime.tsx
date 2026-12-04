"use client";

// Loads the design kit's two runtime layers from /public/assets as plain modules and re-runs them on
// every client-side page change: motion.js (hover, press, focus, the hero entrance) and moments.js
// (the scroll moments of the home page). Both are idempotent per element.
import { usePathname } from "next/navigation";
import { useEffect } from "react";

type Moments = { mountAll: (root?: ParentNode) => Promise<unknown>; unmountAll: (root?: ParentNode) => void };
type Motion = { refresh: () => void };

const load = <T,>(url: string): Promise<T> => import(/* webpackIgnore: true */ url) as Promise<T>;

export function KitRuntime() {
  const pathname = usePathname();

  useEffect(() => {
    let moments: Moments | null = null;
    let cancelled = false;
    // Let the new page paint first, then hand it to the kit.
    const id = requestAnimationFrame(async () => {
      const [motion, m] = await Promise.all([
        load<Motion>("/assets/motion/motion.js"),
        load<Moments>("/assets/moments/moments.js"),
      ]);
      if (cancelled) return;
      motion.refresh();
      moments = m;
      await m.mountAll(document);
      document.documentElement.dataset.momentsReady = String(document.querySelectorAll("[data-moment]").length);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
      moments?.unmountAll(document);
    };
  }, [pathname]);

  return null;
}
