export function formatCurrency(amount) {
  if (amount === null || amount === undefined || amount === '') return 'Competitive';
  const num = Number(amount);
  if (Number.isNaN(num)) return 'Competitive';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDate(dateStr) {
  if (!dateStr) return '—';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeTime(dateStr) {
  if (!dateStr) return '';
  const raw = dateStr.endsWith('Z') ? dateStr : `${dateStr}Z`;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return '';
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return formatDate(dateStr);
}

export function getCompanyInitials(company) {
  if (!company) return 'JC';
  const words = company.trim().split(/\s+/);
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

const AVATAR_PALETTES = [
  { bg: '#eff6ff', fg: '#1d4ed8' },
  { bg: '#ecfdf5', fg: '#047857' },
  { bg: '#f5f3ff', fg: '#6d28d9' },
  { bg: '#fff7ed', fg: '#c2410c' },
  { bg: '#f0fdfa', fg: '#0f766e' },
  { bg: '#fdf2f8', fg: '#be185d' },
];

export function getCompanyPalette(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];
}

export function getDashboardPath(role) {
  if (role === 'recruiter') return '/recruiter/dashboard';
  if (role === 'admin') return '/admin/dashboard';
  return '/seeker/dashboard';
}

export const JOB_CATEGORIES = [
  'Software Engineering',
  'Data & AI',
  'Product & Design',
  'Marketing',
  'Finance',
  'Operations',
  'Sales',
  'Cybersecurity',
  'Healthcare',
  'Other',
];

export const JOB_TYPES = ['Full-time', 'Part-time', 'Contract', 'Remote', 'Internship'];

export const APPLICATION_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview',
  'Offered',
  'Rejected',
];
