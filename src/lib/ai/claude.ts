import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { requireEnv } from "@/lib/env.server";
import { createAdminClient } from "@/lib/supabase/admin";

// Claude is the only AI provider in Seinlo (paid API, not used for training). The free website check for
// visitors will use Claude too: free Gemini may not be offered to users in the EU.
export const CLAUDE_MODEL = "claude-opus-5-5";

// ---------- Spending limit ----------
// Every AI call is counted (table ai_usage). Above the monthly limit (AI_MONTHLY_LIMIT_USD, default 100
// dollar) no new AI work starts until the next month; the owner gets an e-mail at 80% and at 100%.

export class AiBudgetError extends Error {
  constructor() { super("Seinlo heeft de AI-limiet van deze maand bereikt. Probeer het later opnieuw of neem contact op."); }
}

// Dollars per million tokens (input, output) and per web search.
const PRICES: Record<string, [number, number]> = {
  "claude-opus-5-5": [4, 20],
  "claude-sonnet-5-5": [2, 10],
  "claude-haiku-5-5": [0.1, 0.5],
};
const SEARCH_USD = 0.01;
type Usage = {
  input_tokens?: number; output_tokens?: number; cache_read_input_tokens?: number | null; cache_creation_input_tokens?: number | null;
  server_tool_use?: { web_search_requests?: number } | null;
};

export function costOf(model: string, u: Usage | undefined) {
  if (!u) return 0;
  const [inp, out] = PRICES[model] ?? [4, 20];
  const input = (u.input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) * 1.25 + (u.cache_read_input_tokens ?? 0) * 0.1;
  return (input * inp + (u.output_tokens ?? 0) * out) / 1_000_000 + (u.server_tool_use?.web_search_requests ?? 0) * SEARCH_USD;
}

const limit = () => Number(process.env.AI_MONTHLY_LIMIT_USD) || 100;
const usd = (n: number) => `${n.toFixed(2)} dollar`;
const monthStart = () => {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString();
};
let cached: { at: number; spent: number } | null = null;

async function spentThisMonth() {
  if (cached && Date.now() - cached.at < 60_000) return cached.spent;
  const { data, error } = await createAdminClient().rpc("ai_spend_since", { since: monthStart() });
  if (error) {
    console.error("ai budget", error.message);
    return cached?.spent ?? 0;
  }
  cached = { at: Date.now(), spent: Number(data) || 0 };
  return cached.spent;
}

async function checkBudget() {
  const spent = await spentThisMonth();
  if (spent < limit()) return;
  const { alertOwnerOnce } = await import("@/lib/ops/alerts");
  await alertOwnerOnce("ai-100", "Seinlo: AI-limiet bereikt",
    `De AI-kosten van deze maand zijn ${usd(spent)}, de limiet is ${usd(limit())}. Nieuwe AI-taken worden geweigerd tot volgende maand. Verhoog AI_MONTHLY_LIMIT_USD in Hostinger als je wilt doorgaan.`);
  throw new AiBudgetError();
}

async function record(model: string, u: Usage | undefined) {
  const cost = costOf(model, u);
  if (cached) cached.spent += cost;
  try {
    await createAdminClient().from("ai_usage").insert({
      model, input_tokens: u?.input_tokens ?? 0, output_tokens: u?.output_tokens ?? 0,
      searches: u?.server_tool_use?.web_search_requests ?? 0, cost_usd: cost,
    });
    const spent = await spentThisMonth();
    if (spent >= limit() * 0.8) {
      const { alertOwnerOnce } = await import("@/lib/ops/alerts");
      await alertOwnerOnce("ai-80", "Seinlo: 80% van de AI-limiet", `De AI-kosten van deze maand zijn ${usd(spent)} van de limiet van ${usd(limit())}.`);
    }
  } catch (e) {
    console.error("ai usage", (e as Error).message);
  }
}

type Call = (args: { model: string }, ...rest: unknown[]) => Promise<{ usage?: Usage }>;

// Wraps a call: check the budget first, count the cost after.
function tracked(fn: Call): Call {
  return async (args, ...rest) => {
    await checkBudget();
    const res = await fn(args, ...rest);
    await record(args.model, res?.usage);
    return res;
  };
}

let client: Anthropic | null = null;
export function claude(): Anthropic {
  if (client) return client;
  const c = new Anthropic({ apiKey: requireEnv("ANTHROPIC_API_KEY"), maxRetries: 2, timeout: 120_000 });
  const messages = c.messages as unknown as { create: Call };
  const beta = c.beta.messages as unknown as { parse: Call };
  messages.create = tracked(messages.create.bind(c.messages));
  beta.parse = tracked(beta.parse.bind(c.beta.messages));
  client = c;
  return client;
}
