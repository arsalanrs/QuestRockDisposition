import { NextResponse } from "next/server";
import { forwardJsonToZapier } from "../../../../lib/forward-to-zapier";

/**
 * Server-side proxy to Zapier note Catch Hook (same CORS rationale as status).
 */
export async function POST(request) {
  const webhookUrl =
    process.env.ZAPIER_NOTE_WEBHOOK_URL || process.env.NEXT_PUBLIC_WEBHOOK_NOTE;

  if (!webhookUrl) {
    return NextResponse.json(
      { error: "Missing ZAPIER_NOTE_WEBHOOK_URL (or NEXT_PUBLIC_WEBHOOK_NOTE) on server" },
      { status: 500 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // Do not put `note` on the URL — long text can exceed max URL length and break the request.
  const res = await forwardJsonToZapier(webhookUrl, body, {
    excludeFromQuery: ["note"],
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    return NextResponse.json(
      { error: "Zapier webhook returned non-OK", status: res.status, detail: text.slice(0, 500) },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true });
}
