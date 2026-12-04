"use client";

// The client names set large beside one picture. A name with projects on the site links to the
// newest of them and shows how many there are; pointing at it (or focusing it) puts that project's
// picture in the frame, the kit's "peek" pattern (references/sections.md).
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Img, Project } from "@/lib/types";
import { leadImage } from "@/lib/helpers";

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

type Entry = { name: string; projects: Project[]; image: Img | null };

export function ClientList({ clients, projects, exclude = [] }: { clients: string[]; projects: Project[]; exclude?: string[] }) {
  const entries: Entry[] = useMemo(
    () =>
      clients.map((name) => {
        const n = norm(name);
        const list = projects.filter((p) => {
          const c = norm(p.client);
          return ` ${c} `.includes(` ${n} `) || ` ${n} `.includes(` ${c} `);
        });
        const withPicture = list.find((p) => !exclude.includes(p.slug) && leadImage(p)) ?? list[0];
        return { name, projects: list, image: withPicture ? leadImage(withPicture) : null };
      }),
    [clients, projects, exclude],
  );
  const first = entries.findIndex((e) => e.image);
  const [active, setActive] = useState(first);

  return (
    <div className="clients__split">
      <ul className="clients__list" translate="no">
        {entries.map((e, i) => (
          <li key={e.name}>
            {e.projects[0] ? (
              <Link
                href={`/work/${e.projects[0].slug}`}
                className="clients__name"
                data-on={i === active || undefined}
                onPointerEnter={() => e.image && setActive(i)}
                onFocus={() => e.image && setActive(i)}
              >
                {e.name}
                <sup className="clients__sup">
                  {e.projects.length}
                  <span className="sr-only">{e.projects.length === 1 ? " project" : " projects"}</span>
                </sup>
              </Link>
            ) : (
              <span className="clients__name">{e.name}</span>
            )}
          </li>
        ))}
      </ul>
      <div className="clients__frame" aria-hidden="true">
        {entries.map((e, i) =>
          e.image ? (
            <Image
              key={e.name}
              src={e.image.src}
              alt=""
              width={e.image.width}
              height={e.image.height}
              sizes="(max-width: 1023px) 100vw, 1040px"
              data-on={i === active || undefined}
            />
          ) : null,
        )}
      </div>
    </div>
  );
}
