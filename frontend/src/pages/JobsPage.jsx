import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Briefcase, Filter, MapPin, RotateCcw, Search } from 'lucide-react';
import api from '../api/axios';
import JobCard from '../components/JobCard';
import Pagination from '../components/Pagination';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import { JOB_CATEGORIES, JOB_TYPES } from '../utils/format';

export default function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState({
    q: searchParams.get('q') || '',
    location: searchParams.get('location') || '',
    category: searchParams.get('category') || 'All',
    job_type: searchParams.get('job_type') || 'All',
    min_salary: searchParams.get('min_salary') || '',
    sort: searchParams.get('sort') || 'newest',
  });
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);
  const [jobs, setJobs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchJobs = useCallback(async (activeFilters, activePage) => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page: activePage,
        per_page: 9,
        sort: activeFilters.sort,
      };
      if (activeFilters.q.trim()) params.q = activeFilters.q.trim();
      if (activeFilters.location.trim()) params.location = activeFilters.location.trim();
      if (activeFilters.category !== 'All') params.category = activeFilters.category;
      if (activeFilters.job_type !== 'All') params.job_type = activeFilters.job_type;
      if (activeFilters.min_salary) params.min_salary = activeFilters.min_salary;

      const { data } = await api.get('/jobs', { params });
      setJobs(data.jobs || []);
      setPagination(data.pagination || null);
    } catch {
      setError('Unable to load job listings right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs(filters, page);
  }, [fetchJobs, page]); // eslint-disable-line react-hooks/exhaustive-deps

  const syncUrl = (nextFilters, nextPage) => {
    const params = new URLSearchParams();
    if (nextFilters.q.trim()) params.set('q', nextFilters.q.trim());
    if (nextFilters.location.trim()) params.set('location', nextFilters.location.trim());
    if (nextFilters.category !== 'All') params.set('category', nextFilters.category);
    if (nextFilters.job_type !== 'All') params.set('job_type', nextFilters.job_type);
    if (nextFilters.min_salary) params.set('min_salary', nextFilters.min_salary);
    if (nextFilters.sort !== 'newest') params.set('sort', nextFilters.sort);
    if (nextPage > 1) params.set('page', String(nextPage));
    setSearchParams(params);
  };

  const applyFilters = (e) => {
    e?.preventDefault();
    setPage(1);
    syncUrl(filters, 1);
    fetchJobs(filters, 1);
  };

  const handleQuickFilter = (key, value) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    setPage(1);
    syncUrl(next, 1);
    fetchJobs(next, 1);
  };

  const resetFilters = () => {
    const cleared = {
      q: '',
      location: '',
      category: 'All',
      job_type: 'All',
      min_salary: '',
      sort: 'newest',
    };
    setFilters(cleared);
    setPage(1);
    setSearchParams({});
    fetchJobs(cleared, 1);
  };

  const handlePageChange = (newPage) => {
    setPage(newPage);
    syncUrl(filters, newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="container py-4 py-md-5">
      <div className="mb-4">
        <h1 className="h2 fw-bold mb-1">Find Your Next Opportunity</h1>
        <p className="text-muted-jc mb-0">
          Filter by keyword, location, category, employment type, or salary range.
        </p>
      </div>

      {/* Filter Bar */}
      <form onSubmit={applyFilters} className="jc-card p-3 p-md-4 mb-4">
        <div className="row g-3">
          <div className="col-md-5 col-lg-4">
            <label className="form-label small">Keyword</label>
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0 text-muted-jc">
                <Search size={16} />
              </span>
              <input
                type="text"
                className="form-control border-start-0 ps-0"
                placeholder="Title, skill, or company..."
                value={filters.q}
                onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              />
            </div>
          </div>
          <div className="col-md-4 col-lg-3">
            <label className="form-label small">Location</label>
            <div className="input-group">
              <span className="input-group-text bg-white border-end-0 text-muted-jc">
                <MapPin size={16} />
              </span>
              <input
                type="text"
                className="form-control border-start-0 ps-0"
                placeholder="City or Remote"
                value={filters.location}
                onChange={(e) => setFilters({ ...filters, location: e.target.value })}
              />
            </div>
          </div>
          <div className="col-md-3 col-lg-2">
            <label className="form-label small">Min Salary ($/yr)</label>
            <input
              type="number"
              min="0"
              step="5000"
              className="form-control"
              placeholder="e.g. 80000"
              value={filters.min_salary}
              onChange={(e) => setFilters({ ...filters, min_salary: e.target.value })}
            />
          </div>
          <div className="col-lg-3 d-flex align-items-end gap-2">
            <button type="submit" className="btn-jc-primary flex-grow-1">
              <Filter size={16} /> Apply Filters
            </button>
            <button
              type="button"
              className="btn-jc-outline px-3"
              onClick={resetFilters}
              title="Reset filters"
              aria-label="Reset filters"
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </div>

        <div className="row g-3 mt-1 pt-3 border-top border-jc">
          <div className="col-md-4">
            <label className="form-label small">Category</label>
            <select
              className="form-select"
              value={filters.category}
              onChange={(e) => handleQuickFilter('category', e.target.value)}
            >
              <option value="All">All Categories</option>
              {JOB_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small">Job Type</label>
            <select
              className="form-select"
              value={filters.job_type}
              onChange={(e) => handleQuickFilter('job_type', e.target.value)}
            >
              <option value="All">All Types</option>
              {JOB_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>
          <div className="col-md-4">
            <label className="form-label small">Sort By</label>
            <select
              className="form-select"
              value={filters.sort}
              onChange={(e) => handleQuickFilter('sort', e.target.value)}
            >
              <option value="newest">Newest First</option>
              <option value="salary_high">Highest Salary</option>
              <option value="salary_low">Lowest Salary</option>
              <option value="deadline">Closing Soonest</option>
            </select>
          </div>
        </div>
      </form>

      {/* Results Header */}
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <div className="small text-muted-jc">
          {!loading && pagination ? (
            <>
              Showing <strong className="text-ink">{jobs.length}</strong> of{' '}
              <strong className="text-ink">{pagination.total}</strong> open{' '}
              {pagination.total === 1 ? 'position' : 'positions'}
            </>
          ) : (
            'Searching open positions...'
          )}
        </div>
      </div>

      {error && <div className="alert alert-danger">{error}</div>}

      {loading ? (
        <LoadingSpinner text="Fetching matching jobs..." />
      ) : jobs.length === 0 ? (
        <div className="jc-card">
          <EmptyState
            icon={Briefcase}
            title="No matching jobs found"
            description="Try adjusting your keyword, location, category, or salary filters to discover more openings."
            action={
              <button type="button" className="btn-jc-outline" onClick={resetFilters}>
                Clear All Filters
              </button>
            }
          />
        </div>
      ) : (
        <>
          <div className="row g-3 g-md-4">
            {jobs.map((job) => (
              <div key={job.id} className="col-md-6 col-lg-4">
                <JobCard job={job} />
              </div>
            ))}
          </div>
          <Pagination pagination={pagination} onPageChange={handlePageChange} />
        </>
      )}
    </div>
  );
}
