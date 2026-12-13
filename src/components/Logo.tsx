/* eslint-disable @next/next/no-img-element */
// The wordmark "seinl" with the signal-light o. 28px high in the app bar, never smaller than 20px.
export function Logo({ white = false, height = 28 }: { white?: boolean; height?: number }) {
  return (
    <img
      className="sn-logo"
      src={white ? "/brand/seinlo-lockup-white.svg" : "/brand/seinlo-lockup.svg"}
      alt="Seinlo"
      height={height}
      width={Math.round((height * 2294) / 840)}
    />
  );
}
