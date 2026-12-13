import "server-only";
import { requireEnv } from "@/lib/env.server";

// A small wrapper around the Mollie API (https://docs.mollie.com). No extra package needed.
const BASE = "https://api.mollie.com/v2";

export class MollieError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function call<T>(method: "GET" | "POST" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T> {
  const res = await fetch(BASE + path, {
    method,
    headers: { Authorization: `Bearer ${requireEnv("MOLLIE_API_KEY")}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) throw new MollieError(res.status, String(json.detail ?? json.title ?? `Mollie gaf fout ${res.status}`));
  return json as T;
}

type Amount = { currency: string; value: string };

export type MolliePayment = {
  id: string;
  status: "open" | "pending" | "authorized" | "paid" | "canceled" | "expired" | "failed";
  amount: Amount;
  sequenceType: "oneoff" | "first" | "recurring";
  customerId?: string;
  subscriptionId?: string;
  paidAt?: string;
  metadata?: Record<string, string> | null;
  _links: { checkout?: { href: string } };
};

export type MollieSubscription = { id: string; status: string; nextPaymentDate?: string };

export const createCustomer = (input: { name: string; email: string; metadata: Record<string, string> }) =>
  call<{ id: string }>("POST", "/customers", input);

export const createPayment = (input: {
  amount: Amount;
  description: string;
  redirectUrl: string;
  webhookUrl?: string;
  customerId: string;
  sequenceType: "first";
  locale: "nl_NL";
  metadata: Record<string, string>;
}) => call<MolliePayment>("POST", "/payments", input);

export const getPayment = (id: string) => call<MolliePayment>("GET", `/payments/${encodeURIComponent(id)}`);

export const createSubscription = (
  customerId: string,
  input: { amount: Amount; interval: string; startDate: string; description: string; webhookUrl?: string; metadata: Record<string, string> },
) => call<MollieSubscription>("POST", `/customers/${encodeURIComponent(customerId)}/subscriptions`, input);

export const updateSubscription = (customerId: string, subscriptionId: string, input: { amount: Amount; description: string }) =>
  call<MollieSubscription>("PATCH", `/customers/${encodeURIComponent(customerId)}/subscriptions/${encodeURIComponent(subscriptionId)}`, input);

// Stopping an already stopped subscription is fine.
export async function cancelSubscription(customerId: string, subscriptionId: string) {
  try {
    await call("DELETE", `/customers/${encodeURIComponent(customerId)}/subscriptions/${encodeURIComponent(subscriptionId)}`);
  } catch (e) {
    if (e instanceof MollieError && (e.status === 404 || e.status === 410 || e.status === 422)) return;
    throw e;
  }
}

// Mollie cannot reach a computer at home, so webhooks are only sent on the real website.
export const webhookUrlFor = (origin: string) =>
  /^https:\/\//.test(origin) && !/localhost|127\.0\.0\.1/.test(origin) ? `${origin}/api/mollie/webhook` : undefined;
