/** Matches disposition page STATUS_MAP + Zapier status slug → email display. */
export const DISPOSITION_STATUS_META = {
  first_call_appt: {
    label: 'First Call Appt',
    subtitle: 'Scheduled',
    category: 'MOVING FORWARD',
    color: '#16a34a',
  },
  pitch_appt: {
    label: 'Pitch Appt',
    subtitle: 'Scheduled',
    category: 'MOVING FORWARD',
    color: '#15803d',
  },
  turndown: {
    label: 'Turndown',
    subtitle: 'Bad Lead',
    category: 'DEAD / DENIED',
    color: '#b91c1c',
  },
  missed_appt: {
    label: 'Missed Appt',
    subtitle: 'Rescheduling',
    category: 'DEAD / DENIED',
    color: '#b91c1c',
  },
  not_contacted: {
    label: 'Not Contacted',
    subtitle: 'Did Not Advance',
    category: 'HOLD / URGENT',
    color: '#ea580c',
  },
  help_requested: {
    label: 'Help Requested',
    subtitle: 'Needs Assistance',
    category: 'HOLD / URGENT',
    color: '#7c3aed',
  },
};

export function getStatusMeta(statusSlug) {
  return (
    DISPOSITION_STATUS_META[statusSlug] || {
      label: statusSlug || 'Unknown',
      subtitle: '',
      category: 'DISPOSITION',
      color: '#6b7280',
    }
  );
}
