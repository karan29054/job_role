import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Briefcase, Building2, Lock, Mail, User, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../api/axios';
import { getDashboardPath } from '../utils/format';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'recruiter' ? 'recruiter' : 'job_seeker';

  const { register } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    role: initialRole,
    name: '',
    email: '',
    company_name: '',
    password: '',
    confirmPassword: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/\S+@\S+\.\S+/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.role === 'recruiter' && form.company_name.trim().length < 2) {
      setError('Please enter your company name.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        role: form.role,
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      };
      if (form.role === 'recruiter') {
        payload.company_name = form.company_name.trim();
      }
      const user = await register(payload);
      toast.success('Account created! Welcome to JobConnect.');
      navigate(getDashboardPath(user.role), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container jc-auth-wrapper">
      <div className="row justify-content-center w-100 mx-0">
        <div className="col-md-8 col-lg-6 col-xl-5 px-0">
          <div className="jc-card p-4 p-md-5">
            <div className="text-center mb-4">
              <div className="jc-brand-mark mx-auto mb-3" style={{ width: 46, height: 46 }}>
                <Briefcase size={22} />
              </div>
              <h1 className="h4 fw-bold mb-1">Create your account</h1>
              <p className="small text-muted-jc mb-0">
                Join JobConnect as a candidate or hiring recruiter
              </p>
            </div>

            {error && <div className="alert alert-danger small py-2 mb-3">{error}</div>}

            <form onSubmit={handleSubmit} noValidate>
              {/* Role selector */}
              <div className="mb-3">
                <label className="form-label">I am joining as</label>
                <div className="row g-2">
                  <div className="col-6">
                    <button
                      type="button"
                      className={`jc-role-card ${form.role === 'job_seeker' ? 'active' : ''}`}
                      onClick={() => handleChange('role', 'job_seeker')}
                    >
                      <User
                        size={18}
                        className={form.role === 'job_seeker' ? 'text-primary' : 'text-muted-jc'}
                      />
                      <div className="fw-bold small text-ink mt-1">Job Seeker</div>
                      <div className="text-muted-jc" style={{ fontSize: '0.74rem' }}>
                        Find & apply for jobs
                      </div>
                    </button>
                  </div>
                  <div className="col-6">
                    <button
                      type="button"
                      className={`jc-role-card ${form.role === 'recruiter' ? 'active' : ''}`}
                      onClick={() => handleChange('role', 'recruiter')}
                    >
                      <Building2
                        size={18}
                        className={form.role === 'recruiter' ? 'text-primary' : 'text-muted-jc'}
                      />
                      <div className="fw-bold small text-ink mt-1">Recruiter</div>
                      <div className="text-muted-jc" style={{ fontSize: '0.74rem' }}>
                        Post jobs & hire talent
                      </div>
                    </button>
                  </div>
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label">Full Name</label>
                <div className="input-group">
                  <span className="input-group-text bg-white border-end-0 text-muted-jc">
                    <User size={16} />
                  </span>
                  <input
                    type="text"
                    className="form-control border-start-0 ps-0"
                    placeholder="Enter your full name"
                    value={form.name}
                    onChange={(e) => handleChange('name', e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="mb-3">
                <label className="form-label">Email address</label>
                <div className="input-group">
                  <span className="input-group-text bg-white border-end-0 text-muted-jc">
                    <Mail size={16} />
                  </span>
                  <input
                    type="email"
                    className="form-control border-start-0 ps-0"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) => handleChange('email', e.target.value)}
                    required
                  />
                </div>
              </div>

              {form.role === 'recruiter' && (
                <div className="mb-3">
                  <label className="form-label">Company Name</label>
                  <div className="input-group">
                    <span className="input-group-text bg-white border-end-0 text-muted-jc">
                      <Building2 size={16} />
                    </span>
                    <input
                      type="text"
                      className="form-control border-start-0 ps-0"
                      placeholder="e.g. NovaTech Solutions"
                      value={form.company_name}
                      onChange={(e) => handleChange('company_name', e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              <div className="row g-2 mb-4">
                <div className="col-sm-6">
                  <label className="form-label">Password</label>
                  <div className="input-group">
                    <span className="input-group-text bg-white border-end-0 text-muted-jc">
                      <Lock size={16} />
                    </span>
                    <input
                      type="password"
                      className="form-control border-start-0 ps-0"
                      placeholder="Min 6 chars"
                      value={form.password}
                      onChange={(e) => handleChange('password', e.target.value)}
                      required
                    />
                  </div>
                </div>
                <div className="col-sm-6">
                  <label className="form-label">Confirm Password</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Re-enter password"
                    value={form.confirmPassword}
                    onChange={(e) => handleChange('confirmPassword', e.target.value)}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn-jc-primary w-100 py-2" disabled={submitting}>
                <UserPlus size={16} /> {submitting ? 'Creating account...' : 'Create Account'}
              </button>
            </form>

            <p className="text-center small text-muted-jc mt-4 mb-0">
              Already have an account?{' '}
              <Link to="/login" className="fw-semibold text-primary text-decoration-none">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
