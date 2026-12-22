import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Briefcase,
  Edit3,
  PlusCircle,
  Power,
  Trash2,
  Users,
} from 'lucide-react';
import api, { getErrorMessage } from '../../api/axios';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import EmptyState from '../../components/EmptyState';
import Pagination from '../../components/Pagination';
import ConfirmModal from '../../components/ConfirmModal';
import { JobTypeBadge } from '../../components/StatusBadge';
import { formatCurrency, formatDate } from '../../utils/format';

export default function ManageJobs() {
  const { toast } = useToast();
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadJobs = useCallback(async (activePage) => {
    setLoading(true);
    try {
      const { data } = await api.get('/recruiter/jobs', {
        params: { page: activePage, per_page: 10 },
      });
      setJobs(data.jobs || []);
      setPagination(data.pagination || null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadJobs(page);
  }, [loadJobs, page]);

  const handleToggleActive = async (job) => {
    try {
      await api.put(`/recruiter/jobs/${job.id}`, { is_active: !job.is_active });
      toast.success(`Job "${job.title}" ${!job.is_active ? 'reopened' : 'closed'}.`);
      loadJobs(page);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/recruiter/jobs/${deleteTarget.id}`);
      toast.success(`Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
      loadJobs(page);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="container py-4 py-md-5">
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
        <div>
          <h1 className="h3 fw-bold mb-1">Manage Job Listings</h1>
          <p className="text-muted-jc small mb-0">
            Edit openings, pause applications, review applicants, or remove outdated posts.
          </p>
        </div>
        <Link to="/recruiter/jobs/new" className="btn-jc-primary py-2 px-3">
          <PlusCircle size={16} /> Post New Job
        </Link>
      </div>

      <div className="jc-card overflow-hidden">
        {loading ? (
          <LoadingSpinner text="Loading your jobs..." />
        ) : jobs.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No job listings yet"
            description="Create your first job vacancy to start receiving qualified applications."
            action={
              <Link to="/recruiter/jobs/new" className="btn-jc-primary">
                <PlusCircle size={16} /> Post a Job
              </Link>
            }
          />
        ) : (
          <div className="table-responsive">
            <table className="table jc-table">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Type / Salary</th>
                  <th>Applicants</th>
                  <th>Deadline</th>
                  <th>Status</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td>
                      <Link
                        to={`/jobs/${job.id}`}
                        className="fw-semibold text-ink text-decoration-none"
                      >
                        {job.title}
                      </Link>
                      <div className="small text-muted-jc">
                        {job.category} · {job.location}
                      </div>
                    </td>
                    <td>
                      <div className="mb-1">
                        <JobTypeBadge jobType={job.job_type} />
                      </div>
                      <div className="small text-muted-jc">{formatCurrency(job.salary)}/yr</div>
                    </td>
                    <td>
                      <Link
                        to={`/recruiter/applicants?job_id=${job.id}`}
                        className="jc-pill jc-pill-blue text-decoration-none"
                      >
                        <Users size={13} /> {job.applicants_count ?? 0}
                      </Link>
                    </td>
                    <td className="small text-muted-jc">
                      {job.deadline ? formatDate(job.deadline) : 'Open'}
                    </td>
                    <td>
                      <span
                        className={`jc-pill ${job.is_active ? 'jc-pill-green' : 'jc-pill-neutral'}`}
                      >
                        {job.is_active ? 'Active' : 'Closed'}
                      </span>
                    </td>
                    <td className="text-end">
                      <div className="d-inline-flex gap-1">
                        <Link
                          to={`/recruiter/jobs/${job.id}/edit`}
                          className="btn btn-sm btn-light border border-jc"
                          title="Edit job"
                        >
                          <Edit3 size={14} />
                        </Link>
                        <button
                          type="button"
                          className="btn btn-sm btn-light border border-jc"
                          title={job.is_active ? 'Close job' : 'Reopen job'}
                          onClick={() => handleToggleActive(job)}
                        >
                          <Power size={14} className={job.is_active ? 'text-warning' : 'text-success'} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-danger"
                          title="Delete job"
                          onClick={() => setDeleteTarget(job)}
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
        )}
      </div>

      <Pagination pagination={pagination} onPageChange={setPage} />

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Job Posting?"
        message={`Deleting "${deleteTarget?.title}" will permanently remove this listing and all associated applications. This action cannot be undone.`}
        confirmText="Delete Job"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
