import { Link } from 'react-router-dom';
import { Briefcase } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="jc-footer">
      <div className="container">
        <div className="row g-4 pb-4 border-bottom border-secondary border-opacity-25">
          <div className="col-lg-4">
            <div className="d-flex align-items-center gap-2 mb-3">
              <span className="jc-brand-mark" style={{ width: 32, height: 32 }}>
                <Briefcase size={16} />
              </span>
              <span className="fw-bold fs-5 text-white font-display">JobConnect</span>
            </div>
            <p className="small text-secondary mb-0" style={{ maxWidth: 320 }}>
              A modern online job portal connecting ambitious talent with forward-thinking
              companies through a streamlined recruitment workflow.
            </p>
          </div>
          <div className="col-6 col-lg-2 offset-lg-2">
            <h6 className="text-white fw-semibold small text-uppercase mb-3">For Candidates</h6>
            <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
              <li><Link to="/jobs">Browse Jobs</Link></li>
              <li><Link to="/register">Create Profile</Link></li>
              <li><Link to="/seeker/applications">Track Applications</Link></li>
            </ul>
          </div>
          <div className="col-6 col-lg-2">
            <h6 className="text-white fw-semibold small text-uppercase mb-3">For Recruiters</h6>
            <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
              <li><Link to="/recruiter/jobs/new">Post a Job</Link></li>
              <li><Link to="/recruiter/applicants">Review Applicants</Link></li>
              <li><Link to="/recruiter/profile">Company Profile</Link></li>
            </ul>
          </div>
          <div className="col-6 col-lg-2">
            <h6 className="text-white fw-semibold small text-uppercase mb-3">Platform</h6>
            <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
              <li><Link to="/login">Sign In</Link></li>
              <li><Link to="/register">Get Started</Link></li>
            </ul>
          </div>
        </div>
        <div className="d-flex flex-wrap justify-content-between align-items-center pt-3 gap-2 small text-secondary">
          <span>© {new Date().getFullYear()} JobConnect Portal. Built with React, Flask & MySQL.</span>
          <span>Capstone Edition</span>
        </div>
      </div>
    </footer>
  );
}
