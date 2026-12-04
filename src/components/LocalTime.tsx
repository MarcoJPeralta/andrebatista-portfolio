"use client";

import { useEffect, useState } from "react";

/** The time where André is, ticking each minute. Rendered after hydration, so server and client never disagree. */
export function LocalTime({ timeZone }: { timeZone: string }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(id);
  }, []);
  if (!now) return <span aria-hidden="true">--:--</span>;
  const time = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit" }).format(now);
  return <time dateTime={now.toISOString()}>{time}</time>;
}
