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

// A short message from anywhere in the app ("Lead bewaard"), shown by the one ToastHost in the app
// layout. It stays visible when the component that sent it is replaced by a page refresh.
export function toast(text: string, tone: "ok" | "error" = "ok") {
  window.dispatchEvent(new CustomEvent("sn-toast", { detail: { text, tone } }));
}

export function ToastHost() {
  const [msg, setMsg] = useState<{ text: string; tone: "ok" | "error"; at: number } | null>(null);
  useEffect(() => {
    const on = (e: Event) => setMsg({ ...(e as CustomEvent<{ text: string; tone: "ok" | "error" }>).detail, at: Date.now() });
    window.addEventListener("sn-toast", on);
    return () => window.removeEventListener("sn-toast", on);
  }, []);
  return <DoneToast stamp={msg?.at ?? null} text={msg?.text ?? ""} tone={msg?.tone} />;
}

// True once something has been busy for longer than `ms`: then the page can say what to do.
export function useSlow(busy: boolean, ms = 15000) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!busy) { setSlow(false); return; }
    const t = setTimeout(() => setSlow(true), ms);
    return () => clearTimeout(t);
  }, [busy, ms]);
  return slow;
}
