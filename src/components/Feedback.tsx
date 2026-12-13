"use client";

import { useEffect, useState } from "react";
import { Check, LoaderCircle } from "lucide-react";

// Clear feedback while something is busy and when it is done. The toast appears at the bottom of the
// screen, so it is seen even when the button that started it is far down the page.

export function Spinner({ label }: { label?: string }) {
  return <LoaderCircle className="sn-spin" aria-hidden={label ? undefined : true} aria-label={label} />;
}

// Shows `text` for a few seconds each time `stamp` changes (use a counter or a time).
export function DoneToast({ stamp, text, tone = "ok" }: { stamp: number | string | null; text: string; tone?: "ok" | "error" }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!stamp) return;
    setOpen(true);
    const t = setTimeout(() => setOpen(false), 4500);
    return () => clearTimeout(t);
  }, [stamp]);
  return (
    <div className={`sn-toast${open ? " is-open" : ""}${tone === "error" ? " sn-toast--error" : ""}`} role="status" aria-live="polite">
      {open && <><Check aria-hidden="true" />{text}</>}
    </div>
  );
}
