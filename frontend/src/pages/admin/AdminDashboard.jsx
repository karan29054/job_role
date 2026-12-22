import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart3,
  Briefcase,
  Building2,
  FileText,
  Power,
  Search,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import api, { getErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import Pagination from '../../components/Pagination';
import StatusBadge from '../../components/StatusBadge';
import ConfirmModal from '../../components/ConfirmModal';
import { APPLICATION_STATUSES, formatDate } from '../../utils/format';

export default function AdminDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState('overview');
  const [statsData, setStatsData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Users state
  const [users, setUsers] = useState([]);
  const [usersPage, setUsersPage] = useState(1);
  const [usersPagination, setUsersPagination] = useState(null);
  const [userSearch, setUserSearch] = useState('');
  const [userRole, setUserRole] = useState('');

  // Jobs state
  const [jobs, setJobs] = useState([]);
  const [jobsPage, setJobsPage] = useState(1);
  const [jobsPagination, setJobsPagination] = useState(null);
  const [jobSearch, setJobSearch] = useState('');
  const [jobStatus, setJobStatus] = useState('');

  // Applications state
  const [apps, setApps] = useState([]);
  const [appsPage, setAppsPage] = useState(1);
  const [appsPagination, setAppsPagination] = useState(null);
  const [appSearch, setAppSearch] = useState('');
  const [appStatus, setAppStatus] = useState('');

  // Confirm modal
  const [confirm, setConfirm] = useState(null);
  const [acting, setActing] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const { data } = await api.get('/admin/stats');
      setStatsData(data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const loadUsers = useCallback(async () => {
    try {
      const params = { page: usersPage, per_page: 10 };
      if (userRole) params.role = userRole;
      if (userSearch.trim()) params.q = userSearch.trim();
      const { data } = await api.get('/admin/users', { params });
      setUsers(data.users || []);
      setUsersPagination(data.pagination || null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }, [usersPage, userRole, userSearch, toast]);

  const loadJobs = useCallback(async () => {
    try {
      const params = { page: jobsPage, per_page: 10 };
      if (jobStatus) params.status = jobStatus;
      if (jobSearch.trim()) params.q = jobSearch.trim();
      const { data } = await api.get('/admin/jobs', { params });
      setJobs(data.jobs || []);
      setJobsPagination(data.pagination || null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }, [jobsPage, jobStatus, jobSearch, toast]);

  const loadApps = useCallback(async () => {
    try {
      const params = { page: appsPage, per_page: 10 };
      if (appStatus) params.status = appStatus;
      if (appSearch.trim()) params.q = appSearch.trim();
      const { data } = await api.get('/admin/applications', { params });
      setApps(data.applications || []);
      setAppsPagination(data.pagination || null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }, [appsPage, appStatus, appSearch, toast]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (tab === 'users' || tab === 'recruiters') {
      loadUsers();
    } else if (tab === 'jobs') {
      loadJobs();
    } else if (tab === 'applications') {
      loadApps();
    }
  }, [tab, loadUsers, loadJobs, loadApps]);

  const switchTab = (next) => {
    setTab(next);
    if (next === 'recruiters') {
      setUserRole('recruiter');
      setUsersPage(1);
    } else if (next === 'users') {
      setUserRole('');
      setUsersPage(1);
    }
  };

  const handleToggleUser = async (target) => {
    try {
      const { data } = await api.put(`/admin/users/${target.id}/toggle`);
      toast.success(data.message);
      loadUsers();
      loadStats();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleToggleJob = async (target) => {
    try {
      const { data } = await api.put(`/admin/jobs/${target.id}/toggle`);
      toast.success(data.message);
      loadJobs();
      loadStats();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleConfirmedDelete = async () => {
    if (!confirm) return;
    setActing(true);
    try {
      if (confirm.type === 'user') {
        await api.delete(`/admin/users/${confirm.item.id}`);
        toast.success(`Removed user ${confirm.item.name}.`);
        loadUsers();
      } else if (confirm.type === 'job') {
        await api.delete(`/admin/jobs/${confirm.item.id}`);
        toast.success(`Removed job "${confirm.item.title}".`);
        loadJobs();
      }
      loadStats();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setActing(false);
      setConfirm(null);
    }
  };

  if (loading) return <LoadingSpinner text="Loading admin console..." fullPage />;

  const s = statsData?.stats || {};
  const maxStatusCount = Math.max(
    1,
    ...Object.values(statsData?.applications_by_status || {})
  );
  const maxCategoryCount = Math.max(
    1,
    ...(statsData?.jobs_by_category || []).map((c) => c.count)
  );

  return (
    <div className="container py-4 py-md-5">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
        <div>
          <span className="jc-pill jc-pill-violet mb-2">
            <ShieldCheck size={13} /> Platform Administration
          </span>
          <h1 className="h3 fw-bold mb-1">Admin Control Console</h1>
          <p className="text-muted-jc small mb-0">
            Monitor users, manage recruiters, moderate job postings, and inspect applications.
          </p>
        </div>
      </div>

      {/* KPI Row */}
      <div className="row g-3 mb-4">
        {[
          { label: 'Registered Users', value: s.total_users ?? 0, sub: `${s.job_seekers ?? 0} seekers`, icon: Users, bg: '#eff6ff', color: '#2563eb' },
          { label: 'Recruiters', value: s.recruiters ?? 0, sub: 'Verified accounts', icon: Building2, bg: '#f5f3ff', color: '#7c3aed' },
          { label: 'Total Jobs', value: s.total_jobs ?? 0, sub: `${s.active_jobs ?? 0} active`, icon: Briefcase, bg: '#ecfdf5', color: '#059669' },
          { label: 'Applications', value: s.total_applications ?? 0, sub: 'Platform-wide', icon: FileText, bg: '#fffbeb', color: '#d97706' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="col-6 col-lg-3">
              <div className="jc-stat-card d-flex align-items-center gap-3">
                <div className="jc-stat-icon" style={{ background: card.bg, color: card.color }}>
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

      {/* Navigation Tabs */}
      <div className="jc-tabs mb-4">
        <button
          type="button"
          className={`jc-tab ${tab === 'overview' ? 'active' : ''}`}
          onClick={() => switchTab('overview')}
        >
          <BarChart3 size={16} /> Overview
        </button>
        <button
          type="button"
          className={`jc-tab ${tab === 'users' ? 'active' : ''}`}
          onClick={() => switchTab('users')}
        >
          <Users size={16} /> Users
        </button>
        <button
          type="button"
          className={`jc-tab ${tab === 'recruiters' ? 'active' : ''}`}
          onClick={() => switchTab('recruiters')}
        >
          <Building2 size={16} /> Recruiters
        </button>
        <button
          type="button"
          className={`jc-tab ${tab === 'jobs' ? 'active' : ''}`}
          onClick={() => switchTab('jobs')}
        >
          <Briefcase size={16} /> Job Moderation
        </button>
        <button
          type="button"
          className={`jc-tab ${tab === 'applications' ? 'active' : ''}`}
          onClick={() => switchTab('applications')}
        >
          <FileText size={16} /> Applications
        </button>
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="row g-4">
          <div className="col-lg-6">
            <div className="jc-card p-4 h-100">
              <h2 className="h6 fw-bold mb-3">Applications by Status</h2>
              <div className="d-flex flex-column gap-3">
                {Object.entries(statsData?.applications_by_status || {}).map(([st, cnt]) => (
                  <div key={st}>
                    <div className="d-flex justify-content-between small mb-1">
                      <span className="fw-medium text-ink">{st}</span>
                      <span className="fw-bold text-ink">{cnt}</span>
                    </div>
                    <div className="jc-bar-track">
                      <div
                        className="jc-bar-fill"
                        style={{
                          width: `${Math.round((cnt / maxStatusCount) * 100)}%`,
                          background:
                            st === 'Offered'
                              ? '#059669'
                              : st === 'Rejected'
                              ? '#dc2626'
                              : st === 'Shortlisted'
                              ? '#7c3aed'
                              : '#2563eb',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="col-lg-6">
            <div className="jc-card p-4 h-100">
              <h2 className="h6 fw-bold mb-3">Jobs by Category</h2>
              <div className="d-flex flex-column gap-3">
                {(statsData?.jobs_by_category || []).map((row) => (
                  <div key={row.category}>
                    <div className="d-flex justify-content-between small mb-1">
                      <span className="fw-medium text-ink">{row.category}</span>
                      <span className="fw-bold text-ink">{row.count}</span>
                    </div>
                    <div className="jc-bar-track">
                      <div
                        className="jc-bar-fill"
                        style={{
                          width: `${Math.round((row.count / maxCategoryCount) * 100)}%`,
                          background: '#0d9488',
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* USERS & RECRUITERS */}
      {(tab === 'users' || tab === 'recruiters') && (
        <>
          <div className="jc-card p-3 mb-3 d-flex flex-wrap gap-2 align-items-center justify-content-between">
            <div className="input-group" style={{ maxWidth: 320 }}>
              <span className="input-group-text bg-white border-end-0 text-muted-jc">
                <Search size={15} />
              </span>
              <input
                type="text"
                className="form-control border-start-0 ps-0"
                placeholder="Search name or email..."
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  setUsersPage(1);
                }}
              />
            </div>
            {tab === 'users' && (
              <select
                className="form-select"
                style={{ width: 175 }}
                value={userRole}
                onChange={(e) => {
                  setUserRole(e.target.value);
                  setUsersPage(1);
                }}
              >
                <option value="">All Roles</option>
                <option value="job_seeker">Job Seekers</option>
                <option value="recruiter">Recruiters</option>
                <option value="admin">Admins</option>
              </select>
            )}
          </div>

          <div className="jc-card overflow-hidden">
            <div className="table-responsive">
              <table className="table jc-table">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>{tab === 'recruiters' ? 'Company' : 'Activity'}</th>
                    <th>Joined</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <div className="fw-semibold text-ink">{u.name}</div>
                        <div className="small text-muted-jc">{u.email}</div>
                      </td>
                      <td>
                        <span
                          className={`jc-pill ${
                            u.role === 'admin'
                              ? 'jc-pill-violet'
                              : u.role === 'recruiter'
                              ? 'jc-pill-teal'
                              : 'jc-pill-blue'
                          }`}
                          style={{ textTransform: 'capitalize' }}
                        >
                          {u.role.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="small text-muted-jc">
                        {u.role === 'recruiter' ? (
                          <div>
                            <div className="fw-medium text-ink">
                              {u.profile?.company_name || '—'}
                            </div>
                            <div>{u.jobs_count} job(s) posted</div>
                          </div>
                        ) : u.role === 'job_seeker' ? (
                          `${u.applications_count} application(s)`
                        ) : (
                          'System Admin'
                        )}
                      </td>
                      <td className="small text-muted-jc">{formatDate(u.created_at)}</td>
                      <td>
                        <span
                          className={`jc-pill ${u.is_active ? 'jc-pill-green' : 'jc-pill-red'}`}
                        >
                          {u.is_active ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="text-end">
                        {u.id !== user.id ? (
                          <div className="d-inline-flex gap-1">
                            <button
                              type="button"
                              className="btn btn-sm btn-light border border-jc"
                              title={u.is_active ? 'Suspend user' : 'Activate user'}
                              onClick={() => handleToggleUser(u)}
                            >
                              <Power size={14} className={u.is_active ? 'text-warning' : 'text-success'} />
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              title="Delete user"
                              onClick={() => setConfirm({ type: 'user', item: u })}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ) : (
                          <span className="small text-muted-jc">You</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination pagination={usersPagination} onPageChange={setUsersPage} />
        </>
      )}

      {/* JOB MODERATION */}
      {tab === 'jobs' && (
        <>
          <div className="jc-card p-3 mb-3 d-flex flex-wrap gap-2 align-items-center justify-content-between">
            <div className="input-group" style={{ maxWidth: 320 }}>
              <span className="input-group-text bg-white border-end-0 text-muted-jc">
                <Search size={15} />
              </span>
              <input
                type="text"
                className="form-control border-start-0 ps-0"
                placeholder="Search title, company, or location..."
                value={jobSearch}
                onChange={(e) => {
                  setJobSearch(e.target.value);
                  setJobsPage(1);
                }}
              />
            </div>
            <select
              className="form-select"
              style={{ width: 170 }}
              value={jobStatus}
              onChange={(e) => {
                setJobStatus(e.target.value);
                setJobsPage(1);
              }}
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Suspended</option>
            </select>
          </div>

          <div className="jc-card overflow-hidden">
            <div className="table-responsive">
              <table className="table jc-table">
                <thead>
                  <tr>
                    <th>Job Listing</th>
                    <th>Recruiter</th>
                    <th>Applicants</th>
                    <th>Posted</th>
                    <th>Status</th>
                    <th className="text-end">Moderation</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map((j) => (
                    <tr key={j.id}>
                      <td>
                        <Link to={`/jobs/${j.id}`} className="fw-semibold text-ink text-decoration-none">
                          {j.title}
                        </Link>
                        <div className="small text-muted-jc">
                          {j.company} · {j.location}
                        </div>
                      </td>
                      <td>
                        <div className="small fw-medium text-ink">{j.recruiter_name}</div>
                        <div className="text-muted-jc" style={{ fontSize: '0.75rem' }}>
                          {j.recruiter_email}
                        </div>
                      </td>
                      <td className="small fw-semibold">{j.applicants_count ?? 0}</td>
                      <td className="small text-muted-jc">{formatDate(j.created_at)}</td>
                      <td>
                        <span className={`jc-pill ${j.is_active ? 'jc-pill-green' : 'jc-pill-red'}`}>
                          {j.is_active ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          <button
                            type="button"
                            className="btn btn-sm btn-light border border-jc"
                            title={j.is_active ? 'Suspend listing' : 'Restore listing'}
                            onClick={() => handleToggleJob(j)}
                          >
                            <Power size={14} className={j.is_active ? 'text-warning' : 'text-success'} />
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            title="Remove inappropriate post"
                            onClick={() => setConfirm({ type: 'job', item: j })}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination pagination={jobsPagination} onPageChange={setJobsPage} />
        </>
      )}

      {/* APPLICATIONS MONITORING */}
      {tab === 'applications' && (
        <>
          <div className="jc-card p-3 mb-3 d-flex flex-wrap gap-2 align-items-center justify-content-between">
            <div className="input-group" style={{ maxWidth: 320 }}>
              <span className="input-group-text bg-white border-end-0 text-muted-jc">
                <Search size={15} />
              </span>
              <input
                type="text"
                className="form-control border-start-0 ps-0"
                placeholder="Search candidate, job, or company..."
                value={appSearch}
                onChange={(e) => {
                  setAppSearch(e.target.value);
                  setAppsPage(1);
                }}
              />
            </div>
            <select
              className="form-select"
              style={{ width: 170 }}
              value={appStatus}
              onChange={(e) => {
                setAppStatus(e.target.value);
                setAppsPage(1);
              }}
            >
              <option value="">All Statuses</option>
              {APPLICATION_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="jc-card overflow-hidden">
            <div className="table-responsive">
              <table className="table jc-table">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Job Role</th>
                    <th>Company</th>
                    <th>Applied</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {apps.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <div className="fw-semibold text-ink">{a.seeker?.name}</div>
                        <div className="small text-muted-jc">{a.seeker?.email}</div>
                      </td>
                      <td className="small fw-medium text-ink">{a.job?.title}</td>
                      <td className="small text-muted-jc">{a.job?.company}</td>
                      <td className="small text-muted-jc">{formatDate(a.created_at)}</td>
                      <td>
                        <StatusBadge status={a.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <Pagination pagination={appsPagination} onPageChange={setAppsPage} />
        </>
      )}

      <ConfirmModal
        open={Boolean(confirm)}
        title={confirm?.type === 'user' ? 'Delete User Account?' : 'Remove Job Listing?'}
        message={
          confirm?.type === 'user'
            ? `Permanently delete "${confirm?.item?.name}" and their related records?`
            : `Permanently remove "${confirm?.item?.title}" from the platform?`
        }
        confirmText="Remove Permanently"
        loading={acting}
        onConfirm={handleConfirmedDelete}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
