import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  Building2,
  Code2,
  DollarSign,
  HeartPulse,
  MapPin,
  Megaphone,
  Palette,
  Search,
  Settings,
  Shield,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import api from '../api/axios';
import JobCard from '../components/JobCard';
import LoadingSpinner from '../components/LoadingSpinner';

const CATEGORY_ICONS = {
  'Software Engineering': Code2,
  'Data & AI': BarChart3,
  'Product & Design': Palette,
  Marketing: Megaphone,
  Finance: DollarSign,
  Operations: Settings,
  Sales: TrendingUp,
  Cybersecurity: Shield,
  Healthcare: HeartPulse,
};

export default function HomePage() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [meta, setMeta] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadHome = async () => {
      try {
        const [metaRes, jobsRes] = await Promise.all([
          api.get('/jobs/meta'),
          api.get('/jobs', { params: { per_page: 6, sort: 'newest' } }),
        ]);
        setMeta(metaRes.data);
        setJobs(jobsRes.data.jobs || []);
      } catch {
        // leave graceful empty state
      } finally {
        setLoading(false);
      }
    };
    loadHome();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('q', keyword.trim());
    if (location.trim()) params.set('location', location.trim());
    navigate(`/jobs${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const featuredCategories = (meta?.categories || []).slice(0, 8);

  return (
    <div>
      {/* Hero */}
      <section className="jc-hero">
        <div className="container">
          <div className="row justify-content-center text-center">
            <div className="col-xl-9 col-lg-10">
              <div className="jc-hero-badge mb-3">
                <Sparkles size={14} /> Connecting top talent with great teams
              </div>
              <h1 className="display-4 fw-bold mb-3" style={{ lineHeight: 1.12 }}>
                Find a career you're proud of on{' '}
                <span style={{ color: '#2563eb' }}>JobConnect</span>
              </h1>
              <p className="lead text-muted-jc mx-auto mb-4" style={{ maxWidth: 640, fontSize: '1.08rem' }}>
                Discover verified opportunities from fast-growing companies. Build your profile,
                upload your resume once, and track every application in real time.
              </p>

              <form onSubmit={handleSearch} className="jc-hero-search mx-auto" style={{ maxWidth: 780 }}>
                <div className="row g-2 align-items-center">
                  <div className="col-md-5">
                    <div className="input-group">
                      <span className="input-group-text bg-transparent border-0 text-muted-jc ps-3">
                        <Search size={18} />
                      </span>
                      <input
                        type="text"
                        className="form-control border-0 shadow-none"
                        placeholder="Job title, skill, or company..."
                        value={keyword}
                        onChange={(e) => setKeyword(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="col-md-4 border-start border-jc">
                    <div className="input-group">
                      <span className="input-group-text bg-transparent border-0 text-muted-jc ps-3">
                        <MapPin size={18} />
                      </span>
                      <input
                        type="text"
                        className="form-control border-0 shadow-none"
                        placeholder="City or Remote"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="col-md-3">
                    <button type="submit" className="btn-jc-primary w-100 py-2">
                      Search Jobs
                    </button>
                  </div>
                </div>
              </form>

              {/* Quick stats */}
              <div className="d-flex flex-wrap justify-content-center gap-4 gap-md-5 mt-4 pt-2">
                <div className="d-flex align-items-center gap-2 small">
                  <span className="jc-stat-icon" style={{ width: 34, height: 34, background: '#eff6ff', color: '#2563eb' }}>
                    <Briefcase size={16} />
                  </span>
                  <div className="text-start lh-sm">
                    <div className="fw-bold text-ink">{meta?.stats?.active_jobs ?? '—'}</div>
                    <div className="text-muted-jc" style={{ fontSize: '0.78rem' }}>Active Jobs</div>
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2 small">
                  <span className="jc-stat-icon" style={{ width: 34, height: 34, background: '#ecfdf5', color: '#059669' }}>
                    <Building2 size={16} />
                  </span>
                  <div className="text-start lh-sm">
                    <div className="fw-bold text-ink">{meta?.stats?.companies ?? '—'}</div>
                    <div className="text-muted-jc" style={{ fontSize: '0.78rem' }}>Hiring Companies</div>
                  </div>
                </div>
                <div className="d-flex align-items-center gap-2 small">
                  <span className="jc-stat-icon" style={{ width: 34, height: 34, background: '#f5f3ff', color: '#7c3aed' }}>
                    <Users size={16} />
                  </span>
                  <div className="text-start lh-sm">
                    <div className="fw-bold text-ink">{meta?.stats?.job_seekers ?? '—'}</div>
                    <div className="text-muted-jc" style={{ fontSize: '0.78rem' }}>Active Candidates</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      {featuredCategories.length > 0 && (
        <section className="py-5">
          <div className="container">
            <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-4">
              <div>
                <h2 className="h4 fw-bold mb-1">Explore by Category</h2>
                <p className="text-muted-jc small mb-0">Browse open roles tailored to your expertise</p>
              </div>
              <Link to="/jobs" className="small fw-semibold text-primary text-decoration-none d-inline-flex align-items-center gap-1">
                View all roles <ArrowRight size={15} />
              </Link>
            </div>
            <div className="row g-3">
              {featuredCategories.map((cat) => {
                const Icon = CATEGORY_ICONS[cat] || Briefcase;
                const count = meta?.category_counts?.[cat] || 0;
                return (
                  <div key={cat} className="col-6 col-md-4 col-lg-3">
                    <Link
                      to={`/jobs?category=${encodeURIComponent(cat)}`}
                      className="jc-category-card h-100"
                    >
                      <span
                        className="jc-stat-icon"
                        style={{ background: '#eff6ff', color: '#2563eb' }}
                      >
                        <Icon size={20} />
                      </span>
                      <div className="min-w-0">
                        <div className="fw-semibold text-ink small text-truncate">{cat}</div>
                        <div className="text-muted-jc" style={{ fontSize: '0.78rem' }}>
                          {count} open {count === 1 ? 'role' : 'roles'}
                        </div>
                      </div>
                    </Link>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Latest Jobs */}
      <section className="py-4">
        <div className="container">
          <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-4">
            <div>
              <h2 className="h4 fw-bold mb-1">Latest Job Openings</h2>
              <p className="text-muted-jc small mb-0">Fresh opportunities posted by verified recruiters</p>
            </div>
            <Link to="/jobs" className="btn-jc-outline py-2 px-3 small">
              Browse All Jobs <ArrowRight size={15} />
            </Link>
          </div>

          {loading ? (
            <LoadingSpinner text="Loading featured roles..." />
          ) : jobs.length === 0 ? (
            <div className="jc-card p-5 text-center text-muted-jc">
              No active job listings right now. Check back soon!
            </div>
          ) : (
            <div className="row g-3 g-md-4">
              {jobs.map((job) => (
                <div key={job.id} className="col-md-6 col-lg-4">
                  <JobCard job={job} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Dual CTA */}
      <section className="py-5">
        <div className="container">
          <div className="row g-4">
            <div className="col-md-6">
              <div
                className="p-4 p-md-5 rounded-4 h-100 text-white"
                style={{ background: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)' }}
              >
                <span className="badge bg-white bg-opacity-25 text-white mb-3 px-3 py-2 rounded-pill">
                  For Job Seekers
                </span>
                <h3 className="fw-bold text-white mb-2">Stand out and land your next role</h3>
                <p className="text-white text-opacity-75 mb-4 small" style={{ fontSize: '0.95rem' }}>
                  Create your career profile, upload your PDF resume, apply in one click, and get
                  instant status notifications in your dashboard.
                </p>
                <Link to="/register?role=job_seeker" className="btn btn-light fw-semibold text-primary px-4">
                  Create Seeker Account
                </Link>
              </div>
            </div>
            <div className="col-md-6">
              <div className="p-4 p-md-5 rounded-4 h-100 text-white" style={{ background: '#0f172a' }}>
                <span className="badge bg-white bg-opacity-10 text-white mb-3 px-3 py-2 rounded-pill">
                  For Recruiters
                </span>
                <h3 className="fw-bold text-white mb-2">Hire qualified talent faster</h3>
                <p className="text-white text-opacity-75 mb-4 small" style={{ fontSize: '0.95rem' }}>
                  Publish job vacancies, showcase your company profile, review candidate PDF resumes,
                  and manage hiring stages seamlessly.
                </p>
                <Link to="/register?role=recruiter" className="btn-jc-primary px-4">
                  Start Hiring Today
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
