import { useEffect, useState } from 'react';
import { Building2, Save } from 'lucide-react';
import api, { getErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import LoadingSpinner from '../../components/LoadingSpinner';

export default function CompanyProfile() {
  const { updateUserState } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    company_name: '',
    industry: '',
    location: '',
    website: '',
    company_description: '',
  });

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/recruiter/profile');
        setForm({
          name: data.user?.name || '',
          email: data.user?.email || '',
          company_name: data.profile?.company_name || '',
          industry: data.profile?.industry || '',
          location: data.profile?.location || '',
          website: data.profile?.website || '',
          company_description: data.profile?.company_description || '',
        });
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (form.company_name.trim().length < 2) {
      setError('Company name is required.');
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put('/recruiter/profile', {
        name: form.name.trim(),
        company_name: form.company_name.trim(),
        industry: form.industry.trim(),
        location: form.location.trim(),
        website: form.website.trim(),
        company_description: form.company_description.trim(),
      });
      updateUserState({ ...data.user, profile: data.profile });
      toast.success('Company profile updated!');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading company profile..." fullPage />;

  return (
    <div className="container py-4 py-md-5">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <div className="mb-4">
            <h1 className="h3 fw-bold mb-1">Company Profile</h1>
            <p className="text-muted-jc small mb-0">
              This profile appears alongside all your published job vacancies.
            </p>
          </div>

          <div className="jc-card p-4 p-md-5">
            <h2 className="h5 fw-bold mb-3 d-flex align-items-center gap-2">
              <Building2 size={18} className="text-primary" /> Organization Details
            </h2>
            {error && <div className="alert alert-danger small py-2 mb-3">{error}</div>}

            <form onSubmit={handleSubmit}>
              <div className="row g-3 mb-4">
                <div className="col-md-6">
                  <label className="form-label">Recruiter Name</label>
                  <input
                    type="text"
                    className="form-control"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Work Email</label>
                  <input type="email" className="form-control bg-light" value={form.email} disabled />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Company Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. NovaTech Solutions"
                    value={form.company_name}
                    onChange={(e) => setForm({ ...form, company_name: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Industry</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Enterprise Software"
                    value={form.industry}
                    onChange={(e) => setForm({ ...form, industry: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Headquarters / Location</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Bengaluru, India"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Company Website</label>
                  <input
                    type="url"
                    className="form-control"
                    placeholder="https://company.com"
                    value={form.website}
                    onChange={(e) => setForm({ ...form, website: e.target.value })}
                  />
                </div>
                <div className="col-12">
                  <label className="form-label">About the Company</label>
                  <textarea
                    className="form-control"
                    rows={5}
                    maxLength={3000}
                    placeholder="Share your mission, culture, products, and why great candidates love working here..."
                    value={form.company_description}
                    onChange={(e) => setForm({ ...form, company_description: e.target.value })}
                  />
                </div>
              </div>

              <button type="submit" className="btn-jc-primary px-4" disabled={saving}>
                <Save size={16} /> {saving ? 'Saving...' : 'Save Company Profile'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
