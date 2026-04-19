/**
 * Zapier Code by Zap — Shape CRM lead lookup by phone
 *
 * INPUTS (map in Zapier Code "Input Data"):
 *   - phoneNumber  ← prefer mapping Zoom "Payload Object Caller Number" (or your single best field)
 *   - shapeApiKey  ← use Secret, or paste once then move to Environment (do not commit keys)
 *
 * Why you might "always get Mihai": (1) Test trigger still uses the same caller number.
 * (2) US numbers: Zoom sends +16785106426 but Shape stores 6785106426 — normalize to 10 digits.
 * (3) Wrong field mapped → empty phone would error, not return Mihai; same lead = same digits.
 */

/** Strip to digits only */
function digitsOnly(s) {
  return String(s || "").replace(/\D/g, "");
}

/** US-style: prefer last 10 digits when 11 and starts with 1 */
function variantsForSearch(raw) {
  const d = digitsOnly(raw);
  if (!d) return [];

  const out = new Set();
  out.add(d);

  if (d.length === 11 && d.startsWith("1")) {
    out.add(d.slice(1));
  }
  if (d.length === 10) {
    out.add("1" + d);
  }

  return [...out];
}

function pickPhone(inputData) {
  const keys = [
    "phoneNumber",
    "phone",
    "caller_number",
    "callerNumber",
    "Payload Object Caller Number",
  ];
  for (const k of keys) {
    if (inputData[k] != null && String(inputData[k]).trim() !== "") {
      return String(inputData[k]);
    }
  }
  return "";
}

const rawPhone = pickPhone(inputData);
const variants = variantsForSearch(rawPhone);

if (variants.length === 0) {
  return {
    result: {
      error: "No phone number provided (map phoneNumber or caller number into Input Data)",
      contactFound: false,
      debugRaw: rawPhone,
    },
  };
}

const apiKey = inputData.shapeApiKey;
if (!apiKey || String(apiKey).trim() === "") {
  return {
    result: {
      error: "Missing shapeApiKey in Code step Input Data",
      contactFound: false,
    },
  };
}

async function searchOne(phoneDigits) {
  const apiUrl = `https://secure-api.setshape.com/api/search/lead/${phoneDigits}`;
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: apiKey,
    },
    body: JSON.stringify({ phone: phoneDigits }),
  });

  const rawText = await response.text();
  console.log("Shape URL:", apiUrl, "status:", response.status, "body:", rawText);

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} - ${response.statusText} - ${rawText}`);
  }

  let data;
  try {
    data = JSON.parse(rawText);
  } catch {
    throw new Error("Response not valid JSON. Raw: " + rawText);
  }

  return { data, searchedAs: phoneDigits };
}

try {
  let lastError = null;

  for (const phoneDigits of variants) {
    try {
      const { data, searchedAs } = await searchOne(phoneDigits);

      if (Array.isArray(data) && data.length > 0) {
        const lead = data[0];
        return {
          result: {
            contactFound: true,
            recordId: lead.id || "",
            firstName: lead.firstname || "Unknown",
            lastName: lead.lastname || "",
            email: lead.email || "",
            mobilePhone: lead.phone || searchedAs,
            status: "existing_contact_found",
            searchedPhone: searchedAs,
            triedVariants: variants.join(","),
          },
        };
      }
    } catch (e) {
      lastError = e;
    }
  }

  if (lastError) {
    throw lastError;
  }

  const primary = variants[variants.length - 1] || variants[0];
  return {
    result: {
      contactFound: false,
      recordId: "",
      firstName: "WIRELESS",
      lastName: "CALLER",
      email: "",
      mobilePhone: primary,
      status: "no_contact_found",
      triedVariants: variants.join(","),
    },
  };
} catch (error) {
  const primary = variants[0];
  return {
    result: {
      error: error.message,
      contactFound: false,
      firstName: "WIRELESS",
      lastName: "CALLER",
      mobilePhone: primary,
      status: "search_error",
      triedVariants: variants.join(","),
    },
  };
}
