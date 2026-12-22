from flask import Blueprint, jsonify, request
from sqlalchemy import func
from app.extensions import db
from app.models import (
    Application,
    APPLICATION_STATUSES,
    Job,
    Notification,
    RecruiterProfile,
)
from app.auth_utils import get_current_user, role_required
from app.schemas import clean_str, is_valid_url, validate_job_payload

recruiter_bp = Blueprint("recruiter", __name__)


def _ensure_recruiter_profile(user_id: int) -> RecruiterProfile:
    profile = RecruiterProfile.query.filter_by(user_id=user_id).first()
    if not profile:
        profile = RecruiterProfile(user_id=user_id, company_name="")
        db.session.add(profile)
        db.session.commit()
    return profile


@recruiter_bp.route("/dashboard", methods=["GET"])
@role_required("recruiter")
def dashboard():
    user = get_current_user()
    profile = _ensure_recruiter_profile(user.id)

    total_jobs = Job.query.filter_by(recruiter_id=user.id).count()
    active_jobs = Job.query.filter_by(recruiter_id=user.id, is_active=True).count()

    job_ids_sub = db.session.query(Job.id).filter(Job.recruiter_id == user.id)
    total_applicants = Application.query.filter(
        Application.job_id.in_(job_ids_sub)
    ).count()

    status_rows = (
        db.session.query(Application.status, func.count(Application.id))
        .filter(Application.job_id.in_(job_ids_sub))
        .group_by(Application.status)
        .all()
    )
    status_counts = {s: 0 for s in APPLICATION_STATUSES}
    for st, cnt in status_rows:
        status_counts[st] = cnt

    recent_applicants = (
        Application.query.join(Job, Application.job_id == Job.id)
        .filter(Job.recruiter_id == user.id)
        .order_by(Application.created_at.desc())
        .limit(6)
        .all()
    )

    recent_jobs = (
        Job.query.filter_by(recruiter_id=user.id)
        .order_by(Job.created_at.desc())
        .limit(5)
        .all()
    )
    recent_job_ids = [j.id for j in recent_jobs]
    counts_map = {}
    if recent_job_ids:
        rows = (
            db.session.query(Application.job_id, func.count(Application.id))
            .filter(Application.job_id.in_(recent_job_ids))
            .group_by(Application.job_id)
            .all()
        )
        counts_map = {jid: cnt for jid, cnt in rows}

    return jsonify(
        {
            "stats": {
                "total_jobs": total_jobs,
                "active_jobs": active_jobs,
                "total_applicants": total_applicants,
                "pending_review": status_counts["Applied"],
                "shortlisted": status_counts["Shortlisted"],
                "interviews": status_counts["Interview"],
                "offered": status_counts["Offered"],
            },
            "status_counts": status_counts,
            "recent_applicants": [
                a.to_dict(include_job=True, include_seeker=True) for a in recent_applicants
            ],
            "recent_jobs": [
                j.to_dict(applicants_count=counts_map.get(j.id, 0)) for j in recent_jobs
            ],
            "company_profile": profile.to_dict(),
        }
    ), 200


@recruiter_bp.route("/profile", methods=["GET"])
@role_required("recruiter")
def get_profile():
    user = get_current_user()
    profile = _ensure_recruiter_profile(user.id)
    return jsonify({"user": user.to_dict(), "profile": profile.to_dict()}), 200


@recruiter_bp.route("/profile", methods=["PUT"])
@role_required("recruiter")
def update_profile():
    user = get_current_user()
    profile = _ensure_recruiter_profile(user.id)
    data = request.get_json(silent=True) or {}

    if "name" in data:
        name = clean_str(data.get("name"), 120)
        if len(name) < 2:
            return jsonify({"error": "Your name must be at least 2 characters."}), 400
        user.name = name

    company_name = clean_str(data.get("company_name"), 150)
    if len(company_name) < 2:
        return jsonify({"error": "Company name is required."}), 400

    website = clean_str(data.get("website"), 255)
    if website and not website.startswith(("http://", "https://")):
        website = "https://" + website
    if not is_valid_url(website):
        return jsonify({"error": "Please enter a valid website URL (e.g. https://company.com)."}), 400

    profile.company_name = company_name
    profile.company_description = clean_str(data.get("company_description"), 3000)
    profile.website = website
    profile.location = clean_str(data.get("location"), 120)
    profile.industry = clean_str(data.get("industry"), 100)

    db.session.commit()
    return jsonify(
        {
            "message": "Company profile updated successfully.",
            "user": user.to_dict(),
            "profile": profile.to_dict(),
        }
    ), 200


@recruiter_bp.route("/jobs", methods=["GET"])
@role_required("recruiter")
def list_my_jobs():
    user = get_current_user()
    try:
        page = max(1, int(request.args.get("page", 1)))
    except ValueError:
        page = 1
    try:
        per_page = min(50, max(1, int(request.args.get("per_page", 10))))
    except ValueError:
        per_page = 10

    pagination = (
        Job.query.filter_by(recruiter_id=user.id)
        .order_by(Job.created_at.desc())
        .paginate(page=page, per_page=per_page, error_out=False)
    )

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

    return jsonify(
        {
            "jobs": [
                j.to_dict(include_details=True, applicants_count=counts_map.get(j.id, 0))
                for j in pagination.items
            ],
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


@recruiter_bp.route("/jobs", methods=["POST"])
@role_required("recruiter")
def create_job():
    user = get_current_user()
    profile = _ensure_recruiter_profile(user.id)
    data = request.get_json(silent=True) or {}

    if not data.get("company") and profile.company_name:
        data["company"] = profile.company_name

    parsed, err = validate_job_payload(data, require_all=True)
    if err:
        return jsonify({"error": err}), 400

    job = Job(
        recruiter_id=user.id,
        title=parsed["title"],
        company=parsed["company"],
        category=parsed["category"],
        location=parsed["location"],
        job_type=parsed["job_type"],
        description=parsed["description"],
        requirements=parsed["requirements"],
        salary=parsed["salary"],
        deadline=parsed["deadline"],
        is_active=parsed.get("is_active", True),
    )
    db.session.add(job)
    db.session.commit()

    return jsonify(
        {
            "message": "Job vacancy published successfully.",
            "job": job.to_dict(include_details=True, applicants_count=0),
        }
    ), 201


@recruiter_bp.route("/jobs/<int:job_id>", methods=["PUT"])
@role_required("recruiter")
def update_job(job_id: int):
    user = get_current_user()
    job = Job.query.get(job_id)
    if not job or job.recruiter_id != user.id:
        return jsonify({"error": "Job listing not found."}), 404

    data = request.get_json(silent=True) or {}
    merged = {
        "title": data.get("title", job.title),
        "company": data.get("company", job.company),
        "category": data.get("category", job.category),
        "location": data.get("location", job.location),
        "job_type": data.get("job_type", job.job_type),
        "description": data.get("description", job.description),
        "requirements": data.get("requirements", job.requirements),
        "salary": data.get("salary", job.salary),
        "deadline": data.get("deadline", job.deadline.isoformat() if job.deadline else None),
    }
    if "is_active" in data:
        merged["is_active"] = data["is_active"]

    parsed, err = validate_job_payload(merged, require_all=True)
    if err:
        return jsonify({"error": err}), 400

    job.title = parsed["title"]
    job.company = parsed["company"]
    job.category = parsed["category"]
    job.location = parsed["location"]
    job.job_type = parsed["job_type"]
    job.description = parsed["description"]
    job.requirements = parsed["requirements"]
    job.salary = parsed["salary"]
    job.deadline = parsed["deadline"]
    if "is_active" in parsed:
        job.is_active = parsed["is_active"]

    db.session.commit()
    applicants_count = Application.query.filter_by(job_id=job.id).count()
    return jsonify(
        {
            "message": "Job listing updated successfully.",
            "job": job.to_dict(include_details=True, applicants_count=applicants_count),
        }
    ), 200


@recruiter_bp.route("/jobs/<int:job_id>", methods=["DELETE"])
@role_required("recruiter")
def delete_job(job_id: int):
    user = get_current_user()
    job = Job.query.get(job_id)
    if not job or job.recruiter_id != user.id:
        return jsonify({"error": "Job listing not found."}), 404

    db.session.delete(job)
    db.session.commit()
    return jsonify({"message": "Job listing deleted successfully."}), 200


@recruiter_bp.route("/applicants", methods=["GET"])
@role_required("recruiter")
def list_all_applicants():
    user = get_current_user()
    job_id = request.args.get("job_id")
    status_filter = clean_str(request.args.get("status"), 30)

    try:
        page = max(1, int(request.args.get("page", 1)))
    except ValueError:
        page = 1
    try:
        per_page = min(50, max(1, int(request.args.get("per_page", 10))))
    except ValueError:
        per_page = 10

    query = Application.query.join(Job, Application.job_id == Job.id).filter(
        Job.recruiter_id == user.id
    )
    if job_id:
        try:
            query = query.filter(Application.job_id == int(job_id))
        except ValueError:
            pass
    if status_filter and status_filter in APPLICATION_STATUSES:
        query = query.filter(Application.status == status_filter)

    pagination = query.order_by(Application.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )
    my_jobs = (
        Job.query.filter_by(recruiter_id=user.id).order_by(Job.title.asc()).all()
    )

    return jsonify(
        {
            "applicants": [
                a.to_dict(include_job=True, include_seeker=True) for a in pagination.items
            ],
            "jobs": [{"id": j.id, "title": j.title, "company": j.company} for j in my_jobs],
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


@recruiter_bp.route("/jobs/<int:job_id>/applicants", methods=["GET"])
@role_required("recruiter")
def list_job_applicants(job_id: int):
    user = get_current_user()
    job = Job.query.get(job_id)
    if not job or job.recruiter_id != user.id:
        return jsonify({"error": "Job listing not found."}), 404

    status_filter = clean_str(request.args.get("status"), 30)
    query = Application.query.filter_by(job_id=job.id)
    if status_filter and status_filter in APPLICATION_STATUSES:
        query = query.filter(Application.status == status_filter)

    applicants = query.order_by(Application.created_at.desc()).all()
    return jsonify(
        {
            "job": job.to_dict(include_details=False),
            "applicants": [
                a.to_dict(include_job=True, include_seeker=True) for a in applicants
            ],
        }
    ), 200


@recruiter_bp.route("/applications/<int:application_id>/status", methods=["PUT"])
@role_required("recruiter")
def update_application_status(application_id: int):
    user = get_current_user()
    application = Application.query.get(application_id)
    if not application or not application.job or application.job.recruiter_id != user.id:
        return jsonify({"error": "Application not found."}), 404

    data = request.get_json(silent=True) or {}
    new_status = clean_str(data.get("status"), 30)
    if new_status not in APPLICATION_STATUSES:
        return (
            jsonify(
                {
                    "error": f"Invalid status. Choose one of: {', '.join(APPLICATION_STATUSES)}."
                }
            ),
            400,
        )

    old_status = application.status
    application.status = new_status

    if old_status != new_status:
        db.session.add(
            Notification(
                user_id=application.seeker_id,
                application_id=application.id,
                title=f"Application Status: {new_status}",
                message=(
                    f"Your application for {application.job.title} at "
                    f"{application.job.company} has been updated to '{new_status}'."
                ),
            )
        )

    db.session.commit()
    return jsonify(
        {
            "message": f"Application status updated to '{new_status}'.",
            "application": application.to_dict(include_job=True, include_seeker=True),
        }
    ), 200
