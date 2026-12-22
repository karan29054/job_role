"""Seed script for JobConnect – Online Job Portal.

Creates realistic demo users (1 Admin, 3 Recruiters, 3 Job Seekers),
12 diverse active jobs, sample applications across statuses, notifications,
and valid sample PDF resumes so every workflow can be tested immediately.
"""
import os
from datetime import date, timedelta
from app import create_app
from app.extensions import db
from app.models import (
    Application,
    Job,
    Notification,
    RecruiterProfile,
    SeekerProfile,
    User,
)


def _write_sample_pdf(upload_dir: str, filename: str, name: str, role_line: str) -> None:
    os.makedirs(upload_dir, exist_ok=True)
    path = os.path.join(upload_dir, filename)
    if os.path.exists(path):
        return
    # Minimal valid PDF document
    safe_name = name.replace("(", "").replace(")", "")
    safe_role = role_line.replace("(", "").replace(")", "")
    content_stream = (
        f"BT /F1 18 Tf 50 740 Td ({safe_name} - Resume) Tj "
        f"0 -28 Td /F1 12 Tf ({safe_role}) Tj "
        f"0 -24 Td (Generated sample PDF for JobConnect capstone demo.) Tj ET"
    ).encode("latin-1", errors="ignore")
    objects = [
        b"1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj\n",
        b"2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj\n",
        b"3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj\n",
        f"4 0 obj << /Length {len(content_stream)} >> stream\n".encode("ascii")
        + content_stream
        + b"\nendstream endobj\n",
        b"5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj\n",
    ]
    pdf = bytearray(b"%PDF-1.4\n")
    offsets = [0]
    for obj in objects:
        offsets.append(len(pdf))
        pdf.extend(obj)
    xref_start = len(pdf)
    pdf.extend(f"xref\n0 {len(offsets)}\n".encode("ascii"))
    pdf.extend(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        pdf.extend(f"{off:010d} 00000 n \n".encode("ascii"))
    pdf.extend(
        f"trailer << /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{xref_start}\n%%EOF\n".encode(
            "ascii"
        )
    )
    with open(path, "wb") as f:
        f.write(pdf)


def seed():
    app = create_app()
    with app.app_context():
        if User.query.first():
            print("Database already contains data. Skipping seed.")
            return

        upload_dir = app.config["UPLOAD_FOLDER"]

        # Admin
        admin = User(name="Alex Morgan", email="admin@jobconnect.com", role="admin")
        admin.set_password("Admin@123")
        db.session.add(admin)

        # Recruiters
        r1 = User(name="Priya Sharma", email="priya@novatech.io", role="recruiter")
        r1.set_password("Recruiter@123")
        r2 = User(name="David Chen", email="david@cloudscale.ai", role="recruiter")
        r2.set_password("Recruiter@123")
        r3 = User(name="Sophia Alvarez", email="sophia@finbridge.com", role="recruiter")
        r3.set_password("Recruiter@123")
        db.session.add_all([r1, r2, r3])
        db.session.flush()

        db.session.add_all(
            [
                RecruiterProfile(
                    user_id=r1.id,
                    company_name="NovaTech Solutions",
                    company_description=(
                        "NovaTech builds modern cloud-native SaaS tools for engineering teams "
                        "across 30+ countries. We value craftsmanship, autonomy, and growth."
                    ),
                    website="https://novatech.example.com",
                    location="Bengaluru, India",
                    industry="Enterprise Software",
                ),
                RecruiterProfile(
                    user_id=r2.id,
                    company_name="CloudScale AI",
                    company_description=(
                        "Applied AI infrastructure company helping startups and enterprises "
                        "deploy reliable ML pipelines with minimal latency."
                    ),
                    website="https://cloudscale.example.com",
                    location="San Francisco, CA",
                    industry="Artificial Intelligence",
                ),
                RecruiterProfile(
                    user_id=r3.id,
                    company_name="FinBridge Labs",
                    company_description=(
                        "Fast-growing fintech simplifying cross-border payments, treasury "
                        "workflows, and automated compliance for modern businesses."
                    ),
                    website="https://finbridge.example.com",
                    location="London, UK",
                    industry="Financial Technology",
                ),
            ]
        )

        # Job Seekers
        s1 = User(name="Karan Mehta", email="karan@example.com", role="job_seeker")
        s1.set_password("Seeker@123")
        s2 = User(name="Maya Lin", email="maya@example.com", role="job_seeker")
        s2.set_password("Seeker@123")
        s3 = User(name="Rohan Verma", email="rohan@example.com", role="job_seeker")
        s3.set_password("Seeker@123")
        db.session.add_all([s1, s2, s3])
        db.session.flush()

        resumes = [
            ("karan_mehta_resume.pdf", "Karan Mehta", "Full-Stack Developer | React, Python, MySQL"),
            ("maya_lin_resume.pdf", "Maya Lin", "Product Designer & Frontend Engineer"),
            ("rohan_verma_resume.pdf", "Rohan Verma", "Data Scientist | ML, Python, SQL"),
        ]
        for fname, name, role_line in resumes:
            _write_sample_pdf(upload_dir, fname, name, role_line)

        db.session.add_all(
            [
                SeekerProfile(
                    user_id=s1.id,
                    phone="+91 98765 43210",
                    location="Bengaluru, India",
                    skills="React, JavaScript, Python, Flask, MySQL, REST APIs, Bootstrap, Git",
                    education="B.Tech in Computer Science, NIT Surathkal (2025)",
                    experience="1 Year (Full-Stack Intern)",
                    bio="Passionate full-stack engineer focused on building clean, scalable web products.",
                    resume="karan_mehta_resume.pdf",
                ),
                SeekerProfile(
                    user_id=s2.id,
                    phone="+1 415 555 0198",
                    location="Remote",
                    skills="Figma, UI/UX Design, React, CSS3, Design Systems, Prototyping",
                    education="B.Des in Interaction Design, RISD (2023)",
                    experience="3 Years",
                    bio="Product designer with a strong frontend background crafting intuitive B2B interfaces.",
                    resume="maya_lin_resume.pdf",
                ),
                SeekerProfile(
                    user_id=s3.id,
                    phone="+91 91234 56789",
                    location="Hyderabad, India",
                    skills="Python, SQL, Pandas, Scikit-learn, PyTorch, Tableau, Docker",
                    education="M.Sc. in Data Science, IIIT Hyderabad (2024)",
                    experience="2 Years",
                    bio="Data scientist experienced in predictive modeling, experimentation, and analytics pipelines.",
                    resume="rohan_verma_resume.pdf",
                ),
            ]
        )

        today = date.today()
        jobs_data = [
            (
                r1.id,
                "Senior Full-Stack Engineer",
                "NovaTech Solutions",
                "Software Engineering",
                "Bengaluru, India",
                "Full-time",
                "Own end-to-end delivery of customer-facing features across our React frontend and Python Flask microservices. You will mentor junior engineers, shape REST API contracts, and optimize MySQL query performance.",
                "3+ years with React and Python\nStrong SQL / MySQL schema design\nExperience with JWT authentication and REST APIs\nFamiliarity with Git workflows and CI/CD",
                145000,
                today + timedelta(days=30),
            ),
            (
                r1.id,
                "Frontend Developer (React)",
                "NovaTech Solutions",
                "Software Engineering",
                "Remote",
                "Remote",
                "Build accessible, high-performance dashboards and design system components used daily by thousands of developers. Collaborate closely with product designers to ship refined experiences.",
                "2+ years React.js & ES6 JavaScript\nStrong HTML5, CSS3, and responsive Bootstrap skills\nAxios / REST integration experience",
                95000,
                today + timedelta(days=25),
            ),
            (
                r1.id,
                "Product Designer (UI/UX)",
                "NovaTech Solutions",
                "Product & Design",
                "Bengaluru, India",
                "Full-time",
                "Lead end-to-end design for our recruiter and analytics suites, from user research and wireframes to high-fidelity Figma prototypes and component specs.",
                "Portfolio showcasing SaaS web applications\nProficiency in Figma and design tokens\nStrong communication with engineering teams",
                110000,
                today + timedelta(days=20),
            ),
            (
                r1.id,
                "Software Engineering Intern",
                "NovaTech Solutions",
                "Software Engineering",
                "Pune, India",
                "Internship",
                "Join our platform team for a 6-month paid internship working on real API integrations, automated tests, and dashboard enhancements alongside senior mentors.",
                "Enrolled in CS/IT or related degree\nFoundations in Python or JavaScript\nEagerness to learn relational databases",
                28000,
                today + timedelta(days=40),
            ),
            (
                r2.id,
                "Machine Learning Engineer",
                "CloudScale AI",
                "Data & AI",
                "San Francisco, CA",
                "Full-time",
                "Design, train, and serve large-scale inference models for enterprise customers. Work on model optimization, feature pipelines, and real-time evaluation harnesses.",
                "Strong Python and PyTorch experience\nKnowledge of Docker, Kubernetes, and model serving\nExperience with SQL and distributed data workflows",
                175000,
                today + timedelta(days=28),
            ),
            (
                r2.id,
                "Data Analyst",
                "CloudScale AI",
                "Data & AI",
                "Remote",
                "Remote",
                "Transform usage telemetry into actionable growth insights. Build executive dashboards, run A/B experiment readouts, and partner with customer success teams.",
                "Advanced SQL and Python (Pandas)\nBI dashboarding experience\nClear storytelling with metrics",
                88000,
                today + timedelta(days=18),
            ),
            (
                r2.id,
                "Cloud Security Engineer",
                "CloudScale AI",
                "Cybersecurity",
                "Austin, TX",
                "Full-time",
                "Harden our multi-tenant cloud platform, lead threat modeling reviews, automate vulnerability scanning, and guide SOC2 compliance initiatives.",
                "3+ years in AppSec or Cloud Security\nFamiliarity with OWASP Top 10 and IAM\nExperience with Linux and container security",
                152000,
                today + timedelta(days=35),
            ),
            (
                r2.id,
                "Technical Product Manager",
                "CloudScale AI",
                "Product & Design",
                "San Francisco, CA",
                "Full-time",
                "Define the roadmap for CloudScale's developer SDKs and observability portal. Interview enterprise engineers and translate needs into prioritized releases.",
                "3+ years managing developer tools or APIs\nStrong technical fluency\nTrack record of shipping B2B SaaS",
                160000,
                today + timedelta(days=22),
            ),
            (
                r3.id,
                "Backend Engineer (Python / MySQL)",
                "FinBridge Labs",
                "Software Engineering",
                "London, UK",
                "Full-time",
                "Architect resilient ledger and settlement services powering cross-border transactions. Focus on transactional integrity, observability, and clean API design.",
                "3+ years Python (Flask/Django/FastAPI)\nDeep understanding of MySQL transactions and indexing\nExperience with fintech or high-reliability APIs",
                130000,
                today + timedelta(days=27),
            ),
            (
                r3.id,
                "Financial Operations Associate",
                "FinBridge Labs",
                "Finance",
                "London, UK",
                "Part-time",
                "Oversee daily reconciliation workflows, investigate payment exceptions, and streamline compliance reporting with our engineering team.",
                "Degree in Finance, Economics, or Accounting\nSharp analytical attention to detail\nSpreadsheet & SQL comfort preferred",
                62000,
                today + timedelta(days=15),
            ),
            (
                r3.id,
                "Growth Marketing Manager",
                "FinBridge Labs",
                "Marketing",
                "Remote",
                "Contract",
                "Drive B2B pipeline through content campaigns, webinars, SEO, and paid acquisition experiments targeting CFOs and finance leaders.",
                "3+ years B2B SaaS demand generation\nHands-on experience with analytics attribution\nExcellent copywriting skills",
                92000,
                today + timedelta(days=32),
            ),
            (
                r3.id,
                "Enterprise Account Executive",
                "FinBridge Labs",
                "Sales",
                "New York, NY",
                "Full-time",
                "Partner with mid-market and enterprise CFO teams to modernize cross-border treasury operations. Own full-cycle sales from discovery to closing.",
                "4+ years B2B SaaS or fintech sales\nStrong consultative discovery skills\nConsistent quota attainment",
                140000,
                today + timedelta(days=29),
            ),
        ]

        created_jobs = []
        for (
            recruiter_id,
            title,
            company,
            category,
            location,
            job_type,
            description,
            requirements,
            salary,
            deadline,
        ) in jobs_data:
            job = Job(
                recruiter_id=recruiter_id,
                title=title,
                company=company,
                category=category,
                location=location,
                job_type=job_type,
                description=description,
                requirements=requirements,
                salary=salary,
                deadline=deadline,
                is_active=True,
            )
            db.session.add(job)
            created_jobs.append(job)

        db.session.flush()

        # Sample applications across statuses
        sample_apps = [
            (
                created_jobs[0].id,
                s1.id,
                "karan_mehta_resume.pdf",
                "Excited to bring my React, Flask, and MySQL experience to NovaTech!",
                "Shortlisted",
            ),
            (
                created_jobs[1].id,
                s1.id,
                "karan_mehta_resume.pdf",
                "I love crafting clean component systems and responsive dashboards.",
                "Interview",
            ),
            (
                created_jobs[8].id,
                s1.id,
                "karan_mehta_resume.pdf",
                "Strong passion for reliable Python backends and database integrity.",
                "Applied",
            ),
            (
                created_jobs[2].id,
                s2.id,
                "maya_lin_resume.pdf",
                "Sharing my portfolio focused on enterprise SaaS workflows.",
                "Under Review",
            ),
            (
                created_jobs[1].id,
                s2.id,
                "maya_lin_resume.pdf",
                "Hybrid designer-developer eager to elevate your design system.",
                "Offered",
            ),
            (
                created_jobs[4].id,
                s3.id,
                "rohan_verma_resume.pdf",
                "Built and deployed production ML models with PyTorch and FastAPI.",
                "Shortlisted",
            ),
            (
                created_jobs[5].id,
                s3.id,
                "rohan_verma_resume.pdf",
                "Passionate about turning product telemetry into strategic decisions.",
                "Applied",
            ),
        ]

        app_records = []
        for job_id, seeker_id, resume, cover_note, status in sample_apps:
            a = Application(
                job_id=job_id,
                seeker_id=seeker_id,
                resume=resume,
                cover_note=cover_note,
                status=status,
            )
            db.session.add(a)
            app_records.append(a)

        db.session.flush()

        # Sample notifications
        db.session.add_all(
            [
                Notification(
                    user_id=s1.id,
                    application_id=app_records[0].id,
                    title="Application Status: Shortlisted",
                    message="Your application for Senior Full-Stack Engineer at NovaTech Solutions has been updated to 'Shortlisted'.",
                    is_read=False,
                ),
                Notification(
                    user_id=s1.id,
                    application_id=app_records[1].id,
                    title="Application Status: Interview",
                    message="Your application for Frontend Developer (React) at NovaTech Solutions has been updated to 'Interview'.",
                    is_read=False,
                ),
                Notification(
                    user_id=s2.id,
                    application_id=app_records[4].id,
                    title="Application Status: Offered",
                    message="Congratulations! Your application for Frontend Developer (React) at NovaTech Solutions has been updated to 'Offered'.",
                    is_read=False,
                ),
                Notification(
                    user_id=r1.id,
                    application_id=app_records[0].id,
                    title="New Job Application",
                    message="Karan Mehta applied for Senior Full-Stack Engineer.",
                    is_read=False,
                ),
                Notification(
                    user_id=r2.id,
                    application_id=app_records[5].id,
                    title="New Job Application",
                    message="Rohan Verma applied for Machine Learning Engineer.",
                    is_read=False,
                ),
            ]
        )

        db.session.commit()
        print("JobConnect database seeded successfully!")
        print("Demo accounts:")
        print("  Admin:     admin@jobconnect.com / Admin@123")
        print("  Recruiter: priya@novatech.io    / Recruiter@123")
        print("  Seeker:    karan@example.com    / Seeker@123")


if __name__ == "__main__":
    seed()
