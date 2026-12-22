import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Clock,
  PlusCircle,
  Users,
} from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import { formatDate } from '../../utils/format';

export default function RecruiterDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/recruiter/dashboard');
        setData(res.data);
      } catch {
        setData(null);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <LoadingSpinner text="Loading recruiter dashboard..." fullPage />;

  const stats = data?.stats || {};
  const recentApplicants = data?.recent_applicants || [];
  const recentJobs = data?.recent_jobs || [];
  const company = data?.company_profile?.company_name;

  const statCards = [
    {
      label: 'Active Job Posts',
      value: stats.active_jobs ?? 0,
      sub: `${stats.total_jobs ?? 0} total`,
      icon: Briefcase,
      bg: '#eff6ff',
      color: '#2563eb',
    },
    {
      label: 'Total Applicants',
      value: stats.total_applicants ?? 0,
      icon: Users,
      bg: '#f5f3ff',
      color: '#7c3aed',
    },
    {
      label: 'Pending Review',
      value: stats.pending_review ?? 0,
      icon: Clock,
      bg: '#fffbeb',
      color: '#d97706',
    },
    {
      label: 'Shortlisted & Hired',
      value: (stats.shortlisted ?? 0) + (stats.interviews ?? 0) + (stats.offered ?? 0),
      icon: CheckCircle2,
      bg: '#ecfdf5',
      color: '#059669',
    },
  ];

  return (
    <div className="container py-4 py-md-5">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">
            {company ? `${company} — Hiring Hub` : `Welcome, ${user?.name?.split(' ')[0]}`}
          </h1>
          <p className="text-muted-jc small mb-0">
            Manage job listings, evaluate candidates, and track your recruitment funnel.
          </p>
        </div>
        <div className="d-flex gap-2">
          <Link to="/recruiter/profile" className="btn-jc-outline py-2 px-3 small">
            Company Profile
          </Link>
          <Link to="/recruiter/jobs/new" className="btn-jc-primary py-2 px-3 small">
            <PlusCircle size={16} /> Post New Job
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="row g-3 mb-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="col-6 col-lg-3">
              <div className="jc-stat-card d-flex align-items-center gap-3">
                <div
                  className="jc-stat-icon"
                  style={{ backgroundColor: card.bg, color: card.color }}
                >
                  <Icon size={20} />
                </div>
                <div>
                  <div className="h4 fw-bold mb-0 text-ink">{card.value}</div>
                  <div className="small text-muted-jc">{card.label}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="row g-4">
        {/* Recent Applicants */}
        <div className="col-lg-7">
          <div className="jc-card overflow-hidden h-100">
            <div className="d-flex align-items-center justify-content-between p-3 p-md-4 border-bottom border-jc">
              <h2 className="h5 fw-bold mb-0">Recent Applicants</h2>
              <Link
                to="/recruiter/applicants"
                className="small fw-semibold text-primary text-decoration-none d-inline-flex align-items-center gap-1"
              >
                View all <ArrowRight size={14} />
              </Link>
            </div>
            {recentApplicants.length === 0 ? (
              <div className="p-5 text-center text-muted-jc small">
                No applicants yet. Once candidates apply to your openings, they'll appear here.
              </div>
            ) : (
              <div className="table-responsive">
                <table className="table jc-table">
                  <thead>
                    <tr>
                      <th>Candidate</th>
                      <th>Job</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentApplicants.map((app) => (
                      <tr key={app.id}>
                        <td>
                          <div className="fw-semibold text-ink">{app.seeker?.name}</div>
                          <div className="small text-muted-jc">{app.seeker?.email}</div>
                        </td>
                        <td>
                          <div className="small fw-medium text-ink">{app.job?.title}</div>
                          <div className="text-muted-jc" style={{ fontSize: '0.75rem' }}>
                            {formatDate(app.created_at)}
                          </div>
                        </td>
                        <td>
                          <StatusBadge status={app.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Active Jobs */}
        <div className="col-lg-5">
          <div className="jc-card overflow-hidden h-100">
            <div className="d-flex align-items-center justify-content-between p-3 p-md-4 border-bottom border-jc">
              <h2 className="h5 fw-bold mb-0">Your Job Posts</h2>
              <Link
                to="/recruiter/jobs"
                className="small fw-semibold text-primary text-decoration-none d-inline-flex align-items-center gap-1"
              >
                Manage <ArrowRight size={14} />
              </Link>
            </div>
            {recentJobs.length === 0 ? (
              <div className="p-5 text-center">
                <p className="text-muted-jc small mb-3">You haven't posted any jobs yet.</p>
                <Link to="/recruiter/jobs/new" className="btn-jc-primary py-2 px-3 small">
                  Post Your First Job
                </Link>
              </div>
            ) : (
              <div className="divide-y">
                {recentJobs.map((job) => (
                  <div
                    key={job.id}
                    className="p-3 px-md-4 border-bottom border-jc d-flex align-items-center justify-content-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="fw-semibold small text-ink text-truncate">{job.title}</div>
                      <div className="text-muted-jc" style={{ fontSize: '0.78rem' }}>
                        {job.location} · {job.applicants_count ?? 0} applicants
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-2 flex-shrink-0">
                      <span
                        className={`jc-pill ${job.is_active ? 'jc-pill-green' : 'jc-pill-neutral'}`}
                      >
                        {job.is_active ? 'Active' : 'Closed'}
                      </span>
                      <Link
                        to={`/recruiter/applicants?job_id=${job.id}`}
                        className="btn btn-sm btn-light border border-jc"
                      >
                        Review
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
