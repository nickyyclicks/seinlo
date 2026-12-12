import type { Detector } from "../types";

// What a company shows on its own homepage: video, and links to social media. Facts only, from the
// homepage; a company may still have these elsewhere, so the confidence stays moderate.

export const noVideo: Detector = {
  key: "no_video",
  type: "video",
  version: 1,
  needsWebsite: true,
  detect({ company, website: w }) {
    if (!company.website_domain || !w || !w.reachable || !w.home) return "skip";
    const m = w.home.media;
    if (!m) return "skip"; // checked before Seinlo looked at video: check again first
    if (m.videoEmbeds > 0 || m.videoChannels.length > 0) return "none";
    const url = w.finalUrl ?? `https://${w.domain}/`;
    // A homepage with many pictures shows there is something to film; a near-empty page says less.
    const visual = w.home.images >= 6;
    return {
      type: "video",
      detector: "no_video",
      version: 1,
      fingerprint: "no_video",
      summary: `Geen video op de homepage van ${w.domain} en geen link naar een YouTube-, Vimeo- of TikTok-kanaal.`,
      sourceName: "Website van het bedrijf",
      sourceUrl: url,
      evidence: [
        { code: "no_video_embed", label: "geen video op de homepage", url },
        { code: "no_video_channel", label: "geen link naar YouTube, Vimeo of TikTok", url },
        ...(visual ? [{ code: "many_images", label: `${w.home.images} afbeeldingen op de homepage`, value: w.home.images, url }] : []),
      ],
      confidence: visual ? 0.7 : 0.55,
      metadata: { images: w.home.images, socials: m.socials, checkedAt: w.checkedAt },
    };
  },
};

const MAIN = ["Instagram", "Facebook", "LinkedIn", "TikTok"];

export const socialGap: Detector = {
  key: "social_gap",
  type: "social",
  version: 1,
  needsWebsite: true,
  detect({ company, website: w }) {
    if (!company.website_domain || !w || !w.reachable || !w.home) return "skip";
    const m = w.home.media;
    if (!m) return "skip";
    const has = m.socials.filter((s) => MAIN.includes(s));
    if (has.length >= 2) return "none";
    const url = w.finalUrl ?? `https://${w.domain}/`;
    const none = has.length === 0;
    const missing = MAIN.filter((s) => !has.includes(s));
    return {
      type: "social",
      detector: "social_gap",
      version: 1,
      fingerprint: none ? "no_socials" : `only_${has[0].toLowerCase()}`,
      summary: none
        ? `De homepage van ${w.domain} linkt niet naar Instagram, Facebook, LinkedIn of TikTok.`
        : `De homepage van ${w.domain} linkt alleen naar ${has[0]}, niet naar ${missing.join(", ").replace(/, ([^,]*)$/, " of $1")}.`,
      sourceName: "Website van het bedrijf",
      sourceUrl: url,
      evidence: [{ code: none ? "no_social_links" : "one_social_link", label: none ? "geen links naar social media" : `alleen een link naar ${has[0]}`, url }],
      confidence: none ? 0.6 : 0.45,
      metadata: { socials: m.socials, checkedAt: w.checkedAt },
    };
  },
};
