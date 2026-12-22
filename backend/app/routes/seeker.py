from datetime import date
from flask import Blueprint, jsonify, request
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from app.extensions import db
from app.models import (
    Application,
    APPLICATION_STATUSES,
    Job,
    Notification,
    SeekerProfile,
)
from app.auth_utils import (
    get_current_user,
    remove_resume_file,
    role_required,
    save_resume_pdf,
)
from app.schemas import clean_str, is_valid_phone

seeker_bp = Blueprint("seeker", __name__)


def _ensure_seeker_profile(user_id: int) -> SeekerProfile:
    profile = SeekerProfile.query.filter_by(user_id=user_id).first()
    if not profile:
        profile = SeekerProfile(user_id=user_id)
        db.session.add(profile)
        db.session.commit()
    return profile


@seeker_bp.route("/dashboard", methods=["GET"])
@role_required("job_seeker")
def dashboard():
    user = get_current_user()
    profile = _ensure_seeker_profile(user.id)

    total_apps = Application.query.filter_by(seeker_id=user.id).count()
    status_rows = (
        db.session.query(Application.status, func.count(Application.id))
        .filter(Application.seeker_id == user.id)
        .group_by(Application.status)
        .all()
    )
    status_counts = {s: 0 for s in APPLICATION_STATUSES}
    for st, cnt in status_rows:
        status_counts[st] = cnt

    recent_apps = (
        Application.query.filter_by(seeker_id=user.id)
        .order_by(Application.updated_at.desc())
        .limit(6)
        .all()
    )

    unread_notifications = Notification.query.filter_by(
        user_id=user.id, is_read=False
    ).count()

    # Profile completeness score
    fields = [
        profile.phone,
        profile.location,
        profile.skills,
        profile.education,
        profile.experience,
        profile.bio,
        profile.resume,
    ]
    completeness = round((sum(1 for f in fields if f and str(f).strip()) / len(fields)) * 100)

    # Recommend active jobs not yet applied to
    applied_ids = [
        r[0]
        for r in db.session.query(Application.job_id)
        .filter_by(seeker_id=user.id)
        .all()
    ]
    rec_query = Job.query.filter(Job.is_active.is_(True))
    if applied_ids:
        rec_query = rec_query.filter(~Job.id.in_(applied_ids))
    recommended_jobs = rec_query.order_by(Job.created_at.desc()).limit(4).all()

    return jsonify(
        {
            "stats": {
                "total_applications": total_apps,
                "under_review": status_counts["Under Review"] + status_counts["Applied"],
                "shortlisted": status_counts["Shortlisted"],
                "interviews": status_counts["Interview"],
                "offers": status_counts["Offered"],
                "unread_notifications": unread_notifications,
                "profile_completeness": completeness,
            },
            "status_counts": status_counts,
            "recent_applications": [a.to_dict(include_job=True) for a in recent_apps],
            "recommended_jobs": [j.to_dict() for j in recommended_jobs],
            "has_resume": bool(profile.resume),
        }
    ), 200


@seeker_bp.route("/profile", methods=["GET"])
@role_required("job_seeker")
def get_profile():
    user = get_current_user()
    profile = _ensure_seeker_profile(user.id)
    return jsonify(
        {
            "user": user.to_dict(),
            "profile": profile.to_dict(),
        }
    ), 200


@seeker_bp.route("/profile", methods=["PUT"])
@role_required("job_seeker")
def update_profile():
    user = get_current_user()
    profile = _ensure_seeker_profile(user.id)
    data = request.get_json(silent=True) or {}

    if "name" in data:
        name = clean_str(data.get("name"), 120)
        if len(name) < 2:
            return jsonify({"error": "Name must be at least 2 characters."}), 400
        user.name = name

    phone = clean_str(data.get("phone"), 30)
    if not is_valid_phone(phone):
        return jsonify({"error": "Please enter a valid phone number."}), 400

    profile.phone = phone
    profile.location = clean_str(data.get("location"), 120)
    profile.skills = clean_str(data.get("skills"), 1000)
    profile.education = clean_str(data.get("education"), 500)
    profile.experience = clean_str(data.get("experience"), 120)
    profile.bio = clean_str(data.get("bio"), 2000)

    db.session.commit()
    return jsonify(
        {
            "message": "Profile updated successfully.",
            "user": user.to_dict(),
            "profile": profile.to_dict(),
        }
    ), 200


@seeker_bp.route("/resume", methods=["POST"])
@role_required("job_seeker")
def upload_resume():
    user = get_current_user()
    profile = _ensure_seeker_profile(user.id)

    if "resume" not in request.files:
        return jsonify({"error": "Please select a PDF resume file to upload."}), 400

    filename, err = save_resume_pdf(request.files["resume"])
    if err:
        return jsonify({"error": err}), 400

    old_resume = profile.resume
    profile.resume = filename
    db.session.commit()

    # Keep old resume if referenced by an existing application
    if old_resume and not Application.query.filter_by(resume=old_resume).first():
        remove_resume_file(old_resume)

    return jsonify(
        {
            "message": "Resume uploaded successfully.",
            "profile": profile.to_dict(),
        }
    ), 200


@seeker_bp.route("/resume", methods=["DELETE"])
@role_required("job_seeker")
def delete_resume():
    user = get_current_user()
    profile = _ensure_seeker_profile(user.id)
    old_resume = profile.resume
    if not old_resume:
        return jsonify({"error": "No resume found to remove."}), 404

    profile.resume = None
    db.session.commit()

    if not Application.query.filter_by(resume=old_resume).first():
        remove_resume_file(old_resume)

    return jsonify(
        {
            "message": "Resume removed from your profile.",
            "profile": profile.to_dict(),
        }
    ), 200


@seeker_bp.route("/applications", methods=["GET"])
@role_required("job_seeker")
def list_applications():
    user = get_current_user()
    status_filter = clean_str(request.args.get("status"), 30)
    try:
        page = max(1, int(request.args.get("page", 1)))
    except ValueError:
        page = 1
    try:
        per_page = min(50, max(1, int(request.args.get("per_page", 10))))
    except ValueError:
        per_page = 10

    query = Application.query.filter_by(seeker_id=user.id)
    if status_filter and status_filter in APPLICATION_STATUSES:
        query = query.filter(Application.status == status_filter)

    pagination = query.order_by(Application.created_at.desc()).paginate(
        page=page, per_page=per_page, error_out=False
    )

    return jsonify(
        {
            "applications": [a.to_dict(include_job=True) for a in pagination.items],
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


@seeker_bp.route("/applications", methods=["POST"])
@role_required("job_seeker")
def apply_job():
    user = get_current_user()
    profile = _ensure_seeker_profile(user.id)

    # Support both JSON and multipart/form-data (for optional job-specific PDF resume)
    if request.content_type and "multipart/form-data" in request.content_type:
        raw_job_id = request.form.get("job_id")
        cover_note = clean_str(request.form.get("cover_note"), 2000)
        uploaded_file = request.files.get("resume")
    else:
        data = request.get_json(silent=True) or {}
        raw_job_id = data.get("job_id")
        cover_note = clean_str(data.get("cover_note"), 2000)
        uploaded_file = None

    try:
        job_id = int(raw_job_id)
    except (TypeError, ValueError):
        return jsonify({"error": "A valid job ID is required."}), 400

    job = Job.query.get(job_id)
    if not job or not job.is_active:
        return jsonify({"error": "This job is not available for applications."}), 404

    if job.deadline and job.deadline < date.today():
        return jsonify({"error": "The application deadline for this job has passed."}), 400

    # Duplicate application check
    existing = Application.query.filter_by(job_id=job.id, seeker_id=user.id).first()
    if existing:
        return (
            jsonify(
                {
                    "error": f"You have already applied for this position (status: {existing.status})."
                }
            ),
            409,
        )

    resume_filename = profile.resume
    if uploaded_file and uploaded_file.filename:
        saved_name, err = save_resume_pdf(uploaded_file)
        if err:
            return jsonify({"error": err}), 400
        resume_filename = saved_name

    if not resume_filename:
        return (
            jsonify(
                {
                    "error": "Please upload a PDF resume (either here or in your profile) before applying."
                }
            ),
            400,
        )

    application = Application(
        job_id=job.id,
        seeker_id=user.id,
        resume=resume_filename,
        cover_note=cover_note,
        status="Applied",
    )
    db.session.add(application)
    try:
        db.session.flush()
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "You have already applied for this position."}), 409

    # Notify recruiter of new applicant
    db.session.add(
        Notification(
            user_id=job.recruiter_id,
            application_id=application.id,
            title="New Job Application",
            message=f"{user.name} applied for {job.title}.",
        )
    )
    db.session.commit()

    return jsonify(
        {
            "message": f"Application submitted for {job.title}!",
            "application": application.to_dict(include_job=True),
        }
    ), 201


@seeker_bp.route("/applications/<int:application_id>", methods=["DELETE"])
@role_required("job_seeker")
def withdraw_application(application_id: int):
    user = get_current_user()
    application = Application.query.get(application_id)
    if not application or application.seeker_id != user.id:
        return jsonify({"error": "Application not found."}), 404

    if application.status not in ("Applied", "Under Review"):
        return (
            jsonify(
                {
                    "error": "Only applications with status 'Applied' or 'Under Review' can be withdrawn."
                }
            ),
            400,
        )

    db.session.delete(application)
    db.session.commit()
    return jsonify({"message": "Application withdrawn successfully."}), 200
