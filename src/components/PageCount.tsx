"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Counts a visit to a website page (see /api/pv): no cookie and nothing stored in the browser.
export function PageCount() {
  const path = usePathname();
  useEffect(() => {
    const body = JSON.stringify({ path, ref: document.referrer });
    if (!navigator.sendBeacon?.("/api/pv", new Blob([body], { type: "application/json" }))) {
      fetch("/api/pv", { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {});
    }
  }, [path]);
  return null;
}
