"use client";

import { useEffect, useState } from "react";
import { contactPageData } from "@/content/contact/data";

/**
 * Your local time, e.g. "18:04 EDT, Indianapolis" (24-hour), so someone in another
 * time zone can tell when you're likely to reply. Rendered in the browser
 * only (a time written on the server would no longer match when the page
 * hydrates); until then the line keeps its height, so nothing shifts. It
 * changes on the minute; the zone's abbreviation follows daylight saving.
 * Set like the fine print (small, quiet, right-aligned); `className` only
 * places it.
 */
export function LocalTime({ className = "" }: { className?: string }) {
  const { timeZone, place } = contactPageData.localTime;
  const [now, setNow] = useState<string | null>(null);

  useEffect(() => {
    const format = new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
      timeZone,
      timeZoneName: "short",
    });
    const update = () => setNow(format.format(new Date()));
    update();
    let interval: number | undefined;
    const timeout = window.setTimeout(
      () => {
        update();
        interval = window.setInterval(update, 60_000);
      },
      60_000 - (Date.now() % 60_000),
    );
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, [timeZone]);

  return (
    <p className={`text-right text-sm tabular-nums text-ink-3 ${className}`}>
      {now ? `${now}, ${place}` : " "}
    </p>
  );
}
