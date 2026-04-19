import { NextResponse } from "next/server";
import { forwardJsonToZapier } from "../../../../lib/forward-to-zapier";

/**
 * Server-side proxy to Zapier status Catch Hook (avoids browser CORS blocking
 * direct POSTs from your Vercel domain to hooks.zapier.com).
 */
export async function POST(request) {
  const webhookUrl =
    process.env.ZAPIER_STATUS_WEBHOOK_URL || process.env.NEXT_PUBLIC_WEBHOOK_STATUS;

  if (!webhookUrl) {
    return NextResponse.json(
      { error: "Missing ZAPIER_STATUS_WEBHOOK_URL (or NEXT_PUBLIC_WEBHOOK_STATUS) on server" },
      { status: 500 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const res = await forwardJsonToZapier(webhookUrl, body);

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    return NextResponse.json(
      { error: "Zapier webhook returned non-OK", status: res.status, detail: text.slice(0, 500) },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true });
}
