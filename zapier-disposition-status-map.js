/**
 * ZAPIER — Status webhook (Catch Hook step 2): map slug → Shape CRM values
 *
 * Trigger: Webhooks by Zapier — Catch Hook (same URL as NEXT_PUBLIC_WEBHOOK_STATUS)
 * Paste this into Code by Zapier → Run Javascript.
 *
 * INPUT DATA — map from the Catch Hook trigger (JSON body fields):
 *   leadId       → from trigger
 *   status       → from trigger (slug: first_call_appt, pitch_appt, …)
 *   lo           → short id (e.g. nsmith)
 *   loName       → optional
 *   leadName     → optional
 *   leadPhone    → optional
 *   timestamp    → optional
 *   helpRequest  → optional (true when status is help_requested)
 *
 * OUTPUT — use in Shape “Update Lead” or your HTTP step:
 *   shape_lead_status              → exact picklist value for Lead Status in Shape
 *   shape_launch_file_help_requests → second field value, or empty string if N/A
 *   needs_second_shape_field       → "yes" | "no" (for Paths / Filters)
 *   lead_id                        → same as leadId (for convenience)
 *   disposition_status_slug        → echo of status (for logs)
 */

const leadId = inputData.leadId;
const status = String(inputData.status || "").trim();
const helpRaw = inputData.helpRequest;

const helpRequest =
  helpRaw === true ||
  helpRaw === "true" ||
  helpRaw === 1 ||
  helpRaw === "1";

/**
 * Must match Shape Lead Status picklist EXACTLY (Settings → fields / your list).
 * Only disposition slugs we use in email + portal:
 */
const STATUS_TO_SHAPE_LEAD_STATUS = {
  first_call_appt: "First Call Appointment Scheduled",
  pitch_appt: "Pitch Appointment Scheduled",
  turndown: "Turndown",
  missed_appt: "Missed Appt - Rescheduling",
  not_contacted: "Not Contacted",
  help_requested: "Contacted",
};

/** Only used when status === help_requested */
const HELP_LAUNCH_FILE_VALUE = "Help Requested";

if (!leadId) {
  throw new Error("Catch Hook must include leadId");
}

if (!status || !STATUS_TO_SHAPE_LEAD_STATUS[status]) {
  throw new Error(
    `Unknown disposition status "${status}". Expected one of: ${Object.keys(STATUS_TO_SHAPE_LEAD_STATUS).join(", ")}`
  );
}

const shape_lead_status = STATUS_TO_SHAPE_LEAD_STATUS[status];

let shape_launch_file_help_requests = "";
let needs_second_shape_field = "no";

if (status === "help_requested") {
  if (!helpRequest) {
    // Page always sends helpRequest:true for this status; tolerate missing
  }
  shape_launch_file_help_requests = HELP_LAUNCH_FILE_VALUE;
  needs_second_shape_field = "yes";
}

return {
  shape_lead_status,
  shape_launch_file_help_requests,
  needs_second_shape_field,
  lead_id: String(leadId),
  disposition_status_slug: status,
  lo: String(inputData.lo || ""),
  loName: String(inputData.loName || ""),
  leadName: String(inputData.leadName || ""),
  leadPhone: String(inputData.leadPhone || ""),
  timestamp: String(inputData.timestamp || ""),
};
