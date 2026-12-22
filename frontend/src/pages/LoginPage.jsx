import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Briefcase, Lock, LogIn, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../api/axios';
import { getDashboardPath } from '../utils/format';

const DEMO_ACCOUNTS = [
  { label: 'Job Seeker', email: 'karan@example.com', pass: 'Seeker@123' },
  { label: 'Recruiter', email: 'priya@novatech.io', pass: 'Recruiter@123' },
  { label: 'Admin', email: 'admin@jobconnect.com', pass: 'Admin@123' },
];

export default function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter both your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const loggedInUser = await login(email.trim(), password);
      toast.success(`Welcome back, ${loggedInUser.name}!`);
      const redirectTo = location.state?.from?.pathname || getDashboardPath(loggedInUser.role);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (acc) => {
    setEmail(acc.email);
    setPassword(acc.pass);
    setError('');
  };

  return (
    <div className="container jc-auth-wrapper">
      <div className="row justify-content-center w-100 mx-0">
        <div className="col-md-7 col-lg-5 col-xl-4 px-0">
          <div className="jc-card p-4 p-md-5">
            <div className="text-center mb-4">
              <div className="jc-brand-mark mx-auto mb-3" style={{ width: 46, height: 46 }}>
                <Briefcase size={22} />
              </div>
              <h1 className="h4 fw-bold mb-1">Welcome back</h1>
              <p className="small text-muted-jc mb-0">Sign in to continue to JobConnect</p>
            </div>

            {error && <div className="alert alert-danger small py-2 mb-3">{error}</div>}

            <form onSubmit={handleSubmit} noValidate>
              <div className="mb-3">
                <label className="form-label" htmlFor="login-email">
                  Email address
                </label>
                <div className="input-group">
                  <span className="input-group-text bg-white border-end-0 text-muted-jc">
                    <Mail size={16} />
                  </span>
                  <input
                    id="login-email"
                    type="email"
                    className="form-control border-start-0 ps-0"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="mb-4">
                <label className="form-label" htmlFor="login-password">
                  Password
                </label>
                <div className="input-group">
                  <span className="input-group-text bg-white border-end-0 text-muted-jc">
                    <Lock size={16} />
                  </span>
                  <input
                    id="login-password"
                    type="password"
                    className="form-control border-start-0 ps-0"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn-jc-primary w-100 py-2" disabled={submitting}>
                <LogIn size={16} /> {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <div className="mt-4 pt-3 border-top border-jc">
              <div className="small text-muted-jc text-center fw-semibold mb-2">
                Quick Demo Accounts
              </div>
              <div className="d-flex gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.label}
                    type="button"
                    onClick={() => fillDemo(acc)}
                    className="btn btn-sm btn-light border border-jc flex-grow-1 fw-medium"
                    style={{ fontSize: '0.76rem' }}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-center small text-muted-jc mt-4 mb-0">
              Don't have an account?{' '}
              <Link to="/register" className="fw-semibold text-primary text-decoration-none">
                Create one
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
