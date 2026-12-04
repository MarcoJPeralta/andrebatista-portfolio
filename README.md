# André Batista: portfolio

The portfolio site of André Batista, designer and creative director in Lisbon. **Next.js** (App Router) on the front, **WordPress** as a headless CMS behind it: André adds and edits projects in wp-admin, and the site updates a few seconds after he saves.

```
 visitors ──► Next.js (Vercel)          reads JSON from the WordPress REST API
                  ▲                      /wp-json/wp/v2/projects, /wp-json/andre/v1/site
                  │ POST /api/revalidate
 André ─────► WordPress (wp-admin)      mu-plugin: wordpress/mu-plugins/andre-portfolio
```

## Run it

```bash
npm install
cp .env.example .env.local      # leave WORDPRESS_URL empty to run on the Behance seed
npm run dev                     # http://localhost:3000
```

With no `WORDPRESS_URL` the site runs on `wordpress/mu-plugins/andre-portfolio/seed-projects.json`: 28 of André's projects copied from his Behance (titles, clients, disciplines and picture links). So the site can be designed and shown before the CMS exists.

| Variable | Example | What for |
|---|---|---|
| `WORDPRESS_URL` | `https://cms.andrebatista.pt` | The WordPress site, no trailing slash |
| `REVALIDATE_SECRET` | a long random string | Must match `ANDRE_REVALIDATE_SECRET` in `wp-config.php` |
| `NEXT_PUBLIC_SITE_URL` | `https://andrebatista.pt` | Share cards and canonical links |

## WordPress setup

1. Create a site (in Local: *Add site → andrebatista*). Settings → Permalinks → **Post name**.
2. Copy `wordpress/mu-plugins/andre-portfolio.php` **and** the `andre-portfolio/` folder into `wp-content/mu-plugins/`.
3. In `wp-config.php`:
   ```php
   define( 'ANDRE_FRONTEND_URL', 'http://localhost:3000' );        // the Next.js site
   define( 'ANDRE_REVALIDATE_SECRET', 'the same as REVALIDATE_SECRET' );
   ```
4. wp-admin → **Projects → Import from Behance** → *Import the projects*. It copies the 28 projects and their pictures into the media library, two at a time, and carries on by itself. (Or from the command line: `wp andre import`.)
5. Set `WORDPRESS_URL` in `.env.local` and restart `npm run dev`.

No other plugins are needed (no ACF, no WPGraphQL).

### What the mu-plugin adds

- **Projects** (custom post type `project`, REST base `projects`) with title, text (block editor), excerpt (the summary), featured image (the cover, in lists) and **Order** (Page attributes: lower comes first).
- **Disciplines** taxonomy: Branding, Campaigns, Events, Spaces, Product. They become the filters on /work.
- **Project details** box: client, year, role, credits (one per line, `Photography — Name`), Behance link, *Featured* (home page), **hero image** and a sortable **gallery** picked from the media library.
- **Projects → Site settings**: the home headline, intro and statement, the about text, portrait, experience, client list and contacts. Served at `/wp-json/andre/v1/site`.
- **Revalidation**: on every save, publish, unpublish or settings change it POSTs to `ANDRE_FRONTEND_URL/api/revalidate`.
- **Headless**: the WordPress theme redirects to the Next.js site; "View project" in wp-admin opens the real page.

## Structure

```
src/
├── app/
│   ├── page.tsx                 /              hero, selected work, statement, chapters, clients
│   ├── work/page.tsx            /work          the full index: filter + list/grid, state in the URL
│   ├── work/[slug]/page.tsx     /work/…        project: facts, hero, text, gallery + lightbox, next
│   ├── about/page.tsx           /about
│   └── api/revalidate/route.ts  called by WordPress
├── components/                  SiteNav (mega menu), WorkIndex, Gallery, ClientList, SiteFooter, KitRuntime
├── lib/wordpress.ts             the only code that talks to WordPress (falls back to lib/seed.ts)
└── styles/
    ├── kit/                     the taste-skill design kit (system, layout, motion, cards): do not edit
    └── site.css                 this site's own layer
public/assets/                   the kit's runtime modules: motion layer and the two scroll moments
wordpress/                       the mu-plugin, its Behance seed and an optional docker-compose
```

## Design

Built with the `design-taste-frontend` skill (its dealers, kit and finish gate), with an editorial, photography-first direction inspired by the Runway DESIGN.md from `awesome-design-md`. Reviewed against the Web Interface Guidelines.

- **Deal**: kind *service*; hero *photo*; palette *putty-black-teal* (`#dedad3` stone ground, `#0a0a0a` ink, `#256f82` teal); one typeface, *Schibsted Grotesk*; arrow buttons; mega nav; photo close; arc mark.
- **Interactions**: the work index's picture follows the pointer; filter and list/grid switches animate with the View Transitions API and are kept in the URL; the statement lights up word by word as you scroll; four photo chapters wipe one into the next; client names swap the picture beside them; the gallery opens full screen with arrow keys, swipe and Escape. Everything rests under `prefers-reduced-motion`.

## Deploy

Vercel for Next.js (set the three variables), and any PHP host for WordPress (e.g. `cms.andrebatista.pt`). WordPress must be online before the first Vercel build, because the build reads it.
