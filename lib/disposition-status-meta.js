/** Matches disposition page STATUS_MAP + Zapier status slug → email display. */
export const DISPOSITION_STATUS_META = {
  advanced: {
    label: 'Advanced',
    subtitle: 'Moving forward',
    category: 'GREEN',
    color: '#16a34a',
  },
  did_not_advance: {
    label: 'Did Not Advance',
    subtitle: 'Stalled — no path',
    category: 'YELLOW',
    color: '#eab308',
  },
  not_contacted: {
    label: 'Not Contacted',
    subtitle: 'Voicemail / no conversation',
    category: 'YELLOW',
    color: '#f59e0b',
  },
  turndown: {
    label: 'Turndown',
    subtitle: 'Not interested',
    category: 'RED',
    color: '#dc2626',
  },
  bad_lead: {
    label: 'Bad Lead',
    subtitle: 'Dead / wrong number',
    category: 'RED',
    color: '#b91c1c',
  },
  help_requested: {
    label: 'Help Requested',
    subtitle: 'Needs assistance',
    category: 'PURPLE',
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
