import { NextResponse } from "next/server";
import { forwardJsonToZapier } from "../../../../lib/forward-to-zapier";
import { buildDispositionNoteEmail } from "../../../../lib/disposition-note-email";

/**
 * LO submitted a note on disposition page → Zapier (Shape note + notify Sam/Arsalan/Nikk).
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

  const email = buildDispositionNoteEmail({
    leadId: body.leadId,
    status: body.status,
    loName: body.loName,
    leadName: body.leadName,
    leadPhone: body.leadPhone,
    note: body.note,
    timestamp: body.timestamp,
  });

  const payload = {
    ...body,
    ...email,
    source: "quest-rock-disposition",
  };

  const res = await forwardJsonToZapier(webhookUrl, payload, {
    excludeFromQuery: ["note", "email_html", "email_body"],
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
