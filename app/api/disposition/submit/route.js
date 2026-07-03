import { NextResponse } from "next/server";

const INBOUND_BASE =
  process.env.INBOUND_API_BASE_URL?.trim() ||
  "https://questrock-inbound-api.vercel.app";

/**
 * LO disposition — proxies to inbound /api/disposition-record
 * (Call Tracker transcript + Shape sync + admin notify via inbound sendEmail).
 */
export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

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

  if (!res.ok) {
    return NextResponse.json(
      { error: data.error || "Disposition record failed", detail: data },
      { status: res.status },
    );
  }

  return NextResponse.json({ ok: true, ...data });
}
