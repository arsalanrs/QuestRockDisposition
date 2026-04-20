/**
 * Zapier Catch Hooks often show URL query params as "querystring" fields.
 * JSON body is still sent; we also mirror flat fields onto the hook URL so
 * Zapier always has mappable fields even if body parsing differs by account.
 */
export function appendPayloadToQuery(urlString, payload) {
  const u = new URL(urlString);
  for (const [k, v] of Object.entries(payload)) {
    if (v === undefined || v === null) continue;
    const s =
      typeof v === "boolean"
        ? v
          ? "true"
          : "false"
        : typeof v === "object"
          ? JSON.stringify(v)
          : String(v);
    u.searchParams.set(k, s);
  }
  return u.toString();
}

/**
 * @param {object} [options]
 * @param {string[]} [options.excludeFromQuery] — omit these keys from the URL (still in JSON body).
 *   Use for long fields like `note` so the request URL does not exceed browser/proxy limits.
 */
export async function forwardJsonToZapier(webhookUrl, payload, options = {}) {
  const exclude = options.excludeFromQuery || [];
  const forQuery = { ...payload };
  for (const k of exclude) {
    delete forQuery[k];
  }
  const urlWithQuery = appendPayloadToQuery(webhookUrl, forQuery);
  const res = await fetch(urlWithQuery, {
    method: "POST",
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });
  return res;
}
