"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { Menu } from "lucide-react";
import { Logo } from "./Logo";

export const SITE_PAGES = [
  { href: "/hoe-het-werkt", label: "Hoe het werkt" },
  { href: "/signalen", label: "Signalen" },
  { href: "/websitecheck", label: "Websitecheck" },
  { href: "/prijzen", label: "Prijzen" },
  { href: "/verantwoord", label: "Verantwoord" },
];

export function SiteHeader() {
  const path = usePathname();
  const menu = useRef<HTMLDetailsElement>(null);
  // Close the phone menu after navigating.
  useEffect(() => {
    if (menu.current) menu.current.open = false;
  }, [path]);
  // Escape closes the phone menu.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && menu.current?.open) { menu.current.open = false; menu.current.querySelector("summary")?.focus(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className="sn-topbar sn-topbar--v4">
      <Link href="/" className="sn-topbar__logo" aria-label="Seinlo, naar de homepage">
        <Logo height={30} />
      </Link>
      <nav className="sn-topbar__links" aria-label="Website">
        {SITE_PAGES.map((p) => (
          <Link key={p.href} href={p.href} aria-current={path === p.href ? "page" : undefined}>
            {p.label}
          </Link>
        ))}
      </nav>
      <div className="sn-topbar__actions">
        <Link href="/inloggen" className="sn-pbtn sn-pbtn--line">Inloggen</Link>
        <Link href="/aanmelden" className="sn-pbtn sn-pbtn--ink">Probeer 14 dagen gratis</Link>
      </div>
      <details className="sn-menu" ref={menu}>
        <summary aria-label="Menu">
          <Menu strokeWidth={2} aria-hidden="true" />
        </summary>
        <nav className="sn-menu__panel" aria-label="Website">
          {SITE_PAGES.map((p) => (
            <Link key={p.href} href={p.href} aria-current={path === p.href ? "page" : undefined}>
              {p.label}
            </Link>
          ))}
          <Link href="/inloggen">Inloggen</Link>
          <Link href="/aanmelden" className="sn-pbtn sn-pbtn--ink sn-pbtn--lg sn-pbtn--block">Probeer 14 dagen gratis</Link>
        </nav>
      </details>
    </header>
  );
}
