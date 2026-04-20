# Note webhook Zap (disposition “Save note” → Shape `notes_sidebar`)

The disposition page POSTs JSON to your **note Catch Hook** (via Vercel `/api/disposition/note` proxy). Same CORS pattern as the status webhook.

The Vercel proxy sends the **full JSON body** to Zapier. The `note` text is **not** duplicated on the URL (long notes would exceed max URL length and break the request).

## Payload from the app

| Field | Example |
|--------|---------|
| `leadId` | `47568` |
| `status` | `first_call_appt` |
| `lo` | `nsmith` |
| `loName` | `Nikkolas Smith` |
| `leadName` | `Arsalan Rashid` |
| `leadPhone` | `7735559876` |
| `note` | Text the LO typed |
| `timestamp` | ISO string |

## Zap outline

1. **Trigger:** Webhooks by Zapier — **Catch Hook** (URL = `ZAPIER_NOTE_WEBHOOK_URL` / Vercel env).
2. **Code by Zapier:** paste **`zapier-shape-post-disposition-note.js`**.
3. **Input Data:** map `leadId`, `status`, `lo`, `loName`, `leadName`, `leadPhone`, `note`, `timestamp` from the trigger; add **`shape_api_key`**.

## Shape API

- **URL:** `https://secure.setshape.com/api/update/lead/info` (same family as lead status update).
- **Body:** `{ leadid, notes_sidebar: "<html with <br>>" }` — matches your transcript pattern.

## Optional: prepend existing notes

If `notes_sidebar` **replaces** the whole field and you must keep old content, add a step **before** this Code that loads the lead’s current `notes_sidebar` (however Shape exposes it) and map it into **`existing_notes_sidebar`**. The script will prepend it before the new disposition block.

## Security

Store **`shape_api_key`** in Zapier Secrets / Input Data only; rotate any key that was pasted in chat or logs.
