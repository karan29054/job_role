import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, ExternalLink, FileText, Trash2 } from 'lucide-react';
import api, { getErrorMessage, openProtectedResume } from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import StatusBadge from '../../components/StatusBadge';
import Pagination from '../../components/Pagination';
import ConfirmModal from '../../components/ConfirmModal';
import { APPLICATION_STATUSES, formatDate } from '../../utils/format';

export default function SeekerApplications() {
  const { toast } = useToast();
  const [applications, setApplications] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [withdrawTarget, setWithdrawTarget] = useState(null);
  const [withdrawing, setWithdrawing] = useState(false);

  const loadApps = useCallback(async (activePage, activeStatus) => {
    setLoading(true);
    try {
      const params = { page: activePage, per_page: 10 };
      if (activeStatus) params.status = activeStatus;
      const { data } = await api.get('/seeker/applications', { params });
      setApplications(data.applications || []);
      setPagination(data.pagination || null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load applications.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadApps(page, statusFilter);
  }, [loadApps, page, statusFilter]);

  const handleWithdraw = async () => {
    if (!withdrawTarget) return;
    setWithdrawing(true);
    try {
      await api.delete(`/seeker/applications/${withdrawTarget.id}`);
      toast.success('Application withdrawn.');
      setWithdrawTarget(null);
      loadApps(page, statusFilter);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <div className="container py-4 py-md-5">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">My Applications</h1>
          <p className="text-muted-jc small mb-0">
            Track every role you've applied for and monitor recruiter updates.
          </p>
        </div>
        <select
          className="form-select"
          style={{ width: 200 }}
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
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
        {loading ? (
          <LoadingSpinner text="Loading application history..." />
        ) : applications.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No applications found"
            description={
              statusFilter
                ? `You have no applications currently marked as "${statusFilter}".`
                : 'Start exploring open positions and submit your first application.'
            }
            action={
              <Link to="/jobs" className="btn-jc-primary">
                Browse Open Jobs
              </Link>
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="table jc-table">
              <thead>
                <tr>
                  <th>Job Title</th>
                  <th>Company</th>
                  <th>Applied</th>
                  <th>Resume</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => {
                  const canWithdraw =
                    app.status === 'Applied' || app.status === 'Under Review';
                  return (
                    <tr key={app.id}>
                      <td>
                        <Link
                          to={`/jobs/${app.job_id}`}
                          className="fw-semibold text-ink text-decoration-none d-inline-flex align-items-center gap-1"
                        >
                          {app.job?.title || 'Job Listing'}
                          <ExternalLink size={13} className="text-muted-jc" />
                        </Link>
                        <div className="small text-muted-jc">{app.job?.location}</div>
                      </td>
                      <td className="fw-medium">{app.job?.company || '—'}</td>
                      <td className="small text-muted-jc">{formatDate(app.created_at)}</td>
                      <td>
                        {app.resume_url ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-light border border-jc d-inline-flex align-items-center gap-1"
                            onClick={() =>
                              openProtectedResume(app.resume_url, false).catch(() =>
                                toast.error('Could not open resume.')
                              )
                            }
                          >
                            <FileText size={14} className="text-danger" /> PDF
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="text-end">
                        {canWithdraw ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger d-inline-flex align-items-center gap-1"
                            onClick={() => setWithdrawTarget(app)}
                          >
                            <Trash2 size={14} /> Withdraw
                          </button>
                        ) : (
                          <span className="small text-muted-jc">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination pagination={pagination} onPageChange={setPage} />

      <ConfirmModal
        open={Boolean(withdrawTarget)}
        title="Withdraw Application?"
        message={`Are you sure you want to withdraw your application for ${withdrawTarget?.job?.title} at ${withdrawTarget?.job?.company}?`}
        confirmText="Withdraw"
        loading={withdrawing}
        onConfirm={handleWithdraw}
        onCancel={() => setWithdrawTarget(null)}
      />
    </div>
  );
}
