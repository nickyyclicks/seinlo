import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Fonts are bundled in src/app/fonts so the build never needs to reach Google Fonts.
const display = localFont({
  src: "./fonts/BricolageGrotesque-latin.woff2",
  weight: "400 600",
  display: "swap",
  variable: "--font-display",
});
const sans = localFont({
  src: "./fonts/InstrumentSans-latin.woff2",
  weight: "400 600",
  display: "swap",
  variable: "--font-sans",
});

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://seinlo.com";
const DESCRIPTION = "Seinlo laat marketingbureaus en freelancers elke week zien welke Nederlandse bedrijven nu marketinghulp nodig hebben, waarom, en wat je als eerste zegt.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: "Seinlo: je volgende klant gaf vandaag een signaal",
  description: DESCRIPTION,
  applicationName: "Seinlo",
  alternates: { canonical: "./" },
  openGraph: { type: "website", locale: "nl_NL", siteName: "Seinlo", title: "Seinlo: je volgende klant gaf vandaag een signaal", description: DESCRIPTION, url: "./" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { colorScheme: "light" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="nl" className={`${display.variable} ${sans.variable}`}>
      <head>
        <meta name="color-scheme" content="light" />
      </head>
      <body className="sn-root">{children}</body>
    </html>
  );
}
