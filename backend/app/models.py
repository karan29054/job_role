from datetime import datetime, timezone
from werkzeug.security import generate_password_hash, check_password_hash
from app.extensions import db


def utcnow():
    return datetime.now(timezone.utc).replace(tzinfo=None)


USER_ROLES = ("job_seeker", "recruiter", "admin")
JOB_TYPES = ("Full-time", "Part-time", "Contract", "Remote", "Internship")
JOB_CATEGORIES = (
    "Software Engineering",
    "Data & AI",
    "Product & Design",
    "Marketing",
    "Finance",
    "Operations",
    "Sales",
    "Cybersecurity",
    "Healthcare",
    "Other",
)
APPLICATION_STATUSES = (
    "Applied",
    "Under Review",
    "Shortlisted",
    "Interview",
    "Offered",
    "Rejected",
)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(191), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(
        db.Enum(*USER_ROLES, name="user_role_enum", native_enum=False),
        nullable=False,
        default="job_seeker",
        index=True,
    )
    is_active = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    seeker_profile = db.relationship(
        "SeekerProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
    )
    recruiter_profile = db.relationship(
        "RecruiterProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
    )
    jobs = db.relationship(
        "Job",
        back_populates="recruiter",
        cascade="all, delete-orphan",
        lazy="dynamic",
    )
    applications = db.relationship(
        "Application",
        back_populates="seeker",
        cascade="all, delete-orphan",
        lazy="dynamic",
    )
    notifications = db.relationship(
        "Notification",
        back_populates="user",
        cascade="all, delete-orphan",
        lazy="dynamic",
    )

    def set_password(self, password: str) -> None:
        self.password_hash = generate_password_hash(password)

    def check_password(self, password: str) -> bool:
        return check_password_hash(self.password_hash, password)

    def to_dict(self, include_profile: bool = False) -> dict:
        data = {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_profile:
            if self.role == "job_seeker":
                data["profile"] = self.seeker_profile.to_dict() if self.seeker_profile else None
            elif self.role == "recruiter":
                data["profile"] = (
                    self.recruiter_profile.to_dict() if self.recruiter_profile else None
                )
        return data


class SeekerProfile(db.Model):
    __tablename__ = "seeker_profiles"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    phone = db.Column(db.String(30), nullable=True)
    location = db.Column(db.String(120), nullable=True)
    skills = db.Column(db.String(1000), nullable=True)
    education = db.Column(db.String(500), nullable=True)
    experience = db.Column(db.String(120), nullable=True)
    bio = db.Column(db.Text, nullable=True)
    resume = db.Column(db.String(255), nullable=True)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    user = db.relationship("User", back_populates="seeker_profile")

    def to_dict(self) -> dict:
        skills_list = [s.strip() for s in (self.skills or "").split(",") if s.strip()]
        return {
            "id": self.id,
            "user_id": self.user_id,
            "phone": self.phone or "",
            "location": self.location or "",
            "skills": self.skills or "",
            "skills_list": skills_list,
            "education": self.education or "",
            "experience": self.experience or "",
            "bio": self.bio or "",
            "resume": self.resume,
            "resume_url": f"/api/uploads/resumes/{self.resume}" if self.resume else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class RecruiterProfile(db.Model):
    __tablename__ = "recruiter_profiles"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    company_name = db.Column(db.String(150), nullable=False, default="")
    company_description = db.Column(db.Text, nullable=True)
    website = db.Column(db.String(255), nullable=True)
    location = db.Column(db.String(120), nullable=True)
    industry = db.Column(db.String(100), nullable=True)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    user = db.relationship("User", back_populates="recruiter_profile")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "company_name": self.company_name or "",
            "company_description": self.company_description or "",
            "website": self.website or "",
            "location": self.location or "",
            "industry": self.industry or "",
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class Job(db.Model):
    __tablename__ = "jobs"

    id = db.Column(db.Integer, primary_key=True)
    recruiter_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    title = db.Column(db.String(150), nullable=False)
    company = db.Column(db.String(150), nullable=False)
    category = db.Column(
        db.String(80), nullable=False, default="Software Engineering", index=True
    )
    location = db.Column(db.String(120), nullable=False, index=True)
    job_type = db.Column(
        db.Enum(*JOB_TYPES, name="job_type_enum", native_enum=False),
        nullable=False,
        default="Full-time",
    )
    description = db.Column(db.Text, nullable=False)
    requirements = db.Column(db.Text, nullable=True)
    salary = db.Column(db.Numeric(12, 2), nullable=True)
    deadline = db.Column(db.Date, nullable=True)
    is_active = db.Column(db.Boolean, nullable=False, default=True, index=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    recruiter = db.relationship("User", back_populates="jobs")
    applications = db.relationship(
        "Application",
        back_populates="job",
        cascade="all, delete-orphan",
        lazy="dynamic",
    )

    def to_dict(
        self,
        include_details: bool = False,
        applicants_count: int | None = None,
        has_applied: bool | None = None,
        application_status: str | None = None,
    ) -> dict:
        data = {
            "id": self.id,
            "recruiter_id": self.recruiter_id,
            "title": self.title,
            "company": self.company,
            "category": self.category,
            "location": self.location,
            "job_type": self.job_type,
            "salary": float(self.salary) if self.salary is not None else None,
            "deadline": self.deadline.isoformat() if self.deadline else None,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
            "description_preview": (
                self.description[:180] + "..."
                if self.description and len(self.description) > 180
                else (self.description or "")
            ),
        }
        if include_details:
            data["description"] = self.description or ""
            data["requirements"] = self.requirements or ""
            rp = self.recruiter.recruiter_profile if self.recruiter else None
            data["company_profile"] = rp.to_dict() if rp else None
            data["recruiter_name"] = self.recruiter.name if self.recruiter else None
        if applicants_count is not None:
            data["applicants_count"] = applicants_count
        if has_applied is not None:
            data["has_applied"] = has_applied
        if application_status is not None:
            data["application_status"] = application_status
        return data


class Application(db.Model):
    __tablename__ = "applications"
    __table_args__ = (
        db.UniqueConstraint("job_id", "seeker_id", name="uq_job_seeker"),
    )

    id = db.Column(db.Integer, primary_key=True)
    job_id = db.Column(
        db.Integer,
        db.ForeignKey("jobs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    seeker_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    resume = db.Column(db.String(255), nullable=True)
    cover_note = db.Column(db.Text, nullable=True)
    status = db.Column(
        db.Enum(*APPLICATION_STATUSES, name="application_status_enum", native_enum=False),
        nullable=False,
        default="Applied",
        index=True,
    )
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    job = db.relationship("Job", back_populates="applications")
    seeker = db.relationship("User", back_populates="applications")

    def to_dict(self, include_job: bool = False, include_seeker: bool = False) -> dict:
        data = {
            "id": self.id,
            "job_id": self.job_id,
            "seeker_id": self.seeker_id,
            "resume": self.resume,
            "resume_url": f"/api/uploads/resumes/{self.resume}" if self.resume else None,
            "cover_note": self.cover_note or "",
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_job and self.job:
            data["job"] = {
                "id": self.job.id,
                "title": self.job.title,
                "company": self.job.company,
                "location": self.job.location,
                "category": self.job.category,
                "job_type": self.job.job_type,
                "salary": float(self.job.salary) if self.job.salary is not None else None,
                "deadline": self.job.deadline.isoformat() if self.job.deadline else None,
                "is_active": self.job.is_active,
            }
        if include_seeker and self.seeker:
            sp = self.seeker.seeker_profile
            data["seeker"] = {
                "id": self.seeker.id,
                "name": self.seeker.name,
                "email": self.seeker.email,
                "phone": sp.phone if sp else "",
                "location": sp.location if sp else "",
                "skills": sp.skills if sp else "",
                "skills_list": (
                    [s.strip() for s in (sp.skills or "").split(",") if s.strip()]
                    if sp
                    else []
                ),
                "education": sp.education if sp else "",
                "experience": sp.experience if sp else "",
                "bio": sp.bio if sp else "",
            }
        return data


class Notification(db.Model):
    __tablename__ = "notifications"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    application_id = db.Column(
        db.Integer,
        db.ForeignKey("applications.id", ondelete="SET NULL"),
        nullable=True,
    )
    title = db.Column(db.String(150), nullable=False)
    message = db.Column(db.String(500), nullable=False)
    is_read = db.Column(db.Boolean, nullable=False, default=False, index=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    user = db.relationship("User", back_populates="notifications")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "application_id": self.application_id,
            "title": self.title,
            "message": self.message,
            "is_read": self.is_read,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
