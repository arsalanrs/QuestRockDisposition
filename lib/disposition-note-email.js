import {
  escapeHtml,
  formatNotifyTime,
  getDispositionNotifyRecipients,
  leadInitials,
  shapeLeadEditUrl,
} from './disposition-notify.js';
import { getStatusMeta } from './disposition-status-meta.js';

/**
 * Admin email when LO submits a disposition note (Zap: Catch Hook → Outlook).
 */
export function buildDispositionNoteEmail({
  leadId,
  status,
  loName,
  leadName,
  leadPhone,
  note,
  timestamp,
}) {
  const statusMeta = getStatusMeta(status);
  const timeDisplay = formatNotifyTime(timestamp);
  const initials = leadInitials(leadName);
  const lo = escapeHtml(loName || 'Unknown LO');
  const name = escapeHtml(leadName || 'Unknown Caller');
  const phone = escapeHtml(leadPhone || 'N/A');
  const id = escapeHtml(leadId);
  const noteSafe = escapeHtml(note || '').replace(/\n/g, '<br />');
  const shapeUrl = shapeLeadEditUrl(leadId);
  const recipients = getDispositionNotifyRecipients();

  const statusSection = status
    ? `<tr>
    <td style="background:#ffffff;padding:0 32px 24px;border-left:1px solid #e5e7eb;border-right:1px solid #e5e7eb;">
      <div style="font-size:10px;font-weight:700;color:#9ca3af;letter-spacing:1px;text-transform:uppercase;margin-bottom:10px;">LEAD STATUS AT TIME OF NOTE</div>
      <table cellpadding="0" cellspacing="0">
        <tr>
          <td style="background:${statusMeta.color};border-radius:8px;padding:8px 18px;">
            <span style="color:#ffffff;font-size:13px;font-weight:700;">${escapeHtml(statusMeta.label)}</span>
            &nbsp;
            <span style="color:rgba(255,255,255,0.7);font-size:12px;">${escapeHtml(statusMeta.subtitle)}</span>
          </td>
        </tr>
      </table>
    </td>
  </tr>`
    : '';

  const email_html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>LO Note Submitted</title>
</head>
<body style="margin:0;padding:0;background:#f0f2f5;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f2f5;padding:32px 0;">
    <tr>
      <td align="center">
        <table width="540" cellpadding="0" cellspacing="0" style="max-width:540px;width:100%;">
          <tr>
            <td align="center" style="padding-bottom:16px;">
              <table cellpadding="0" cellspacing="0">
                <tr>
                  <td style="background:#111827;border-radius:8px;padding:10px 22px;">
                    <span style="color:#ffffff;font-size:13px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;">SHAPE CRM</span>
                  </td>
                  <td style="padding-left:12px;">
                    <span style="color:#6b7280;font-size:13px;">Note Submitted</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background:#111827;border-radius:16px 16px 0 0;padding:28px 32px 24px;">
              <div style="display:inline-block;background:#2563eb;border-radius:20px;padding:4px 12px;margin-bottom:12px;">
                <span style="color:#ffffff;font-size:11px;font-weight:600;letter-spacing:1px;text-transform:uppercase;">NOTE ADDED</span>
              </div>
              <div style="color:#9ca3af;font-size:12px;margin-bottom:12px;">${escapeHtml(timeDisplay)}</div>
              <h1 style="color:#ffffff;font-size:24px;font-weight:800;margin:0 0 8px 0;line-height:1.2;">LO Note Submitted</h1>
              <p style="color:#9ca3af;font-size:14px;margin:0;">${lo} added a note to a lead. See details below.</p>
            </td>
          </tr>
          <tr>
            <td style="background:#ffffff;padding:20px 32px;border-left:1px solid #e5e7eb;border-right:1px solid #e5e7eb;">
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="vertical-align:middle;width:40%;">
                    <table cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="vertical-align:middle;padding-right:12px;">
                          <div style="background:#374151;border-radius:50%;width:42px;height:42px;text-align:center;line-height:42px;">
                            <span style="color:#ffffff;font-size:15px;font-weight:700;">${escapeHtml(initials)}</span>
                          </div>
                        </td>
                        <td style="vertical-align:middle;">
                          <div style="font-size:13px;font-weight:700;color:#111827;">${name}</div>
                          <div style="font-size:12px;color:#6b7280;">${phone}</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td style="border-left:1px solid #e5e7eb;padding:0 20px;vertical-align:middle;width:30%;">
                    <div style="font-size:10px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:2px;">Loan Officer</div>
                    <div style="font-size:13px;font-weight:600;color:#111827;">${lo}</div>
                  </td>
                  <td style="border-left:1px solid #e5e7eb;padding:0 0 0 20px;vertical-align:middle;width:30%;">
                    <div style="font-size:10px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.8px;margin-bottom:2px;">Lead ID</div>
                    <div style="font-size:13px;font-weight:600;color:#111827;">#${id}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="background:#ffffff;border-left:1px solid #e5e7eb;border-right:1px solid #e5e7eb;padding:0 32px;">
              <hr style="border:none;border-top:1px solid #e5e7eb;margin:0;" />
            </td>
          </tr>
          <tr>
            <td style="background:#ffffff;padding:24px 32px;border-left:1px solid #e5e7eb;border-right:1px solid #e5e7eb;">
              <div style="font-size:10px;font-weight:700;color:#9ca3af;letter-spacing:1px;text-transform:uppercase;margin-bottom:12px;">NOTE</div>
              <div style="background:#f9fafb;border-left:3px solid #2563eb;border-radius:0 8px 8px 0;padding:16px 18px;">
                <p style="margin:0;font-size:14px;color:#1f2937;line-height:1.7;">${noteSafe}</p>
              </div>
            </td>
          </tr>
          <tr>
            <td style="background:#ffffff;border-left:1px solid #e5e7eb;border-right:1px solid #e5e7eb;padding:0 32px;">
              <hr style="border:none;border-top:1px solid #e5e7eb;margin:0;" />
            </td>
          </tr>
          ${statusSection}
          <tr>
            <td style="background:#ffffff;padding:0 32px 28px;border-left:1px solid #e5e7eb;border-right:1px solid #e5e7eb;">
              <a href="${escapeHtml(shapeUrl)}" style="display:inline-block;background:#111827;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;padding:12px 24px;border-radius:8px;letter-spacing:0.3px;">View Lead in Shape CRM →</a>
            </td>
          </tr>
          <tr>
            <td style="background:#f9fafb;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 16px 16px;padding:16px 32px;">
              <p style="color:#9ca3af;font-size:11px;margin:0 0 4px 0;">Automatically generated when a note was submitted via Shape CRM.</p>
              <p style="color:#9ca3af;font-size:11px;margin:0;"><strong>Do not reply</strong> — this is an automated notification. &nbsp;·&nbsp; Powered by Zapier + Shape CRM</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return {
    ...recipients,
    email_subject: `LO Note: ${leadName || 'Lead'} (#${leadId})`,
    email_html,
    email_body: email_html,
    template: 'disposition_note',
  };
}
