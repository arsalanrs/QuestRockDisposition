# Status webhook Zap (disposition page → Shape)

Your Next.js page POSTs to the **Catch Hook** URL set as `NEXT_PUBLIC_WEBHOOK_STATUS`.

## Payload from the app (JSON)

| Field | Example | Notes |
|--------|---------|--------|
| `leadId` | `36642` | Shape lead id |
| `status` | `first_call_appt` | Slug — see mapping below |
| `lo` | `nsmith` | Short LO id |
| `loName` | `Nikkolas Smith` | Display |
| `leadName` | `MIHAI MARTENIUC` | From email link |
| `leadPhone` | `6785106426` | Digits |
| `timestamp` | ISO string | When the page fired |
| `helpRequest` | `true` | **Only** when `status` is `help_requested` |

## Status slug → Shape **Lead Status** value

| `status` (slug) | Shape Lead Status (exact picklist) |
|-------------------|-------------------|
| `first_call_appt` | First Call Appointment Scheduled |
| `pitch_appt` | Pitch Appointment Scheduled |
| `turndown` | Turndown |
| `missed_appt` | Missed Appt - Rescheduling |
| `not_contacted` | Not Contacted |
| `help_requested` | **Contacted** |

Optional tweaks in Code if you prefer different picklist rows: use **Bad Lead** instead of **Turndown** for `turndown`, or **Did Not Advance** instead of **Not Contacted** for `not_contacted`.

## Purple button (`help_requested`)

Updates **two** fields:

1. **Lead Status** → `Contacted`
2. **Launch File Help Requests** (or your exact field name) → `Help Requested`

Use Zapier **Paths** on `needs_second_shape_field` = `yes` vs `no`, or two sequential Shape steps.

## Zap outline

1. **Trigger:** Webhooks by Zapier — **Catch Hook** (use the same URL as in Vercel `NEXT_PUBLIC_WEBHOOK_STATUS`).
2. **Code by Zapier:** paste `zapier-disposition-status-map.js` and map Input Data from the trigger (`leadId`, `status`, `lo`, `helpRequest`, etc.).
3. **Update lead in Shape** (choose what you use today):
   - **Shape** app on Zapier, if it exposes Lead Status / custom fields, **or**
   - **Code** (`zapier-shape-update-lead-from-disposition.js`) → `POST` to **`https://secure.setshape.com/api/update/lead/info`** (not `secure-api` — that host returned 404 for this path). Other endpoints (search/assign) may still use `secure-api.setshape.com` per Shape docs.

4. For **help_requested** only: second action (or second field in one API call) to set **Launch File Help Requests** to `Help Requested`.

## Test

Open a disposition URL from your email (or construct one) and confirm the Zap runs and Shape shows the expected Lead Status.

If labels differ slightly in your Shape tenant, edit the strings in `zapier-disposition-status-map.js` to match **exactly** (picklist spelling).

## CRM / System ID

The transcript-style code you shared only sent **`lead_id`** + **`notes_sidebar`** + **`Authorization`**, not a separate CRM id. Shape may still require a **system id** for some endpoints — use the same value as **Response System Id** from postlead (e.g. `20931`) or **Settings → API Integrations**. In `zapier-shape-update-lead-from-disposition.js` and `zapier-shape-post-disposition-note.js`, map **`shape_crm_id`** (or `system_id` / `crm_id`) in Input Data; the scripts add **`systemid`** to the JSON body when set. Confirm the exact field name in Shape’s OpenAPI doc.
