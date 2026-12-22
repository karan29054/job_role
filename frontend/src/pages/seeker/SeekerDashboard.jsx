import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  Briefcase,
  Calendar,
  FileCheck2,
  FileText,
  Search,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import StatusBadge from '../../components/StatusBadge';
import JobCard from '../../components/JobCard';
import { formatDate } from '../../utils/format';

export default function SeekerDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get('/seeker/dashboard');
        setData(res.data);
      } catch {
        setData(null);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <LoadingSpinner text="Loading your dashboard..." fullPage />;

  const stats = data?.stats || {};
  const recentApps = data?.recent_applications || [];
  const recommended = data?.recommended_jobs || [];

  const statCards = [
    {
      label: 'Total Applications',
      value: stats.total_applications ?? 0,
      icon: FileText,
      bg: '#eff6ff',
      color: '#2563eb',
    },
    {
      label: 'Active / In Review',
      value: stats.under_review ?? 0,
      icon: Briefcase,
      bg: '#fffbeb',
      color: '#d97706',
    },
    {
      label: 'Shortlisted',
      value: stats.shortlisted ?? 0,
      icon: UserCheck,
      bg: '#f5f3ff',
      color: '#7c3aed',
    },
    {
      label: 'Interviews & Offers',
      value: (stats.interviews ?? 0) + (stats.offers ?? 0),
      icon: Award,
      bg: '#ecfdf5',
      color: '#059669',
    },
  ];

  return (
    <div className="container py-4 py-md-5">
      {/* Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">Welcome back, {user?.name?.split(' ')[0]}</h1>
          <p className="text-muted-jc small mb-0">
            Track your job applications, status updates, and recommended openings.
          </p>
        </div>
        <div className="d-flex gap-2">
          <Link to="/seeker/profile" className="btn-jc-outline py-2 px-3 small">
            <FileCheck2 size={16} /> Edit Profile
          </Link>
          <Link to="/jobs" className="btn-jc-primary py-2 px-3 small">
            <Search size={16} /> Browse Jobs
          </Link>
        </div>
      </div>

      {/* Profile completeness callout */}
      {(stats.profile_completeness < 100 || !data?.has_resume) && (
        <div className="jc-card p-3 p-md-4 mb-4 d-flex flex-wrap align-items-center justify-content-between gap-3 bg-white">
          <div className="flex-grow-1" style={{ minWidth: 240 }}>
            <div className="d-flex align-items-center gap-2 mb-1">
              <Sparkles size={16} className="text-primary" />
              <span className="fw-bold small text-ink">
                Profile completeness: {stats.profile_completeness ?? 0}%
              </span>
              {!data?.has_resume && <span className="jc-pill jc-pill-amber">Resume missing</span>}
            </div>
            <div className="jc-bar-track mb-1" style={{ maxWidth: 420 }}>
              <div
                className="jc-bar-fill"
                style={{ width: `${stats.profile_completeness ?? 0}%` }}
              />
            </div>
            <div className="small text-muted-jc">
              Complete your skills, education, and PDF resume to stand out to recruiters.
            </div>
          </div>
          <Link to="/seeker/profile" className="btn-jc-primary py-2 px-3 small">
            Complete Profile <ArrowRight size={15} />
          </Link>
        </div>
      )}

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

      {/* Recent Applications */}
      <div className="jc-card mb-4 overflow-hidden">
        <div className="d-flex align-items-center justify-content-between p-3 p-md-4 border-bottom border-jc">
          <h2 className="h5 fw-bold mb-0">Recent Applications</h2>
          <Link
            to="/seeker/applications"
            className="small fw-semibold text-primary text-decoration-none d-inline-flex align-items-center gap-1"
          >
            View all <ArrowRight size={14} />
          </Link>
        </div>

        {recentApps.length === 0 ? (
          <div className="p-5 text-center text-muted-jc">
            <p className="mb-3">You haven't applied to any jobs yet.</p>
            <Link to="/jobs" className="btn-jc-primary">
              Explore Open Roles
            </Link>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table jc-table">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Company</th>
                  <th>Location</th>
                  <th>Applied Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {recentApps.map((app) => (
                  <tr key={app.id}>
                    <td>
                      <Link
                        to={`/jobs/${app.job_id}`}
                        className="fw-semibold text-ink text-decoration-none"
                      >
                        {app.job?.title || 'Job Listing'}
                      </Link>
                    </td>
                    <td className="text-muted-jc">{app.job?.company || '—'}</td>
                    <td className="text-muted-jc">{app.job?.location || '—'}</td>
                    <td className="text-muted-jc small">
                      <span className="d-inline-flex align-items-center gap-1">
                        <Calendar size={13} /> {formatDate(app.created_at)}
                      </span>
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

      {/* Recommended Jobs */}
      {recommended.length > 0 && (
        <div>
          <div className="d-flex align-items-center justify-content-between mb-3">
            <h2 className="h5 fw-bold mb-0">Recommended For You</h2>
            <Link
              to="/jobs"
              className="small fw-semibold text-primary text-decoration-none d-inline-flex align-items-center gap-1"
            >
              Browse more <ArrowRight size={14} />
            </Link>
          </div>
          <div className="row g-3">
            {recommended.map((job) => (
              <div key={job.id} className="col-md-6">
                <JobCard job={job} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
