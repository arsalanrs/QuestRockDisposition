import { NextResponse } from "next/server";
import { forwardJsonToZapier } from "../../../../lib/forward-to-zapier";
import { buildDispositionStatusEmail } from "../../../../lib/disposition-status-email";
import { buildDispositionNoteEmail } from "../../../../lib/disposition-note-email";

const INBOUND_BASE =
  process.env.INBOUND_API_BASE_URL?.trim() ||
  "https://questrock-inbound-api.vercel.app";

function statusWebhookUrl() {
  return (
    process.env.ZAPIER_STATUS_WEBHOOK_URL?.trim() ||
    process.env.NEXT_PUBLIC_WEBHOOK_STATUS?.trim() ||
    ""
  );
}

function noteWebhookUrl() {
  return (
    process.env.ZAPIER_NOTE_WEBHOOK_URL?.trim() ||
    process.env.NEXT_PUBLIC_WEBHOOK_NOTE?.trim() ||
    ""
  );
}

async function recordInInbound(body) {
  const secret =
    process.env.DISPOSITION_RECORD_SECRET?.trim() ||
    process.env.ZAPIER_WEBHOOK_SECRET?.trim();

  const headers = { "Content-Type": "application/json" };
  if (secret) {
    headers["x-zapier-secret"] = secret;
  }

  const res = await fetch(`${INBOUND_BASE.replace(/\/$/, "")}/api/disposition-record`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      leadId: body.leadId,
      status: body.status,
      lo: body.lo,
      loName: body.loName,
      leadName: body.leadName,
      leadPhone: body.leadPhone,
      note: body.note,
      timestamp: body.timestamp,
      ...(body.status === "help_requested" && { helpRequest: true }),
    }),
  });

  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  return { ok: res.ok, status: res.status, data };
}

/**
 * LO disposition — Zapier (Shape + admin notify) + inbound API (Call Tracker).
 */
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const noteText = String(body.note ?? "").trim();
  const isNoteSubmit = noteText.length > 0;
  const webhookUrl = isNoteSubmit ? noteWebhookUrl() : statusWebhookUrl();

  if (!webhookUrl) {
    return NextResponse.json(
      {
        error: isNoteSubmit
          ? "Missing ZAPIER_NOTE_WEBHOOK_URL (or NEXT_PUBLIC_WEBHOOK_NOTE) on server"
          : "Missing ZAPIER_STATUS_WEBHOOK_URL (or NEXT_PUBLIC_WEBHOOK_STATUS) on server",
      },
      { status: 500 },
    );
  }

  const email = isNoteSubmit
    ? buildDispositionNoteEmail({
        leadId: body.leadId,
        status: body.status,
        loName: body.loName,
        leadName: body.leadName,
        leadPhone: body.leadPhone,
        note: noteText,
        timestamp: body.timestamp,
      })
    : buildDispositionStatusEmail({
        leadId: body.leadId,
        status: body.status,
        loName: body.loName,
        leadName: body.leadName,
        leadPhone: body.leadPhone,
        timestamp: body.timestamp,
      });

  const payload = {
    ...body,
    note: noteText,
    ...email,
    source: "quest-rock-disposition",
  };

  const zapRes = await forwardJsonToZapier(webhookUrl, payload, {
    excludeFromQuery: isNoteSubmit ? ["note", "email_html", "email_body"] : ["email_html", "email_body"],
  });

  if (!zapRes.ok) {
    const text = await zapRes.text().catch(() => "");
    return NextResponse.json(
      {
        error: "Zapier webhook returned non-OK",
        status: zapRes.status,
        detail: text.slice(0, 500),
      },
      { status: 502 },
    );
  }

  const inbound = await recordInInbound({ ...body, note: noteText });

  return NextResponse.json({
    ok: true,
    zap: { sent: true, hook: isNoteSubmit ? "note" : "status" },
    inbound: inbound.ok
      ? { recorded: true, ...inbound.data }
      : { recorded: false, status: inbound.status, error: inbound.data?.error || inbound.data },
  });
}
