const STATUS_CLASSES = {
  Applied: 'jc-pill jc-pill-blue',
  'Under Review': 'jc-pill jc-pill-amber',
  Shortlisted: 'jc-pill jc-pill-violet',
  Interview: 'jc-pill jc-pill-teal',
  Offered: 'jc-pill jc-pill-green',
  Rejected: 'jc-pill jc-pill-red',
};

export default function StatusBadge({ status }) {
  const cls = STATUS_CLASSES[status] || 'jc-pill jc-pill-neutral';
  return <span className={cls}>{status}</span>;
}

export function JobTypeBadge({ jobType }) {
  const map = {
    'Full-time': 'jc-pill-blue',
    Remote: 'jc-pill-teal',
    'Part-time': 'jc-pill-amber',
    Contract: 'jc-pill-violet',
    Internship: 'jc-pill-green',
  };
  return <span className={`jc-pill ${map[jobType] || 'jc-pill-neutral'}`}>{jobType}</span>;
}
