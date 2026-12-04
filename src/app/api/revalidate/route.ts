// Called by the WordPress mu-plugin whenever a project or the site settings are saved.
// POST { paths: ["/", "/work", "/work/some-project"] } with the header x-revalidate-secret.
import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

export async function POST(req: NextRequest) {
  const secret = process.env.REVALIDATE_SECRET;
  if (!secret || req.headers.get("x-revalidate-secret") !== secret) {
    return NextResponse.json({ ok: false, error: "Wrong or missing secret" }, { status: 401 });
  }

  let paths: string[] = [];
  try {
    const body = (await req.json()) as { paths?: unknown };
    if (Array.isArray(body.paths)) paths = body.paths.filter((p): p is string => typeof p === "string" && p.startsWith("/"));
  } catch {
    // An empty body still refreshes everything below.
  }

  // Every WordPress response is tagged, so one call drops the cached data for all pages.
  revalidateTag("wordpress");
  for (const p of new Set(["/", ...paths])) revalidatePath(p);
  revalidatePath("/", "layout");

  return NextResponse.json({ ok: true, revalidated: paths, at: new Date().toISOString() });
}
