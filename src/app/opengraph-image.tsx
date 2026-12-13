import { ImageResponse } from "next/og";

// The picture shown when someone shares a Seinlo link (WhatsApp, LinkedIn, Slack).
export const alt = "Seinlo: je volgende klant gaf vandaag een signaal";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72,
        // Same colours as the g-mix panel and --ink in the design system (CSS variables cannot be used here).
        backgroundColor: "#F3F5FA",
        backgroundImage: "radial-gradient(80% 90% at 0% 0%, #C9DAFF 0%, transparent 60%), radial-gradient(70% 80% at 100% 10%, #FFD2C0 0%, transparent 60%), radial-gradient(80% 90% at 60% 100%, #C4EEDB 0%, transparent 60%)", color: "#12151C", fontFamily: "sans-serif" }}>
        <div style={{ fontSize: 44, fontWeight: 700 }}>seinlo</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.05, maxWidth: 900 }}>Je volgende klant gaf vandaag een signaal.</div>
          <div style={{ fontSize: 30, maxWidth: 900, opacity: 0.8 }}>Elke week de bedrijven die nu marketinghulp nodig hebben, met de reden en je eerste bericht.</div>
        </div>
      </div>
    ),
    size,
  );
}
