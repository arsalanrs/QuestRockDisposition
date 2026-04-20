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
 *   shape_update_lead_url → default https://secure.setshape.com/api/update/lead/info
 *
 * NOTE: If Shape replaces the entire notes_sidebar, this overwrites previous content.
 * If you need true append, add a prior step to read existing notes and pass
 *   existing_notes_sidebar → we prepend below (optional).
 */

const DEFAULT_UPDATE_URL = "https://secure.setshape.com/api/update/lead/info";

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

const apiUrl =
  String(inputData.shape_update_lead_url || "").trim() || DEFAULT_UPDATE_URL;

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

  const payload = {
    leadid,
    notes_sidebar,
  };

  const response = await fetch(apiUrl, {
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

  if (!response.ok) {
    return {
      success: false,
      error: "Shape API rejected note update",
      http_status: response.status,
      shape_response: data,
      shape_update_url_used: apiUrl,
      lead_id: String(leadId),
    };
  }

  return {
    success: true,
    shape_update_url_used: apiUrl,
    shape_response: data,
    lead_id: String(leadId),
    notes_length: notes_sidebar.length,
  };
})();
