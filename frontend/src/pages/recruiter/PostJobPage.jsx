import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Briefcase, Save } from 'lucide-react';
import api, { getErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import { JOB_CATEGORIES, JOB_TYPES } from '../../utils/format';

export default function PostJobPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(isEditing);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title: '',
    company: user?.profile?.company_name || '',
    category: 'Software Engineering',
    location: '',
    job_type: 'Full-time',
    salary: '',
    deadline: '',
    description: '',
    requirements: '',
    is_active: true,
  });

  useEffect(() => {
    if (!isEditing) return;
    const loadJob = async () => {
      try {
        const { data } = await api.get(`/jobs/${id}`);
        const j = data.job;
        setForm({
          title: j.title || '',
          company: j.company || '',
          category: j.category || 'Software Engineering',
          location: j.location || '',
          job_type: j.job_type || 'Full-time',
          salary: j.salary != null ? String(j.salary) : '',
          deadline: j.deadline || '',
          description: j.description || '',
          requirements: j.requirements || '',
          is_active: Boolean(j.is_active),
        });
      } catch (err) {
        setError(getErrorMessage(err, 'Unable to load job details.'));
      } finally {
        setLoading(false);
      }
    };
    loadJob();
  }, [id, isEditing]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.title.trim().length < 3) {
      setError('Job title must be at least 3 characters.');
      return;
    }
    if (form.company.trim().length < 2) {
      setError('Company name is required.');
      return;
    }
    if (form.location.trim().length < 2) {
      setError('Location is required.');
      return;
    }
    if (form.description.trim().length < 20) {
      setError('Job description must be at least 20 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        title: form.title.trim(),
        company: form.company.trim(),
        location: form.location.trim(),
        description: form.description.trim(),
        requirements: form.requirements.trim(),
        salary: form.salary === '' ? null : Number(form.salary),
        deadline: form.deadline || null,
      };
      if (isEditing) {
        await api.put(`/recruiter/jobs/${id}`, payload);
        toast.success('Job listing updated!');
      } else {
        await api.post('/recruiter/jobs', payload);
        toast.success('Job vacancy published!');
      }
      navigate('/recruiter/jobs');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading job listing..." fullPage />;

  return (
    <div className="container py-4 py-md-5">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <Link
            to="/recruiter/jobs"
            className="small fw-semibold text-muted-jc text-decoration-none d-inline-flex align-items-center gap-1 mb-3"
          >
            <ArrowLeft size={15} /> Back to My Jobs
          </Link>

          <div className="mb-4">
            <h1 className="h3 fw-bold mb-1">
              {isEditing ? 'Edit Job Vacancy' : 'Post a New Job'}
            </h1>
            <p className="text-muted-jc small mb-0">
              Provide clear role details and qualifications to attract the best candidates.
            </p>
          </div>

          <div className="jc-card p-4 p-md-5">
            {error && <div className="alert alert-danger small py-2 mb-3">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="row g-3 mb-3">
                <div className="col-md-8">
                  <label className="form-label">Job Title *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Senior Full-Stack Engineer"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Job Type *</label>
                  <select
                    className="form-select"
                    value={form.job_type}
                    onChange={(e) => setForm({ ...form, job_type: e.target.value })}
                  >
                    {JOB_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label">Company Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. NovaTech Solutions"
                    value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-select"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                  >
                    {JOB_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-4">
                  <label className="form-label">Location *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="City or Remote"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Annual Salary (USD)</label>
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    className="form-control"
                    placeholder="e.g. 120000"
                    value={form.salary}
                    onChange={(e) => setForm({ ...form, salary: e.target.value })}
                  />
                </div>
                <div className="col-md-4">
                  <label className="form-label">Application Deadline</label>
                  <input
                    type="date"
                    className="form-control"
                    value={form.deadline}
                    onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                  />
                </div>

                <div className="col-12">
                  <label className="form-label">Job Description *</label>
                  <textarea
                    className="form-control"
                    rows={5}
                    placeholder="Describe the role, responsibilities, team, and impact..."
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    required
                  />
                </div>
                <div className="col-12">
                  <label className="form-label">Requirements (one per line)</label>
                  <textarea
                    className="form-control"
                    rows={4}
                    placeholder={'3+ years with React and Python\nExperience with MySQL\nStrong communication skills'}
                    value={form.requirements}
                    onChange={(e) => setForm({ ...form, requirements: e.target.value })}
                  />
                </div>

                {isEditing && (
                  <div className="col-12">
                    <div className="form-check form-switch">
                      <input
                        className="form-check-input"
                        type="checkbox"
                        id="job-active-toggle"
                        checked={form.is_active}
                        onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                      />
                      <label className="form-check-label small fw-semibold" htmlFor="job-active-toggle">
                        Accepting applications (Active listing)
                      </label>
                    </div>
                  </div>
                )}
              </div>

              <div className="d-flex justify-content-end gap-2 pt-2">
                <Link to="/recruiter/jobs" className="btn-jc-outline">
                  Cancel
                </Link>
                <button type="submit" className="btn-jc-primary px-4" disabled={submitting}>
                  {isEditing ? <Save size={16} /> : <Briefcase size={16} />}
                  {submitting
                    ? 'Saving...'
                    : isEditing
                    ? 'Update Job'
                    : 'Publish Job'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
