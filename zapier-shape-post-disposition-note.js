/**
 * ZAPIER — Note webhook (Catch Hook step 2): append disposition note to Shape notes_sidebar
 *
 * Mirrors your transcript flow: POST update/lead/info with notes_sidebar (HTML <br>).
 * Uses the same host that works for status: secure.setshape.com (not secure-api for this path).
 *
 * Paste into Code by Zapier → Run Javascript.
 *
 * INPUT DATA — map from Catch Hook (same as disposition page POST):
 *   leadId, status, lo, loName, leadName, leadPhone, note, timestamp
 *   shape_api_key → Shape API key (Secret — never hardcode)
 *
 * Optional:
 *   shape_note_api_style → "secure" (default) or "transcript"
 *     Use "transcript" to match a working transcript/GPT Zap: POST to
 *     https://secure-api.setshape.com/api/update/lead/info/{leadId} with JSON
 *     { lead_id, notes_sidebar } (and optional systemid). Your transcript flow
 *     uses this; disposition default uses secure.setshape.com + leadid in body.
 *   shape_transcript_update_base → override transcript URL base (no trailing slash);
 *     default https://secure-api.setshape.com/api/update/lead/info
 *   shape_update_lead_url → when style is "secure", default https://secure.setshape.com/api/update/lead/info
 *   shape_crm_id        → System / CRM id (same as “Response System Id” or API screen);
 *                         also: system_id, crm_id. Adds JSON field `systemid` if set.
 *                         Your transcript code you shared did NOT include CRM id — only
 *                         lead_id + notes_sidebar. Add this if Shape requires it.
 *
 * NOTE: If Shape replaces the entire notes_sidebar, this overwrites previous content.
 * If you need true append, add a prior step to read existing notes and pass
 *   existing_notes_sidebar → we prepend below (optional).
 */

const DEFAULT_UPDATE_URL = "https://secure.setshape.com/api/update/lead/info";
const DEFAULT_TRANSCRIPT_UPDATE_BASE =
  "https://secure-api.setshape.com/api/update/lead/info";

const STATUS_LABEL = {
  first_call_appt: "First Call Appointment Scheduled",
  pitch_appt: "Pitch Appointment Scheduled",
  turndown: "Turndown",
  missed_appt: "Missed Appt - Rescheduling",
  not_contacted: "Not Contacted",
  help_requested: "Contacted",
};

function escapeHtml(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function nlToBr(s) {
  return escapeHtml(s).replace(/\r\n/g, "\n").replace(/\n/g, "<br>");
}

const leadId = inputData.leadId;
const noteRaw = inputData.note;
const status = String(inputData.status || "").trim();
const apiKey = inputData.shape_api_key;
const lo = String(inputData.lo || "");
const loName = String(inputData.loName || "");
const leadName = String(inputData.leadName || "");
const leadPhone = String(inputData.leadPhone || "");
const ts = String(inputData.timestamp || new Date().toISOString());
const existing = String(inputData.existing_notes_sidebar || "").trim();

const apiUrlSecure =
  String(inputData.shape_update_lead_url || "").trim() || DEFAULT_UPDATE_URL;

const noteApiStyle = String(
  inputData.shape_note_api_style || inputData.shape_notes_api_style || "secure"
)
  .trim()
  .toLowerCase();

function withSystemId(payload) {
  const raw =
    inputData.shape_crm_id ?? inputData.system_id ?? inputData.crm_id ?? "";
  const s = String(raw).trim();
  if (!s) return payload;
  const n = Number(s);
  if (Number.isNaN(n)) return payload;
  return { ...payload, systemid: n };
}

/** Shape docs: 200 = “received and is being processed” — body may still say queued/async. */
function shapeBodyHints(data) {
  if (!data || typeof data !== "object") {
    return { shape_api_message: "", shape_async_or_queued_hint: false };
  }
  if (data.raw) {
    const raw = String(data.raw);
    const asyncHint = /\b(queued|queue|processing|pending)\b/i.test(raw);
    return { shape_api_message: raw.slice(0, 500), shape_async_or_queued_hint: asyncHint };
  }
  const msg = String(
    data.msg ?? data.message ?? data.Message ?? data.statusText ?? ""
  ).trim();
  const blob = msg || JSON.stringify(data);
  const asyncHint = /\b(queued|queue|processing|being processed|pending)\b/i.test(
    blob
  );
  return { shape_api_message: msg, shape_async_or_queued_hint: asyncHint };
}

if (!apiKey) {
  throw new Error('Add shape_api_key to Code step Input Data.');
}
if (!leadId) {
  throw new Error("Missing leadId");
}
if (!noteRaw || !String(noteRaw).trim()) {
  throw new Error("Missing note — disposition page should not send empty notes");
}

const statusLabel = STATUS_LABEL[status] || status;
const noteBlock = [
  "<strong>[DISPOSITION]</strong>",
  `Submitted: ${escapeHtml(ts)}`,
  `Lead status (slug): ${escapeHtml(status)} → ${escapeHtml(statusLabel)}`,
  `LO: ${escapeHtml(lo)} (${escapeHtml(loName)})`,
  `Lead: ${escapeHtml(leadName)} · ${escapeHtml(leadPhone)}`,
  "",
  "<strong>Note</strong>",
  nlToBr(String(noteRaw).trim()),
  "",
  "---",
  "",
].join("<br>");

const notes_sidebar = existing ? `${existing}<br><br>${noteBlock}` : noteBlock;

return (async () => {
  const leadid = Number(leadId);
  if (Number.isNaN(leadid)) {
    throw new Error(`leadId must be numeric, got: ${leadId}`);
  }

  const transcriptBase =
    String(inputData.shape_transcript_update_base || "").trim() ||
    DEFAULT_TRANSCRIPT_UPDATE_BASE;
  const useTranscript = noteApiStyle === "transcript";

  const requestUrl = useTranscript
    ? `${transcriptBase.replace(/\/$/, "")}/${leadid}`
    : apiUrlSecure;

  const payload = useTranscript
    ? withSystemId({ lead_id: leadid, notes_sidebar })
    : withSystemId({ leadid, notes_sidebar });

  const response = await fetch(requestUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      Authorization: apiKey,
    },
    body: JSON.stringify(payload),
  });

  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  const hints = shapeBodyHints(data);

  if (!response.ok) {
    return {
      success: false,
      error: "Shape API rejected note update",
      http_status: response.status,
      shape_response: data,
      ...hints,
      shape_update_url_used: requestUrl,
      shape_note_api_style: useTranscript ? "transcript" : "secure",
      lead_id: String(leadId),
    };
  }

  return {
    success: true,
    shape_update_url_used: requestUrl,
    shape_note_api_style: useTranscript ? "transcript" : "secure",
    systemid_included: Boolean(
      inputData.shape_crm_id ?? inputData.system_id ?? inputData.crm_id
    ),
    shape_response: data,
    ...hints,
    lead_id: String(leadId),
    notes_length: notes_sidebar.length,
  };
})();
