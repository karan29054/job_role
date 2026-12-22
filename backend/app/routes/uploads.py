import os
from flask import Blueprint, current_app, jsonify, request, send_from_directory
from flask_jwt_extended import jwt_required
from app.models import Application, Job, SeekerProfile
from app.auth_utils import get_current_user

uploads_bp = Blueprint("uploads", __name__)


@uploads_bp.route("/resumes/<path:filename>", methods=["GET"])
@jwt_required()
def get_resume(filename: str):
    user = get_current_user()
    if not user or not user.is_active:
        return jsonify({"error": "Unauthorized."}), 401

    safe_name = os.path.basename(filename)
    allowed = False

    if user.role == "admin":
        allowed = True
    elif user.role == "job_seeker":
        sp = SeekerProfile.query.filter_by(user_id=user.id, resume=safe_name).first()
        app_match = Application.query.filter_by(seeker_id=user.id, resume=safe_name).first()
        allowed = bool(sp or app_match)
    elif user.role == "recruiter":
        app_match = (
            Application.query.join(Job, Application.job_id == Job.id)
            .filter(Job.recruiter_id == user.id, Application.resume == safe_name)
            .first()
        )
        allowed = bool(app_match)

    if not allowed:
        return jsonify({"error": "You do not have permission to access this resume."}), 403

    upload_dir = current_app.config["UPLOAD_FOLDER"]
    full_path = os.path.join(upload_dir, safe_name)
    if not os.path.isfile(full_path):
        return jsonify({"error": "Resume file not found on server."}), 404

    as_attachment = request.args.get("download") == "1"
    return send_from_directory(
        upload_dir,
        safe_name,
        as_attachment=as_attachment,
        mimetype="application/pdf",
    )
