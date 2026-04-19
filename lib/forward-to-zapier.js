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

export async function forwardJsonToZapier(webhookUrl, payload) {
  const urlWithQuery = appendPayloadToQuery(webhookUrl, payload);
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
