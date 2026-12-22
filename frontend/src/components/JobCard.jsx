import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, CheckCircle2, DollarSign, MapPin, Tag } from 'lucide-react';
import {
  formatCurrency,
  formatRelativeTime,
  getCompanyInitials,
  getCompanyPalette,
} from '../utils/format';
import { JobTypeBadge } from './StatusBadge';

export default function JobCard({ job }) {
  const palette = getCompanyPalette(job.company);

  return (
    <Link to={`/jobs/${job.id}`} className="text-decoration-none d-block h-100">
      <article className="jc-card jc-card-hover p-4 h-100 d-flex flex-column">
        <div className="d-flex align-items-start justify-content-between gap-3 mb-3">
          <div className="d-flex align-items-center gap-3 min-w-0">
            <div
              className="jc-company-avatar"
              style={{ backgroundColor: palette.bg, color: palette.fg }}
            >
              {getCompanyInitials(job.company)}
            </div>
            <div className="min-w-0">
              <div className="small fw-semibold text-muted-jc text-truncate">{job.company}</div>
              <h5 className="fw-bold mb-0 fs-6 text-ink text-truncate">{job.title}</h5>
            </div>
          </div>
          <JobTypeBadge jobType={job.job_type} />
        </div>

        <p className="small text-muted-jc mb-3 flex-grow-1" style={{ lineHeight: 1.55 }}>
          {job.description_preview}
        </p>

        <div className="d-flex flex-wrap gap-2 mb-3">
          <span className="jc-pill jc-pill-neutral">
            <MapPin size={12} /> {job.location}
          </span>
          <span className="jc-pill jc-pill-neutral">
            <Tag size={12} /> {job.category}
          </span>
          {job.salary != null && (
            <span className="jc-pill jc-pill-green">
              <DollarSign size={12} /> {formatCurrency(job.salary)}/yr
            </span>
          )}
        </div>

        <div className="pt-3 border-top border-jc d-flex align-items-center justify-content-between gap-2 mt-auto">
          <span className="small text-muted-jc d-inline-flex align-items-center gap-1">
            <Calendar size={13} /> {formatRelativeTime(job.created_at) || 'Recently posted'}
          </span>
          {job.has_applied ? (
            <span className="jc-pill jc-pill-green">
              <CheckCircle2 size={13} /> Applied
            </span>
          ) : (
            <span className="small fw-semibold text-primary d-inline-flex align-items-center gap-1">
              View Details <ArrowRight size={14} />
            </span>
          )}
        </div>
      </article>
    </Link>
  );
}
