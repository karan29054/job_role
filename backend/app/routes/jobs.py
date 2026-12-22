from flask import Blueprint, jsonify, request
from flask_jwt_extended import verify_jwt_in_request
from sqlalchemy import func, or_
from app.extensions import db
from app.models import (
    Application,
    Job,
    JOB_CATEGORIES,
    JOB_TYPES,
    User,
)
from app.auth_utils import get_current_user
from app.schemas import clean_str

jobs_bp = Blueprint("jobs", __name__)


def _optional_user() -> User | None:
    try:
        verify_jwt_in_request(optional=True)
        return get_current_user()
    except Exception:
        return None


@jobs_bp.route("/meta", methods=["GET"])
def get_meta():
    active_jobs_count = Job.query.filter_by(is_active=True).count()
    companies_count = (
        db.session.query(func.count(func.distinct(Job.company)))
        .filter(Job.is_active.is_(True))
        .scalar()
        or 0
    )
    seekers_count = User.query.filter_by(role="job_seeker", is_active=True).count()
    applications_count = Application.query.count()

    category_rows = (
        db.session.query(Job.category, func.count(Job.id))
        .filter(Job.is_active.is_(True))
        .group_by(Job.category)
        .all()
    )
    category_counts = {cat: count for cat, count in category_rows}

    location_rows = (
        db.session.query(Job.location)
        .filter(Job.is_active.is_(True))
        .distinct()
        .order_by(Job.location.asc())
        .all()
    )

    return jsonify(
        {
            "categories": list(JOB_CATEGORIES),
            "job_types": list(JOB_TYPES),
            "category_counts": category_counts,
            "locations": [r[0] for r in location_rows if r[0]],
            "stats": {
                "active_jobs": active_jobs_count,
                "companies": companies_count,
                "job_seekers": seekers_count,
                "applications": applications_count,
            },
        }
    ), 200


@jobs_bp.route("", methods=["GET"])
def list_jobs():
    keyword = clean_str(request.args.get("q"), 120)
    location = clean_str(request.args.get("location"), 120)
    category = clean_str(request.args.get("category"), 80)
    job_type = clean_str(request.args.get("job_type"), 40)
    min_salary = clean_str(request.args.get("min_salary"), 20)
    sort_by = clean_str(request.args.get("sort"), 20) or "newest"

    try:
        page = max(1, int(request.args.get("page", 1)))
    except ValueError:
        page = 1
    try:
        per_page = min(50, max(1, int(request.args.get("per_page", 9))))
    except ValueError:
        per_page = 9

    query = Job.query.filter(Job.is_active.is_(True))

    if keyword:
        pattern = f"%{keyword}%"
        query = query.filter(
            or_(
                Job.title.ilike(pattern),
                Job.company.ilike(pattern),
                Job.description.ilike(pattern),
                Job.requirements.ilike(pattern),
                Job.category.ilike(pattern),
            )
        )
    if location:
        query = query.filter(Job.location.ilike(f"%{location}%"))
    if category and category != "All":
        query = query.filter(Job.category == category)
    if job_type and job_type != "All":
        query = query.filter(Job.job_type == job_type)
    if min_salary:
        try:
            query = query.filter(Job.salary >= float(min_salary))
        except ValueError:
            pass

    if sort_by == "salary_high":
        query = query.order_by(Job.salary.desc().nullslast(), Job.created_at.desc())
    elif sort_by == "salary_low":
        query = query.order_by(Job.salary.asc().nullslast(), Job.created_at.desc())
    elif sort_by == "deadline":
        query = query.order_by(Job.deadline.asc().nullslast(), Job.created_at.desc())
    else:
        query = query.order_by(Job.created_at.desc())

    pagination = query.paginate(page=page, per_page=per_page, error_out=False)

    current_user = _optional_user()
    applied_map = {}
    if current_user and current_user.role == "job_seeker":
        job_ids = [j.id for j in pagination.items]
        if job_ids:
            apps = Application.query.filter(
                Application.seeker_id == current_user.id,
                Application.job_id.in_(job_ids),
            ).all()
            applied_map = {a.job_id: a.status for a in apps}

    # Fetch applicant counts in one query
    job_ids = [j.id for j in pagination.items]
    counts_map = {}
    if job_ids:
        rows = (
            db.session.query(Application.job_id, func.count(Application.id))
            .filter(Application.job_id.in_(job_ids))
            .group_by(Application.job_id)
            .all()
        )
        counts_map = {jid: cnt for jid, cnt in rows}

    items = [
        job.to_dict(
            applicants_count=counts_map.get(job.id, 0),
            has_applied=(job.id in applied_map) if current_user and current_user.role == "job_seeker" else None,
            application_status=applied_map.get(job.id),
        )
        for job in pagination.items
    ]

    return jsonify(
        {
            "jobs": items,
            "pagination": {
                "page": pagination.page,
                "per_page": pagination.per_page,
                "total": pagination.total,
                "pages": pagination.pages,
                "has_next": pagination.has_next,
                "has_prev": pagination.has_prev,
            },
        }
    ), 200


@jobs_bp.route("/<int:job_id>", methods=["GET"])
def get_job(job_id: int):
    job = Job.query.get(job_id)
    if not job:
        return jsonify({"error": "Job listing not found."}), 404

    current_user = _optional_user()
    if not job.is_active:
        if not current_user or (
            current_user.role != "admin" and current_user.id != job.recruiter_id
        ):
            return jsonify({"error": "This job listing is no longer active."}), 404

    applicants_count = Application.query.filter_by(job_id=job.id).count()
    has_applied = None
    application_status = None
    if current_user and current_user.role == "job_seeker":
        existing = Application.query.filter_by(
            job_id=job.id, seeker_id=current_user.id
        ).first()
        has_applied = existing is not None
        application_status = existing.status if existing else None

    return jsonify(
        {
            "job": job.to_dict(
                include_details=True,
                applicants_count=applicants_count,
                has_applied=has_applied,
                application_status=application_status,
            )
        }
    ), 200
