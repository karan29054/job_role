import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  ExternalLink,
  FileText,
  Globe,
  MapPin,
  Send,
  Tag,
  Upload,
  Users,
  X,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge, { JobTypeBadge } from '../components/StatusBadge';
import {
  formatCurrency,
  formatDate,
  getCompanyInitials,
  getCompanyPalette,
} from '../utils/format';

export default function JobDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [showApplyModal, setShowApplyModal] = useState(false);
  const [coverNote, setCoverNote] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [applyError, setApplyError] = useState('');

  const loadJob = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/jobs/${id}`);
      setJob(data.job);
    } catch (err) {
      setError(getErrorMessage(err, 'Job listing not found.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadJob();
  }, [loadJob]);

  const handleOpenApply = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/jobs/${id}` } } });
      return;
    }
    setApplyError('');
    setShowApplyModal(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setResumeFile(null);
      return;
    }
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setApplyError('Only PDF files (.pdf) are allowed.');
      e.target.value = '';
      setResumeFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setApplyError('Resume file must be 5 MB or smaller.');
      e.target.value = '';
      setResumeFile(null);
      return;
    }
    setApplyError('');
    setResumeFile(file);
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setApplyError('');
    try {
      if (resumeFile) {
        const formData = new FormData();
        formData.append('job_id', job.id);
        formData.append('cover_note', coverNote);
        formData.append('resume', resumeFile);
        await api.post('/seeker/applications', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
      } else {
        await api.post('/seeker/applications', {
          job_id: job.id,
          cover_note: coverNote,
        });
      }
      toast.success(`Application submitted for ${job.title}!`);
      setShowApplyModal(false);
      setCoverNote('');
      setResumeFile(null);
      loadJob();
    } catch (err) {
      setApplyError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading job details..." fullPage />;

  if (error || !job) {
    return (
      <div className="container py-5 text-center">
        <div className="jc-card p-5 mx-auto" style={{ maxWidth: 520 }}>
          <h4 className="fw-bold mb-2">Job Unavailable</h4>
          <p className="text-muted-jc mb-4">{error || 'This listing may have been removed.'}</p>
          <Link to="/jobs" className="btn-jc-primary">
            <ArrowLeft size={16} /> Back to Jobs
          </Link>
        </div>
      </div>
    );
  }

  const palette = getCompanyPalette(job.company);
  const requirementsList = (job.requirements || '')
    .split('\n')
    .map((line) => line.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean);
  const deadlinePassed = job.deadline && new Date(job.deadline) < new Date(new Date().toDateString());
  const hasProfileResume = Boolean(user?.profile?.resume);

  return (
    <div className="container py-4 py-md-5">
      <Link
        to="/jobs"
        className="small fw-semibold text-muted-jc text-decoration-none d-inline-flex align-items-center gap-1 mb-3"
      >
        <ArrowLeft size={15} /> Back to job listings
      </Link>

      <div className="row g-4">
        {/* Main Column */}
        <div className="col-lg-8">
          <div className="jc-card p-4 p-md-5 mb-4">
            <div className="d-flex flex-wrap align-items-start justify-content-between gap-3 mb-4">
              <div className="d-flex align-items-center gap-3">
                <div
                  className="jc-company-avatar jc-company-avatar-lg"
                  style={{ backgroundColor: palette.bg, color: palette.fg }}
                >
                  {getCompanyInitials(job.company)}
                </div>
                <div>
                  <div className="small fw-semibold text-primary mb-1">{job.company}</div>
                  <h1 className="h3 fw-bold mb-1">{job.title}</h1>
                  <div className="d-flex flex-wrap align-items-center gap-2 small text-muted-jc">
                    <span className="d-inline-flex align-items-center gap-1">
                      <MapPin size={14} /> {job.location}
                    </span>
                    <span>•</span>
                    <span className="d-inline-flex align-items-center gap-1">
                      <Tag size={14} /> {job.category}
                    </span>
                  </div>
                </div>
              </div>
              <JobTypeBadge jobType={job.job_type} />
            </div>

            <div className="row g-3 p-3 rounded-3 bg-light border border-jc mb-4">
              <div className="col-6 col-md-3">
                <div className="small text-muted-jc d-flex align-items-center gap-1">
                  <DollarSign size={14} /> Salary
                </div>
                <div className="fw-bold text-ink small mt-1">{formatCurrency(job.salary)}/yr</div>
              </div>
              <div className="col-6 col-md-3">
                <div className="small text-muted-jc d-flex align-items-center gap-1">
                  <Calendar size={14} /> Posted
                </div>
                <div className="fw-bold text-ink small mt-1">{formatDate(job.created_at)}</div>
              </div>
              <div className="col-6 col-md-3">
                <div className="small text-muted-jc d-flex align-items-center gap-1">
                  <Clock size={14} /> Deadline
                </div>
                <div className={`fw-bold small mt-1 ${deadlinePassed ? 'text-danger' : 'text-ink'}`}>
                  {job.deadline ? formatDate(job.deadline) : 'Open until filled'}
                </div>
              </div>
              <div className="col-6 col-md-3">
                <div className="small text-muted-jc d-flex align-items-center gap-1">
                  <Users size={14} /> Applicants
                </div>
                <div className="fw-bold text-ink small mt-1">{job.applicants_count ?? 0}</div>
              </div>
            </div>

            <div className="mb-4">
              <h2 className="h5 fw-bold mb-2">Role Overview</h2>
              <p className="text-body mb-0" style={{ whiteSpace: 'pre-line', lineHeight: 1.7 }}>
                {job.description}
              </p>
            </div>

            {requirementsList.length > 0 && (
              <div>
                <h2 className="h5 fw-bold mb-3">Requirements & Qualifications</h2>
                <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
                  {requirementsList.map((req, idx) => (
                    <li key={idx} className="d-flex align-items-start gap-2">
                      <CheckCircle2 size={18} className="text-success flex-shrink-0 mt-1" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="col-lg-4">
          <div className="jc-card p-4 mb-4">
            <h5 className="fw-bold mb-3">Ready to Apply?</h5>
            {!job.is_active ? (
              <div className="alert alert-secondary small mb-0">
                This position is currently closed and not accepting new applications.
              </div>
            ) : deadlinePassed ? (
              <div className="alert alert-danger small mb-0">
                The application deadline for this role has passed.
              </div>
            ) : job.has_applied ? (
              <div className="p-3 rounded-3 bg-success bg-opacity-10 border border-success border-opacity-25">
                <div className="d-flex align-items-center gap-2 text-success fw-bold small mb-2">
                  <CheckCircle2 size={18} /> You already applied
                </div>
                <div className="d-flex align-items-center justify-content-between small mb-3">
                  <span className="text-muted-jc">Current status:</span>
                  <StatusBadge status={job.application_status} />
                </div>
                <Link to="/seeker/applications" className="btn-jc-outline w-100 small py-2">
                  Track Application
                </Link>
              </div>
            ) : isAuthenticated && user.role !== 'job_seeker' ? (
              <div className="alert alert-info small mb-0">
                You are signed in as a <strong className="text-capitalize">{user.role}</strong>.
                Only job seekers can submit applications.
              </div>
            ) : (
              <>
                <p className="small text-muted-jc mb-3">
                  Submit your application with your PDF resume and an optional short note to the
                  hiring team.
                </p>
                <button
                  type="button"
                  onClick={handleOpenApply}
                  className="btn-jc-primary w-100 py-2"
                >
                  <Send size={16} /> Apply Now
                </button>
                {!isAuthenticated && (
                  <p className="small text-muted-jc text-center mt-2 mb-0">
                    You'll be prompted to sign in first.
                  </p>
                )}
              </>
            )}
          </div>

          {/* Company card */}
          <div className="jc-card p-4">
            <h6 className="fw-bold text-uppercase small text-muted-jc mb-3 d-flex align-items-center gap-2">
              <Building2 size={15} /> About {job.company}
            </h6>
            <p className="small text-muted-jc mb-3">
              {job.company_profile?.company_description ||
                `${job.company} is actively hiring on JobConnect. Explore their open positions and apply directly.`}
            </p>
            <div className="d-flex flex-column gap-2 small">
              {job.company_profile?.industry && (
                <div className="d-flex justify-content-between">
                  <span className="text-muted-jc">Industry</span>
                  <span className="fw-semibold text-ink">{job.company_profile.industry}</span>
                </div>
              )}
              {job.company_profile?.location && (
                <div className="d-flex justify-content-between">
                  <span className="text-muted-jc">HQ</span>
                  <span className="fw-semibold text-ink">{job.company_profile.location}</span>
                </div>
              )}
              {job.company_profile?.website && (
                <a
                  href={job.company_profile.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-jc-outline w-100 mt-2 py-2 small"
                >
                  <Globe size={15} /> Visit Website <ExternalLink size={13} />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Apply Modal */}
      {showApplyModal && (
        <div
          className="jc-modal-backdrop"
          onClick={() => !submitting && setShowApplyModal(false)}
          role="dialog"
          aria-modal="true"
        >
          <div className="jc-modal-panel p-4" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex align-items-start justify-content-between mb-3">
              <div>
                <h5 className="fw-bold mb-1">Apply for {job.title}</h5>
                <div className="small text-muted-jc">{job.company} · {job.location}</div>
              </div>
              <button
                type="button"
                className="btn btn-sm p-0 border-0 text-muted-jc"
                onClick={() => setShowApplyModal(false)}
                aria-label="Close modal"
              >
                <X size={20} />
              </button>
            </div>

            {applyError && <div className="alert alert-danger small py-2">{applyError}</div>}

            <form onSubmit={handleApplySubmit}>
              <div className="mb-3">
                <label className="form-label">Resume (PDF)</label>
                {hasProfileResume && !resumeFile && (
                  <div className="p-2 px-3 rounded-3 bg-light border border-jc d-flex align-items-center gap-2 small mb-2">
                    <FileText size={16} className="text-primary" />
                    <span className="fw-medium text-ink text-truncate flex-grow-1">
                      Using profile resume: {user.profile.resume}
                    </span>
                    <span className="jc-pill jc-pill-green">Ready</span>
                  </div>
                )}
                <label className="jc-dropzone d-block cursor-pointer py-3">
                  <Upload size={20} className="text-primary mb-1" />
                  <div className="small fw-semibold text-ink">
                    {resumeFile
                      ? resumeFile.name
                      : hasProfileResume
                      ? 'Or upload a tailored PDF resume (optional)'
                      : 'Upload your PDF resume (required, max 5 MB)'}
                  </div>
                  <div className="text-muted-jc" style={{ fontSize: '0.76rem' }}>
                    Accepted format: .pdf only
                  </div>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    className="d-none"
                    onChange={handleFileChange}
                  />
                </label>
              </div>

              <div className="mb-4">
                <label className="form-label">Cover Note (optional)</label>
                <textarea
                  className="form-control"
                  rows={4}
                  maxLength={2000}
                  placeholder="Share a short note about why you're a great fit for this role..."
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                />
                <div className="form-text text-end">{coverNote.length}/2000</div>
              </div>

              <div className="d-flex justify-content-end gap-2">
                <button
                  type="button"
                  className="btn-jc-outline"
                  onClick={() => setShowApplyModal(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-jc-primary" disabled={submitting}>
                  <Send size={15} /> {submitting ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
