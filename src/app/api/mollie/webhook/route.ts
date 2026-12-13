import { NextResponse, type NextRequest } from "next/server";
import { processPayment } from "@/lib/billing-server/process";
import { publicOrigin } from "@/lib/url";

export const dynamic = "force-dynamic";

// Mollie calls this when a payment changes, with only the payment id ("id=tr_..."). We look the
// payment up at Mollie ourselves, so a fake call cannot change anything.
export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  const id = String(form?.get("id") ?? "");
  if (!/^tr_[A-Za-z0-9]+$/.test(id)) return new NextResponse("ok", { status: 200 });
  try {
    await processPayment(id, publicOrigin(request));
    return new NextResponse("ok", { status: 200 });
  } catch (e) {
    console.error("Mollie webhook", id, e);
    // Mollie tries again later when it does not get a 200.
    return new NextResponse("error", { status: 500 });
  }
}
