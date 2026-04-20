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

return (async () => {
  const leadid = Number(leadId);
  if (Number.isNaN(leadid)) {
    throw new Error(`leadId must be numeric, got: ${leadId}`);
  }

  const payload1 = {
    leadid,
    mstrstatus1: shape_lead_status,
  };

  const first = await postUpdate(apiUrl, payload1);

  let second = null;
  if (status === "help_requested" && launchHelpField) {
    const payload2 = {
      leadid,
      [launchHelpField]: HELP_LAUNCH_FILE_VALUE,
    };
    second = await postUpdate(apiUrl, payload2);
  }

  if (!first.ok) {
    return {
      success: false,
      error: "Shape API rejected first update",
      shape_response: first.data,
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
      http_status_second: second.response.status,
      disposition_status_slug: status,
      lead_id: String(leadId),
    };
  }

  return {
    success: true,
    shape_update_url_used: apiUrl,
    shape_response: first.data,
    shape_second_response: second ? second.data : null,
    disposition_status_slug: status,
    lead_id: String(leadId),
    mstrstatus1_sent: shape_lead_status,
    help_second_field_sent: second ? HELP_LAUNCH_FILE_VALUE : "",
  };
})();
