from flask import Blueprint, jsonify, request
from sqlalchemy import func, or_
from app.extensions import db
from app.models import (
    Application,
    APPLICATION_STATUSES,
    Job,
    RecruiterProfile,
    User,
    USER_ROLES,
)
from app.auth_utils import get_current_user, role_required
from app.schemas import clean_str

admin_bp = Blueprint("admin", __name__)


@admin_bp.route("/stats", methods=["GET"])
@role_required("admin")
def get_stats():
    total_users = User.query.count()
    total_seekers = User.query.filter_by(role="job_seeker").count()
    total_recruiters = User.query.filter_by(role="recruiter").count()
    active_users = User.query.filter_by(is_active=True).count()
    total_jobs = Job.query.count()
    active_jobs = Job.query.filter_by(is_active=True).count()
    total_applications = Application.query.count()

    status_rows = (
        db.session.query(Application.status, func.count(Application.id))
        .group_by(Application.status)
        .all()
    )
    applications_by_status = {s: 0 for s in APPLICATION_STATUSES}
    for st, cnt in status_rows:
        applications_by_status[st] = cnt

    category_rows = (
        db.session.query(Job.category, func.count(Job.id))
        .group_by(Job.category)
        .order_by(func.count(Job.id).desc())
        .all()
    )
    jobs_by_category = [{"category": c, "count": cnt} for c, cnt in category_rows]

    recent_users = User.query.order_by(User.created_at.desc()).limit(5).all()
    recent_jobs = Job.query.order_by(Job.created_at.desc()).limit(5).all()

    return jsonify(
        {
            "stats": {
                "total_users": total_users,
                "active_users": active_users,
                "job_seekers": total_seekers,
                "recruiters": total_recruiters,
                "total_jobs": total_jobs,
                "active_jobs": active_jobs,
                "total_applications": total_applications,
            },
            "applications_by_status": applications_by_status,
            "jobs_by_category": jobs_by_category,
            "recent_users": [u.to_dict() for u in recent_users],
            "recent_jobs": [j.to_dict() for j in recent_jobs],
        }
    ), 200


@admin_bp.route("/users", methods=["GET"])
@role_required("admin")
def list_users():
    role = clean_str(request.args.get("role"), 30)
    search = clean_str(request.args.get("q"), 120)
    try:
        page = max(1, int(request.args.get("page", 1)))
    except ValueError:
        page = 1
    try:
        per_page = min(50, max(1, int(request.args.get("per_page", 10))))
    except ValueError:
        per_page = 10

    query = User.query
    if role and role in USER_ROLES:
        query = query.filter(User.role == role)
    if search:
        pattern = f"%{search}%"
        query = query.filter(or_(User.name.ilike(pattern), User.email.ilike(pattern)))

    pagination = query.order_by(User.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )

    user_ids = [u.id for u in pagination.items]
    job_counts = {}
    app_counts = {}
    if user_ids:
        for uid, cnt in (
            db.session.query(Job.recruiter_id, func.count(Job.id))
            .filter(Job.recruiter_id.in_(user_ids))
            .group_by(Job.recruiter_id)
            .all()
        ):
            job_counts[uid] = cnt
        for uid, cnt in (
            db.session.query(Application.seeker_id, func.count(Application.id))
            .filter(Application.seeker_id.in_(user_ids))
            .group_by(Application.seeker_id)
            .all()
        ):
            app_counts[uid] = cnt

    items = []
    for u in pagination.items:
        d = u.to_dict(include_profile=True)
        d["jobs_count"] = job_counts.get(u.id, 0)
        d["applications_count"] = app_counts.get(u.id, 0)
        items.append(d)

    return jsonify(
        {
            "users": items,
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


@admin_bp.route("/users/<int:user_id>/toggle", methods=["PUT"])
@role_required("admin")
def toggle_user_status(user_id: int):
    current = get_current_user()
    if user_id == current.id:
        return jsonify({"error": "You cannot deactivate your own admin account."}), 400

    user = User.query.get(user_id)
    if not user:
        return jsonify({"error": "User not found."}), 404

    user.is_active = not user.is_active
    db.session.commit()
    action = "activated" if user.is_active else "deactivated"
    return jsonify(
        {
            "message": f"User {user.name} has been {action}.",
            "user": user.to_dict(),
        }
    ), 200


@admin_bp.route("/users/<int:user_id>", methods=["DELETE"])
@role_required("admin")
def delete_user(user_id: int):
    current = get_current_user()
    if user_id == current.id:
        return jsonify({"error": "You cannot delete your own admin account."}), 400

    user = User.query.get(user_id)
    if not user:
        return jsonify({"error": "User not found."}), 404

    db.session.delete(user)
    db.session.commit()
    return jsonify({"message": f"User {user.name} has been removed."}), 200


@admin_bp.route("/jobs", methods=["GET"])
@role_required("admin")
def list_all_jobs():
    search = clean_str(request.args.get("q"), 120)
    status = clean_str(request.args.get("status"), 20)
    try:
        page = max(1, int(request.args.get("page", 1)))
    except ValueError:
        page = 1
    try:
        per_page = min(50, max(1, int(request.args.get("per_page", 10))))
    except ValueError:
        per_page = 10

    query = Job.query
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                Job.title.ilike(pattern),
                Job.company.ilike(pattern),
                Job.location.ilike(pattern),
                Job.category.ilike(pattern),
            )
        )
    if status == "active":
        query = query.filter(Job.is_active.is_(True))
    elif status == "inactive":
        query = query.filter(Job.is_active.is_(False))

    pagination = query.order_by(Job.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )

    job_ids = [j.id for j in pagination.items]
    counts_map = {}
    if job_ids:
        for jid, cnt in (
            db.session.query(Application.job_id, func.count(Application.id))
            .filter(Application.job_id.in_(job_ids))
            .group_by(Application.job_id)
            .all()
        ):
            counts_map[jid] = cnt

    items = []
    for j in pagination.items:
        d = j.to_dict(applicants_count=counts_map.get(j.id, 0))
        d["recruiter_name"] = j.recruiter.name if j.recruiter else "Unknown"
        d["recruiter_email"] = j.recruiter.email if j.recruiter else ""
        items.append(d)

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


@admin_bp.route("/jobs/<int:job_id>/toggle", methods=["PUT"])
@role_required("admin")
def toggle_job_status(job_id: int):
    job = Job.query.get(job_id)
    if not job:
        return jsonify({"error": "Job listing not found."}), 404

    job.is_active = not job.is_active
    db.session.commit()
    state = "activated" if job.is_active else "suspended"
    return jsonify({"message": f"Job '{job.title}' {state}.", "job": job.to_dict()}), 200


@admin_bp.route("/jobs/<int:job_id>", methods=["DELETE"])
@role_required("admin")
def remove_job(job_id: int):
    job = Job.query.get(job_id)
    if not job:
        return jsonify({"error": "Job listing not found."}), 404

    title = job.title
    db.session.delete(job)
    db.session.commit()
    return jsonify({"message": f"Job '{title}' removed permanently."}), 200


@admin_bp.route("/applications", methods=["GET"])
@role_required("admin")
def list_all_applications():
    status = clean_str(request.args.get("status"), 30)
    search = clean_str(request.args.get("q"), 120)
    try:
        page = max(1, int(request.args.get("page", 1)))
    except ValueError:
        page = 1
    try:
        per_page = min(50, max(1, int(request.args.get("per_page", 10))))
    except ValueError:
        per_page = 10

    query = Application.query.join(Job, Application.job_id == Job.id).join(
        User, Application.seeker_id == User.id
    )
    if status and status in APPLICATION_STATUSES:
        query = query.filter(Application.status == status)
    if search:
        pattern = f"%{search}%"
        query = query.filter(
            or_(
                Job.title.ilike(pattern),
                Job.company.ilike(pattern),
                User.name.ilike(pattern),
                User.email.ilike(pattern),
            )
        )

    pagination = query.order_by(Application.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )

    return jsonify(
        {
            "applications": [
                a.to_dict(include_job=True, include_seeker=True) for a in pagination.items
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
