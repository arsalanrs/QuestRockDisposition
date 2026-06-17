/** Admin recipients when LO selects status or submits a note (Sam + Arsalan + Nikk). */
export function getDispositionNotifyRecipients() {
  const to =
    process.env.DISPOSITION_NOTIFY_EMAIL?.trim() ||
    process.env.ADMIN_NOTIFICATION_EMAIL?.trim() ||
    'sam@questrock.com';

  const cc =
    process.env.DISPOSITION_NOTIFY_CC?.trim() ||
    process.env.ADMIN_NOTIFICATION_CC?.trim() ||
    'arashid@questrock.com,nikksmith@questrock.com';

  return { email_to: to, email_cc: cc };
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function leadInitials(leadName) {
  const parts = String(leadName ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return String(leadName ?? '?').slice(0, 1).toUpperCase() || '?';
}

export function formatNotifyTime(iso) {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) {
    return new Date().toLocaleString('en-US', { timeZone: 'America/New_York' });
  }
  return date.toLocaleString('en-US', {
    timeZone: 'America/New_York',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function shapeLeadEditUrl(leadId) {
  const base = (
    process.env.SHAPE_PROSPECT_BASE_URL || 'https://secure.setshape.com/prospects'
  ).replace(/\/$/, '');
  return `${base}/${leadId}/edit`;
}
