# JobConnect — Online Job Portal

A full-stack recruitment platform built with **React.js**, **Bootstrap 5**, **Axios**, **Python Flask**, **SQLAlchemy**, **JWT Authentication**, and **MySQL**.

---

## Key Features

### 1. Authentication & Security
- Role-based registration (**Job Seeker** & **Recruiter**; Admin is seeded securely)
- Password hashing (`werkzeug.security`)
- JWT authentication (`Flask-JWT-Extended`) with server-side token revocation on logout
- Role-based access control (`@role_required`) and protected React routes
- Active-account enforcement so deactivated accounts are immediately blocked
- Secure PDF resume upload validation (extension + `%PDF-` magic header check + max size limit)
- Authenticated resume streaming — accessible only to the owning candidate, the recruiter receiving the application, or an Admin

### 2. Job Seeker Module
- Dashboard with KPIs, profile completeness meter, recent applications, and recommended jobs
- Profile management (contact details, location, skills tags, education, experience, bio)
- PDF resume upload, preview, download, and removal
- Job search & multi-filter discovery (keyword, location, category, job type, min salary, sort, pagination)
- One-click job application with duplicate application prevention (`409 Conflict` + DB unique constraint)
- Application history tracking with status filtering, withdrawal, and real-time in-dashboard notifications

### 3. Recruiter Module
- Hiring hub dashboard with active posts, total applicants, pending reviews, and shortlist metrics
- Company profile editor (description, industry, location, website)
- Full job vacancy CRUD (create, edit, close/reopen, delete with confirmation modal)
- Applicant review panel filterable by job and status, candidate profile modal, and secure PDF resume viewer
- Application status workflow (`Applied → Under Review → Shortlisted → Interview → Offered / Rejected`) with automatic candidate notifications

### 4. Admin Module
- Platform statistics overview with application status & job category breakdown charts
- User & recruiter directory with search, role filtering, account suspension/activation, and removal
- Job moderation panel to suspend or permanently remove inappropriate job posts
- Platform-wide application monitoring with search and status filters

---

## Database Schema (MySQL)

Core schema is provided in [`backend/schema.sql`](backend/schema.sql):
1. **`users`** — Accounts, hashed passwords, roles (`job_seeker`, `recruiter`, `admin`), active flag
2. **`seeker_profiles`** — Candidate contact details, skills, education, experience, bio, resume filename
3. **`recruiter_profiles`** — Company name, description, website, location, industry
4. **`jobs`** — Vacancies posted by recruiters with category, job type, salary, deadline, status
5. **`applications`** — Links jobs and seekers with unique `(job_id, seeker_id)` constraint and status enum
6. **`notifications`** — In-dashboard alerts for application submissions and status updates

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React.js 18, Vite, React Router 6, Bootstrap 5, Custom CSS3, Lucide Icons, Axios |
| Backend | Python 3.13, Flask 3.1, Flask-SQLAlchemy, Flask-JWT-Extended, Flask-CORS |
| Database | MySQL 8.0+ (`PyMySQL`) — with automatic local SQLite fallback if `DATABASE_URL` is unset |

---

## Quick Start

### 1. Backend Setup
```powershell
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
```

#### Configure Database
Copy `.env.example` to `.env` and configure MySQL:
```env
DATABASE_URL=mysql+pymysql://root:your_password@localhost:3306/jobconnect
```
Then load the MySQL schema:
```sql
SOURCE backend/schema.sql;
```
> **Note:** If `DATABASE_URL` is commented out in `.env`, the backend automatically runs against a local SQLite database (`backend/jobconnect.db`) so you can test immediately without installing MySQL.

#### Seed Sample Data & Start API
```powershell
python seed.py
python run.py
```
Backend runs at `http://127.0.0.1:5000` (health check: `GET /api/health`).

### 2. Frontend Setup
In a new terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api` requests straight to the Flask server.

---

## Demo Accounts (Seeded)

| Role | Email | Password |
|---|---|---|
| **Admin** | `admin@jobconnect.com` | `Admin@123` |
| **Recruiter** | `priya@novatech.io` | `Recruiter@123` |
| **Job Seeker** | `karan@example.com` | `Seeker@123` |

*(Quick-fill buttons for all three accounts are also available on the Login page.)*

---

## API Overview

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- **Public Jobs:** `GET /api/jobs`, `GET /api/jobs/meta`, `GET /api/jobs/:id`
- **Seeker:** `GET /api/seeker/dashboard`, `GET/PUT /api/seeker/profile`, `POST/DELETE /api/seeker/resume`, `GET/POST /api/seeker/applications`, `DELETE /api/seeker/applications/:id`
- **Recruiter:** `GET /api/recruiter/dashboard`, `GET/PUT /api/recruiter/profile`, `GET/POST /api/recruiter/jobs`, `PUT/DELETE /api/recruiter/jobs/:id`, `GET /api/recruiter/applicants`, `GET /api/recruiter/jobs/:id/applicants`, `PUT /api/recruiter/applications/:id/status`
- **Admin:** `GET /api/admin/stats`, `GET /api/admin/users`, `PUT /api/admin/users/:id/toggle`, `DELETE /api/admin/users/:id`, `GET /api/admin/jobs`, `PUT /api/admin/jobs/:id/toggle`, `DELETE /api/admin/jobs/:id`, `GET /api/admin/applications`
- **Notifications:** `GET /api/notifications`, `PUT /api/notifications/:id/read`, `PUT /api/notifications/read-all`
- **Uploads (Protected):** `GET /api/uploads/resumes/:filename`
