/**
 * Zapier Code by Zap — Assign Shape lead owner by WHO ANSWERED (display name)
 *
 * Expected Input Data:
 *   lead_id              → Shape CRM lead record ID
 *   accepted_by_name     → Zoom "Payload Object Accepted By Name" (who picked up)
 *   shape_api_key        → Shape API key (use Zapier Secret / Environment — do not commit)
 *
 * Matches names case-insensitively after trim + space collapse.
 * Add aliases[] if Zoom sends "NIKKOLAS SMITH" vs "Nikkolas Smith" differently.
 */

const lead_id = inputData.lead_id;
const rawName = inputData.accepted_by_name ?? inputData.zoom_who_answered ?? "";
const SHAPE_API_KEY = inputData.shape_api_key;

function normalizeName(s) {
  return String(s || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

/** Shape user id + Zoom extension (for logs); aliases = alternate spellings from Zoom */
const ENTRIES = [
  {
    leadOwnerId: 49,
    extension: 11825,
    aliases: ["Tashawna Chisholm"],
  },
  {
    leadOwnerId: 40,
    extension: 11822,
    aliases: ["Stephen Curry"],
  },
  {
    leadOwnerId: 37,
    extension: 11821,
    aliases: ["Jessica Sherard"],
  },
  {
    leadOwnerId: 3,
    extension: 11815,
    aliases: ["Nikkolas Smith", "Nikk Smith", "Nick Smith"],
  },
  {
    leadOwnerId: 13,
    extension: 11813,
    aliases: ["Bastian Johnston"],
  },
  {
    leadOwnerId: 34,
    extension: 11819,
    aliases: ["Tyler Johnson"],
  },
];

const lookup = new Map();
for (const row of ENTRIES) {
  const displayName = row.aliases[0];
  for (const a of row.aliases) {
    lookup.set(normalizeName(a), { leadOwnerId: row.leadOwnerId, extension: row.extension, displayName });
  }
}

if (!SHAPE_API_KEY || String(SHAPE_API_KEY).trim() === "") {
  return {
    success: false,
    error: "Missing shape_api_key in Code step Input Data",
  };
}

if (lead_id == null || lead_id === "") {
  return {
    success: false,
    error: "Missing lead_id",
  };
}

const key = normalizeName(rawName);
const match = lookup.get(key);

if (!match) {
  return {
    success: false,
    error: `No matching Shape user for answered-by name "${rawName}". Add an alias in ENTRIES if Zoom spelling differs.`,
    normalized_input: key || "(empty)",
  };
}

const url = `https://secure-api.setshape.com/api/assign/lead/owner/${lead_id}`;
const body = {
  lead_id: Number(lead_id),
  lead_owner_id: Number(match.leadOwnerId),
};

return fetch(url, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: SHAPE_API_KEY,
  },
  body: JSON.stringify(body),
})
  .then(async (res) => {
    const text = await res.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { raw: text };
    }
    if (!res.ok) {
      return {
        success: false,
        error: `Shape HTTP ${res.status}: ${text}`,
        lead_id,
        attempted_owner: match.displayName,
      };
    }
    return {
      success: true,
      lead_id,
      assigned_to_id: match.leadOwnerId,
      assigned_to_name: match.displayName,
      zoom_extension: match.extension,
      message: data.msg || "Assignment completed successfully",
    };
  })
  .catch((err) => ({
    success: false,
    error: `Failed to assign lead: ${err.message}`,
  }));
