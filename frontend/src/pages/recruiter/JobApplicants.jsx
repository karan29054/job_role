import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Eye, FileText, Mail, Phone, Users, X } from 'lucide-react';
import api, { getErrorMessage, openProtectedResume } from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';
import StatusBadge from '../../components/StatusBadge';
import { APPLICATION_STATUSES, formatDate } from '../../utils/format';

export default function JobApplicants() {
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [applicants, setApplicants] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [jobFilter, setJobFilter] = useState(searchParams.get('job_id') || '');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [selected, setSelected] = useState(null);

  const loadApplicants = useCallback(async (activePage, activeJobId, activeStatus) => {
    setLoading(true);
    try {
      const params = { page: activePage, per_page: 10 };
      if (activeJobId) params.job_id = activeJobId;
      if (activeStatus) params.status = activeStatus;
      const { data } = await api.get('/recruiter/applicants', { params });
      setApplicants(data.applicants || []);
      setJobs(data.jobs || []);
      setPagination(data.pagination || null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadApplicants(page, jobFilter, statusFilter);
  }, [loadApplicants, page, jobFilter, statusFilter]);

  const handleStatusChange = async (appId, newStatus) => {
    setUpdatingId(appId);
    try {
      const { data } = await api.put(`/recruiter/applications/${appId}/status`, {
        status: newStatus,
      });
      setApplicants((prev) =>
        prev.map((a) => (a.id === appId ? { ...a, status: newStatus } : a))
      );
      if (selected?.id === appId) {
        setSelected(data.application);
      }
      toast.success(`Status updated to "${newStatus}". Candidate notified!`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  };

  const handleJobFilterChange = (val) => {
    setJobFilter(val);
    setPage(1);
    if (val) setSearchParams({ job_id: val });
    else setSearchParams({});
  };

  return (
    <div className="container py-4 py-md-5">
      <div className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">Applicants</h1>
          <p className="text-muted-jc small mb-0">
            Review candidate profiles, inspect PDF resumes, and update application statuses.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <select
            className="form-select"
            style={{ minWidth: 210 }}
            value={jobFilter}
            onChange={(e) => handleJobFilterChange(e.target.value)}
          >
            <option value="">All Job Posts</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.title}
              </option>
            ))}
          </select>
          <select
            className="form-select"
            style={{ minWidth: 165 }}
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
      </div>

      <div className="jc-card overflow-hidden">
        {loading ? (
          <LoadingSpinner text="Loading applicants..." />
        ) : applicants.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No applicants found"
            description="No candidates match the selected job or status filter yet."
          />
        ) : (
          <div className="table-responsive">
            <table className="table jc-table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Position</th>
                  <th>Applied</th>
                  <th>Resume</th>
                  <th>Status</th>
                  <th className="text-end">Details</th>
                </tr>
              </thead>
              <tbody>
                {applicants.map((app) => (
                  <tr key={app.id}>
                    <td>
                      <div className="fw-semibold text-ink">{app.seeker?.name}</div>
                      <div className="small text-muted-jc">{app.seeker?.email}</div>
                    </td>
                    <td>
                      <div className="fw-medium small text-ink">{app.job?.title}</div>
                      <div className="text-muted-jc" style={{ fontSize: '0.75rem' }}>
                        {app.seeker?.experience || app.job?.location}
                      </div>
                    </td>
                    <td className="small text-muted-jc">{formatDate(app.created_at)}</td>
                    <td>
                      {app.resume_url ? (
                        <button
                          type="button"
                          className="btn btn-sm btn-light border border-jc d-inline-flex align-items-center gap-1"
                          onClick={() =>
                            openProtectedResume(app.resume_url, false).catch(() =>
                              toast.error('Failed to open resume.')
                            )
                          }
                        >
                          <FileText size={14} className="text-danger" /> View PDF
                        </button>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      <select
                        className="form-select form-select-sm"
                        style={{ minWidth: 145 }}
                        value={app.status}
                        disabled={updatingId === app.id}
                        onChange={(e) => handleStatusChange(app.id, e.target.value)}
                      >
                        {APPLICATION_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="text-end">
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary d-inline-flex align-items-center gap-1"
                        onClick={() => setSelected(app)}
                      >
                        <Eye size={14} /> Profile
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination pagination={pagination} onPageChange={setPage} />

      {/* Candidate Detail Modal */}
      {selected && (
        <div
          className="jc-modal-backdrop"
          onClick={() => setSelected(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="jc-modal-panel p-4" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 580 }}>
            <div className="d-flex align-items-start justify-content-between mb-3">
              <div>
                <h5 className="fw-bold mb-1">{selected.seeker?.name}</h5>
                <div className="small text-muted-jc">
                  Applied for <strong>{selected.job?.title}</strong> on{' '}
                  {formatDate(selected.created_at)}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-sm p-0 border-0 text-muted-jc"
                onClick={() => setSelected(null)}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            <div className="d-flex flex-wrap gap-3 small text-muted-jc mb-3 pb-3 border-bottom border-jc">
              <span className="d-inline-flex align-items-center gap-1">
                <Mail size={14} /> {selected.seeker?.email}
              </span>
              {selected.seeker?.phone && (
                <span className="d-inline-flex align-items-center gap-1">
                  <Phone size={14} /> {selected.seeker.phone}
                </span>
              )}
              <StatusBadge status={selected.status} />
            </div>

            {selected.seeker?.education && (
              <div className="mb-3">
                <div className="small fw-bold text-ink mb-1">Education</div>
                <div className="small text-muted-jc">{selected.seeker.education}</div>
              </div>
            )}

            {selected.seeker?.experience && (
              <div className="mb-3">
                <div className="small fw-bold text-ink mb-1">Experience</div>
                <div className="small text-muted-jc">{selected.seeker.experience}</div>
              </div>
            )}

            {selected.seeker?.skills_list?.length > 0 && (
              <div className="mb-3">
                <div className="small fw-bold text-ink mb-1">Skills</div>
                <div className="d-flex flex-wrap gap-1">
                  {selected.seeker.skills_list.map((sk, idx) => (
                    <span key={idx} className="jc-pill jc-pill-blue">
                      {sk}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {selected.seeker?.bio && (
              <div className="mb-3">
                <div className="small fw-bold text-ink mb-1">Summary</div>
                <div className="small text-muted-jc">{selected.seeker.bio}</div>
              </div>
            )}

            {selected.cover_note && (
              <div className="mb-3 p-3 rounded-3 bg-light border border-jc">
                <div className="small fw-bold text-ink mb-1">Cover Note</div>
                <div className="small text-body" style={{ whiteSpace: 'pre-line' }}>
                  {selected.cover_note}
                </div>
              </div>
            )}

            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 pt-3 border-top border-jc">
              <div className="d-flex gap-2">
                {selected.resume_url && (
                  <>
                    <button
                      type="button"
                      className="btn-jc-outline py-1 px-3 small"
                      onClick={() => openProtectedResume(selected.resume_url, false)}
                    >
                      <FileText size={14} /> Open PDF
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-light border border-jc d-inline-flex align-items-center gap-1"
                      onClick={() => openProtectedResume(selected.resume_url, true)}
                    >
                      <Download size={14} /> Download
                    </button>
                  </>
                )}
              </div>
              <select
                className="form-select form-select-sm"
                style={{ width: 165 }}
                value={selected.status}
                disabled={updatingId === selected.id}
                onChange={(e) => handleStatusChange(selected.id, e.target.value)}
              >
                {APPLICATION_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
