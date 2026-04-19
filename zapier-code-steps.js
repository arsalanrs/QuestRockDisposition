/**
 * Zapier Code by Zap — LO lookup (call answered → email / URL params)
 *
 * In the Code step, open "Input Data" and ADD:
 *   Key: accepted_by_name
 *   Value: map from Zoom → "Payload Object Accepted By Name" (who picked up)
 *
 * (You can use another key if you prefer — see RAW below.)
 *
 * Output: loEmail, loId, loName (canonical display name for emails)
 */

function normalizeName(s) {
  return String(s || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

/** Keys MUST match Zoom's Accepted By Name spelling OR add aliases below */
const loLookup = {
  "Tashawna Chisholm": {
    email: "tchisholm@questrock.com",
    id: "tchisholm",
  },
  "Jessica Sherard": {
    email: "jsherard@questrock.com",
    id: "jsherard",
  },
  "Nikk Smith": {
    email: "nikksmith@questrock.com",
    id: "nsmith",
  },
  "Nikkolas Smith": {
    email: "nikksmith@questrock.com",
    id: "nsmith",
  },
  "Tyler Johnson": {
    email: "tjohnson@questrock.com",
    id: "tjohnson",
  },
  "Bastian Johnston": {
    email: "bastianjohnston@questrock.com",
    id: "bjohnston",
  },
  "Stephen Curry": {
    email: "scurry@questrock.com",
    id: "scurry",
  },
};

const loByNormalized = {};
for (const [displayName, row] of Object.entries(loLookup)) {
  loByNormalized[normalizeName(displayName)] = { ...row, canonicalName: displayName };
}

const RAW =
  inputData.accepted_by_name ||
  inputData.zoomUserName ||
  inputData.zoom_display_name ||
  "";

const zoomUserName = String(RAW).trim();
if (!zoomUserName) {
  throw new Error(
    'Missing who answered the call. In Code → Input Data, add key "accepted_by_name" and map Zoom "Payload Object Accepted By Name".'
  );
}

const direct = loLookup[zoomUserName];
const viaNorm = loByNormalized[normalizeName(zoomUserName)];
const resolved = direct || viaNorm;

if (!resolved) {
  throw new Error(
    `Unknown LO for answered-by name "${zoomUserName}". Add this exact string (or an alias) to loLookup in the Code.`
  );
}

const canonicalName = resolved.canonicalName || zoomUserName;

return {
  loEmail: resolved.email,
  loId: resolved.id,
  loName: canonicalName,
};

/* --- Reference only (not run by Zapier after return above) ---
 *
 * Status → Shape labels (Zap: Catch Hook → update lead)
 * const statusToShape = {
 *   first_call_appt: { leadStatus: "First Call Appointment Scheduled" },
 *   pitch_appt: { leadStatus: "Pitch Appointment Scheduled" },
 *   turndown: { leadStatus: "Turndown / Bad Lead" },
 *   missed_appt: { leadStatus: "Missed Appointment — Rescheduling" },
 *   not_contacted: { leadStatus: "Not Contacted / Did Not Advance" },
 *   help_requested: { leadStatus: "Contacted", launchFileHelpRequests: "Help Requested" },
 * };
 *
 * Note format for Catch Hook (note Zap):
 * `[DISPOSITION] Status: ${status} | LO: ${loId} | Note: ${note}`
 */
