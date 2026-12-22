import { useEffect, useState } from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  Save,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import api, { getErrorMessage, openProtectedResume } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';
import ConfirmModal from '../../components/ConfirmModal';

export default function SeekerProfile() {
  const { updateUserState } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showRemoveResume, setShowRemoveResume] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    location: '',
    skills: '',
    education: '',
    experience: '',
    bio: '',
  });
  const [profileMeta, setProfileMeta] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const { data } = await api.get('/seeker/profile');
        setForm({
          name: data.user?.name || '',
          email: data.user?.email || '',
          phone: data.profile?.phone || '',
          location: data.profile?.location || '',
          skills: data.profile?.skills || '',
          education: data.profile?.education || '',
          experience: data.profile?.experience || '',
          bio: data.profile?.bio || '',
        });
        setProfileMeta(data.profile);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    if (form.name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put('/seeker/profile', {
        name: form.name.trim(),
        phone: form.phone.trim(),
        location: form.location.trim(),
        skills: form.skills.trim(),
        education: form.education.trim(),
        experience: form.experience.trim(),
        bio: form.bio.trim(),
      });
      setProfileMeta(data.profile);
      updateUserState({ ...data.user, profile: data.profile });
      toast.success('Profile updated successfully!');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Only PDF files (.pdf) are allowed.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Resume must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('resume', file);
      const { data } = await api.post('/seeker/resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setProfileMeta(data.profile);
      const meRes = await api.get('/auth/me');
      updateUserState(meRes.data.user);
      toast.success('Resume uploaded successfully!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDeleteResume = async () => {
    try {
      const { data } = await api.delete('/seeker/resume');
      setProfileMeta(data.profile);
      const meRes = await api.get('/auth/me');
      updateUserState(meRes.data.user);
      toast.info('Resume removed from profile.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setShowRemoveResume(false);
    }
  };

  const handleViewResume = async (download = false) => {
    try {
      await openProtectedResume(profileMeta.resume_url, download);
    } catch {
      toast.error('Could not open resume file.');
    }
  };

  if (loading) return <LoadingSpinner text="Loading your profile..." fullPage />;

  const skillsPreview = form.skills
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="container py-4 py-md-5">
      <div className="mb-4">
        <h1 className="h3 fw-bold mb-1">Candidate Profile & Resume</h1>
        <p className="text-muted-jc small mb-0">
          Keep your profile updated so recruiters immediately see your strengths.
        </p>
      </div>

      <div className="row g-4">
        {/* Profile Form */}
        <div className="col-lg-8">
          <div className="jc-card p-4 p-md-5">
            <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2">
              <User size={18} className="text-primary" /> Personal & Career Details
            </h2>

            {error && <div className="alert alert-danger small py-2 mb-3">{error}</div>}

            <form onSubmit={handleSave}>
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label">Full Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Email Address</label>
                  <input type="email" className="form-control bg-light" value={form.email} disabled />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Phone Number</label>
                  <input
                    type="tel"
                    className="form-control"
                    placeholder="+91 98765 43210"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Location</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="City, Country or Remote"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Education</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. B.Tech in Computer Science (2025)"
                    value={form.education}
                    onChange={(e) => setForm({ ...form, education: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Experience Level</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 2 Years / Fresher"
                    value={form.experience}
                    onChange={(e) => setForm({ ...form, experience: e.target.value })}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label">Skills (comma-separated)</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="React, Python, Flask, MySQL, Bootstrap, Git"
                    value={form.skills}
                    onChange={(e) => setForm({ ...form, skills: e.target.value })}
                  />
                  {skillsPreview.length > 0 && (
                    <div className="d-flex flex-wrap gap-1 mt-2">
                      {skillsPreview.map((skill, idx) => (
                        <span key={idx} className="jc-pill jc-pill-blue">
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="col-12">
                  <label className="form-label">Professional Summary</label>
                  <textarea
                    className="form-control"
                    rows={4}
                    maxLength={2000}
                    placeholder="Summarize your background, key projects, and what you're looking for next..."
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  />
                </div>
              </div>

              <button type="submit" className="btn-jc-primary px-4" disabled={saving}>
                <Save size={16} /> {saving ? 'Saving changes...' : 'Save Profile'}
              </button>
            </form>
          </div>
        </div>

        {/* Resume Upload Card */}
        <div className="col-lg-4">
          <div className="jc-card p-4">
            <h2 className="h5 fw-bold mb-1 d-flex align-items-center gap-2">
              <FileText size={18} className="text-primary" /> Resume (PDF)
            </h2>
            <p className="small text-muted-jc mb-3">
              Upload your latest resume once and use it when applying to jobs.
            </p>

            {profileMeta?.resume ? (
              <div className="p-3 rounded-3 bg-light border border-jc mb-3">
                <div className="d-flex align-items-center gap-2 mb-2">
                  <FileText size={20} className="text-danger flex-shrink-0" />
                  <div className="min-w-0">
                    <div className="small fw-semibold text-ink text-truncate">
                      {profileMeta.resume}
                    </div>
                    <div className="text-muted-jc" style={{ fontSize: '0.75rem' }}>
                      PDF Document · Ready for applications
                    </div>
                  </div>
                </div>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-primary flex-grow-1 d-inline-flex align-items-center justify-content-center gap-1"
                    onClick={() => handleViewResume(false)}
                  >
                    <ExternalLink size={14} /> View
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-secondary d-inline-flex align-items-center justify-content-center gap-1"
                    onClick={() => handleViewResume(true)}
                    title="Download PDF"
                  >
                    <Download size={14} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline-danger d-inline-flex align-items-center justify-content-center"
                    onClick={() => setShowRemoveResume(true)}
                    title="Remove resume"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ) : (
              <div className="alert alert-warning small py-2 mb-3">
                No resume uploaded yet. Upload a PDF to apply faster.
              </div>
            )}

            <label className="jc-dropzone d-block cursor-pointer">
              <Upload size={24} className="text-primary mb-2" />
              <div className="fw-semibold small text-ink mb-1">
                {uploading
                  ? 'Uploading PDF...'
                  : profileMeta?.resume
                  ? 'Replace current PDF resume'
                  : 'Click to upload PDF resume'}
              </div>
              <div className="text-muted-jc" style={{ fontSize: '0.76rem' }}>
                PDF format only · Max 5 MB
              </div>
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="d-none"
                disabled={uploading}
                onChange={handleResumeUpload}
              />
            </label>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={showRemoveResume}
        title="Remove Resume?"
        message="This will remove the resume from your profile. Previously submitted applications will keep their attached copy."
        confirmText="Remove"
        onConfirm={handleDeleteResume}
        onCancel={() => setShowRemoveResume(false)}
      />
    </div>
  );
}
