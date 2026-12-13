"use client";

export function PrintButton() {
  return (
    <button type="button" className="sn-btn sn-btn--secondary sn-btn--small" onClick={() => window.print()}>
      Bewaar als pdf
    </button>
  );
}
