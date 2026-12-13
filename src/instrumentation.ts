// Next.js calls this for every error on the server. It is recorded and the owner gets an e-mail.
export async function onRequestError(err: unknown, request: { path: string }, context: { routePath?: string }) {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { reportError } = await import("@/lib/ops/alerts");
  const e = err as Error & { digest?: string };
  await reportError(`${e?.name ?? "Error"}: ${e?.message ?? String(err)}`, context.routePath ?? request.path, e?.digest ?? null);
}
