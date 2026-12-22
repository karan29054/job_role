import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  ShieldCheck,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getDashboardPath } from '../utils/format';
import NotificationBell from './NotificationBell';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const closeMobile = () => setMobileOpen(false);

  const handleLogout = async () => {
    await logout();
    closeMobile();
    toast.info('You have been logged out.');
    navigate('/');
  };

  const renderRoleLinks = () => {
    if (!isAuthenticated) return null;
    if (user.role === 'job_seeker') {
      return (
        <>
          <NavLink to="/seeker/dashboard" className="jc-nav-link" onClick={closeMobile}>
            <LayoutDashboard size={16} /> Dashboard
          </NavLink>
          <NavLink to="/seeker/applications" className="jc-nav-link" onClick={closeMobile}>
            <FileText size={16} /> Applications
          </NavLink>
          <NavLink to="/seeker/profile" className="jc-nav-link" onClick={closeMobile}>
            <User size={16} /> Profile
          </NavLink>
        </>
      );
    }
    if (user.role === 'recruiter') {
      return (
        <>
          <NavLink to="/recruiter/dashboard" className="jc-nav-link" onClick={closeMobile}>
            <LayoutDashboard size={16} /> Dashboard
          </NavLink>
          <NavLink to="/recruiter/jobs" className="jc-nav-link" onClick={closeMobile}>
            <Briefcase size={16} /> My Jobs
          </NavLink>
          <NavLink to="/recruiter/applicants" className="jc-nav-link" onClick={closeMobile}>
            <Users size={16} /> Applicants
          </NavLink>
          <NavLink to="/recruiter/profile" className="jc-nav-link" onClick={closeMobile}>
            <Building2 size={16} /> Company
          </NavLink>
        </>
      );
    }
    if (user.role === 'admin') {
      return (
        <NavLink to="/admin/dashboard" className="jc-nav-link" onClick={closeMobile}>
          <ShieldCheck size={16} /> Admin Console
        </NavLink>
      );
    }
    return null;
  };

  return (
    <header className="jc-navbar">
      <div className="container py-2">
        <div className="d-flex align-items-center justify-content-between gap-3">
          <Link to="/" className="jc-brand" onClick={closeMobile}>
            <span className="jc-brand-mark">
              <Briefcase size={19} strokeWidth={2.4} />
            </span>
            <span>
              Job<span style={{ color: '#2563eb' }}>Connect</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="d-none d-lg-flex align-items-center gap-1">
            <NavLink to="/jobs" className="jc-nav-link">
              Find Jobs
            </NavLink>
            {renderRoleLinks()}
          </nav>

          {/* Desktop actions */}
          <div className="d-none d-lg-flex align-items-center gap-2">
            {isAuthenticated ? (
              <>
                {user.role === 'recruiter' && (
                  <Link to="/recruiter/jobs/new" className="btn-jc-primary py-2 px-3 small">
                    <PlusCircle size={16} /> Post Job
                  </Link>
                )}
                <NotificationBell />
                <Link
                  to={getDashboardPath(user.role)}
                  className="d-inline-flex align-items-center gap-2 text-decoration-none px-2 py-1 rounded-3 border border-jc bg-light"
                >
                  <div
                    className="rounded-circle d-inline-flex align-items-center justify-content-center fw-bold text-white"
                    style={{
                      width: 30,
                      height: 30,
                      fontSize: '0.78rem',
                      background: 'linear-gradient(135deg, #2563eb, #4f46e5)',
                    }}
                  >
                    {(user.name || 'U').charAt(0).toUpperCase()}
                  </div>
                  <div className="lh-1 pe-1">
                    <div className="small fw-semibold text-ink">{user.name?.split(' ')[0]}</div>
                    <div className="text-muted-jc" style={{ fontSize: '0.68rem', textTransform: 'capitalize' }}>
                      {user.role.replace('_', ' ')}
                    </div>
                  </div>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="btn btn-light border-jc d-inline-flex align-items-center justify-content-center"
                  style={{ width: 38, height: 38, borderRadius: 10 }}
                  title="Log out"
                  aria-label="Log out"
                >
                  <LogOut size={17} className="text-muted-jc" />
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-jc-outline py-2 px-3">
                  Log in
                </Link>
                <Link to="/register" className="btn-jc-primary py-2 px-3">
                  Get Started
                </Link>
              </>
            )}
          </div>

          {/* Mobile controls */}
          <div className="d-flex d-lg-none align-items-center gap-2">
            {isAuthenticated && <NotificationBell />}
            <button
              type="button"
              className="btn btn-light border-jc d-inline-flex align-items-center justify-content-center"
              style={{ width: 38, height: 38, borderRadius: 10 }}
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle navigation"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="d-lg-none pt-3 pb-2 border-top border-jc mt-2 d-flex flex-column gap-1">
            <NavLink to="/jobs" className="jc-nav-link" onClick={closeMobile}>
              Find Jobs
            </NavLink>
            {renderRoleLinks()}
            <hr className="my-2 border-jc" />
            {isAuthenticated ? (
              <>
                {user.role === 'recruiter' && (
                  <Link
                    to="/recruiter/jobs/new"
                    className="btn-jc-primary mb-2"
                    onClick={closeMobile}
                  >
                    <PlusCircle size={16} /> Post a Job
                  </Link>
                )}
                <button type="button" onClick={handleLogout} className="btn-jc-outline">
                  <LogOut size={16} /> Log out ({user.name})
                </button>
              </>
            ) : (
              <div className="d-flex gap-2">
                <Link to="/login" className="btn-jc-outline flex-grow-1" onClick={closeMobile}>
                  Log in
                </Link>
                <Link to="/register" className="btn-jc-primary flex-grow-1" onClick={closeMobile}>
                  Get Started
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
