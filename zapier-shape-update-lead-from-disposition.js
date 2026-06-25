/**
 * ZAPIER — After Catch Hook: map disposition slug → Shape + POST to Setshape API
 *
 * Paste into Code by Zapier → Run Javascript.
 *
 * INPUT DATA:
 *   leadId, status, lo, loName, leadName, leadPhone, timestamp  → from Catch Hook
 *   helpRequest → optional (true for purple button)
 *   shape_api_key → Shape API key (Secret / Input Data — do not commit)
 *
 * Optional — if your Shape OpenAPI requires System / CRM ID (same as “Response System Id”
 * from postlead, or Settings → API Integrations):
 *   shape_crm_id  → also accepted: system_id, crm_id
 *   When set, we add JSON field `systemid` to the body (confirm exact key in Shape docs).
 *
 * Optional (purple / help flow only — confirm names in Shape API docs):
 *   shape_launch_help_field → JSON field name for “Launch File Help Requests”
 *                             If empty, only Lead Status (mstrstatus1) is updated for help_requested.
 *   shape_update_lead_url   → override full URL (default below)
 */

const DEFAULT_UPDATE_URL = "https://secure.setshape.com/api/update/lead/info";

const STATUS_TO_SHAPE_LEAD_STATUS = {
  first_call_appt: "First Call Appointment Scheduled",
  pitch_appt: "Pitch Appointment Scheduled",
  turndown: "Turndown",
  missed_appt: "Missed Appt - Rescheduling",
  not_contacted: "Not Contacted",
  help_requested: "Contacted",
};

const HELP_LAUNCH_FILE_VALUE = "Help Requested";

const leadId = inputData.leadId;
const status = String(inputData.status || "").trim();
const apiKey = inputData.shape_api_key;
const helpRaw = inputData.helpRequest;
const helpRequest =
  helpRaw === true ||
  helpRaw === "true" ||
  helpRaw === 1 ||
  helpRaw === "1";

const launchHelpField = String(inputData.shape_launch_help_field || "").trim();

if (!apiKey) {
  throw new Error('Add shape_api_key to Code step Input Data (Shape Settings → API Integrations).');
}
if (!leadId) {
  throw new Error("Missing leadId from Catch Hook");
}
if (!status || !STATUS_TO_SHAPE_LEAD_STATUS[status]) {
  throw new Error(
    `Unknown status "${status}". Expected: ${Object.keys(STATUS_TO_SHAPE_LEAD_STATUS).join(", ")}`
  );
}

const shape_lead_status = STATUS_TO_SHAPE_LEAD_STATUS[status];

const apiUrl =
  String(inputData.shape_update_lead_url || "").trim() || DEFAULT_UPDATE_URL;

/** Your older transcript snippet did NOT send CRM ID — only lead_id + notes_sidebar.
 *  Shape may still require `systemid` for some tenants; set shape_crm_id if updates fail. */
function withSystemId(payload) {
  const raw =
    inputData.shape_crm_id ?? inputData.system_id ?? inputData.crm_id ?? "";
  const s = String(raw).trim();
  if (!s) return payload;
  const n = Number(s);
  if (Number.isNaN(n)) return payload;
  return { ...payload, systemid: n };
}

async function postUpdate(url, payload) {
  const response = await fetch(url, {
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
  return { response, data, ok: response.ok };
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

return (async () => {
  const leadid = Number(leadId);
  if (Number.isNaN(leadid)) {
    throw new Error(`leadId must be numeric, got: ${leadId}`);
  }

  const payload1 = withSystemId({
    leadid,
    mstrstatus1: shape_lead_status,
  });

  const first = await postUpdate(apiUrl, payload1);

  let second = null;
  if (status === "help_requested" && launchHelpField) {
    const payload2 = withSystemId({
      leadid,
      [launchHelpField]: HELP_LAUNCH_FILE_VALUE,
    });
    second = await postUpdate(apiUrl, payload2);
  }

  const firstHints = shapeBodyHints(first.data);

  if (!first.ok) {
    return {
      success: false,
      error: "Shape API rejected first update",
      shape_response: first.data,
      ...firstHints,
      http_status: first.response.status,
      disposition_status_slug: status,
      lead_id: String(leadId),
    };
  }

  if (second && !second.ok) {
    return {
      success: false,
      error: "Lead status updated but second field (help) failed — check shape_launch_help_field name",
      shape_response: first.data,
      shape_second_response: second.data,
      ...firstHints,
      http_status_second: second.response.status,
      disposition_status_slug: status,
      lead_id: String(leadId),
    };
  }

  return {
    success: true,
    shape_update_url_used: apiUrl,
    systemid_included: Boolean(
      inputData.shape_crm_id ?? inputData.system_id ?? inputData.crm_id
    ),
    shape_response: first.data,
    shape_second_response: second ? second.data : null,
    ...firstHints,
    disposition_status_slug: status,
    lead_id: String(leadId),
    mstrstatus1_sent: shape_lead_status,
    help_second_field_sent: second ? HELP_LAUNCH_FILE_VALUE : "",
  };
})();
