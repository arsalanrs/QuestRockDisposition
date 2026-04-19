# Zapier Steps 9–10: Disposition email (build + send)

## Prerequisites

- Vercel deployment URL for this app (no trailing slash), e.g. `https://your-project.vercel.app`
- Zoom trigger fields available in the Zap (especially **Payload Object Accepted By Name**)

---

## Step 9 — Code by Zapier (build email)

1. Add **Code by Zapier** → **Run Javascript**.
2. Delete the sample code and paste the **entire** contents of `zapier-build-disposition-email.js`.
3. Open **Input Data** and add:

| Input key | Map from (examples — use your actual step names) |
|-----------|---------------------------------------------------|
| `lead_id` | Shape create lead → **Response Lead Id** |
| `lead_firstname` | Create lead → first name field (or **firstname**) |
| `lead_lastname` | Create lead → last name field (or **lastname**) |
| `lead_phone` | Create lead phone OR Zoom **Payload Object Caller Number** |
| `accepted_by_name` | Zoom **Payload Object Accepted By Name** |
| `base_url` | Type your Vercel URL once, e.g. `https://your-project.vercel.app` |
| `date_time_utc` | *(optional)* Zoom **Payload Object Date Time** |

4. **Test** the step. You should see `email_html`, `email_body`, `email_to`, `email_subject`.

If it errors on **No LO email mapping**, add the Zoom spelling to `LO_ROWS` in the Code file (same as assign-owner names).

---

## Step 10 — Send email

### Option A — Gmail (recommended)

Sends from your connected mailbox (e.g. `@questrock.com` if that’s the account).

1. Add **Gmail** → **Send Email** (connect the Google account first).
2. **To:** select the Code step → **email_to**
3. **Subject:** **email_subject**
4. **Body:** **email_body** (or **email_html**)
5. Enable **Body is HTML** / **HTML email** (wording varies).
6. Optional: **From** / **Send as** — pick the right alias.

### Option B — Email by Zapier

Faster to set up; email often comes from a Zapier address, which looks less professional.

1. Add **Email by Zapier** → **Send Outbound Email**
2. Map **To**, **Subject**, **Body** the same way as above.

---

## After it works

- Click every colored button in a test email and confirm the disposition page loads and Zapier Catch Hooks receive payloads.
- Then configure the two **webhook Zaps** (status + note) to update Shape.
