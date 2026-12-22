import os
import threading
import uuid
from functools import wraps
from flask import current_app, jsonify
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from werkzeug.utils import secure_filename
from app.models import User

# In-memory revoked JTI store for server-side logout.
# Swap for Redis or a DB table in multi-worker production deployments.
_revoked_tokens = set()
_revoked_lock = threading.Lock()


def revoke_token(jti: str) -> None:
    with _revoked_lock:
        _revoked_tokens.add(jti)


def is_token_revoked(jti: str) -> bool:
    with _revoked_lock:
        return jti in _revoked_tokens


def get_current_user() -> User | None:
    identity = get_jwt_identity()
    if identity is None:
        return None
    try:
        user_id = int(identity)
    except (TypeError, ValueError):
        return None
    return User.query.get(user_id)


def role_required(*allowed_roles):
    """Decorator enforcing valid JWT, active user account, and role membership."""

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            user = get_current_user()
            if not user:
                return jsonify({"error": "User account not found."}), 401
            if not user.is_active:
                return jsonify({"error": "Your account has been deactivated. Contact support."}), 403
            if allowed_roles and user.role not in allowed_roles:
                return jsonify({"error": "You do not have permission to perform this action."}), 403
            return fn(*args, **kwargs)

        return wrapper

    return decorator


def save_resume_pdf(file_storage) -> tuple[str | None, str | None]:
    """Validate and save an uploaded PDF resume. Returns (filename, error_message)."""
    if not file_storage or not file_storage.filename:
        return None, "No resume file provided."

    original = secure_filename(file_storage.filename)
    if "." not in original:
        return None, "Resume must be a PDF file (.pdf)."

    ext = original.rsplit(".", 1)[1].lower()
    if ext not in current_app.config["ALLOWED_RESUME_EXTENSIONS"]:
        return None, "Only PDF files (.pdf) are accepted for resumes."

    # Validate PDF magic header bytes (%PDF-)
    header = file_storage.stream.read(5)
    file_storage.stream.seek(0)
    if header != b"%PDF-":
        return None, "Uploaded file is not a valid PDF document."

    # Check non-empty file
    file_storage.stream.seek(0, os.SEEK_END)
    size = file_storage.stream.tell()
    file_storage.stream.seek(0)
    if size == 0:
        return None, "Uploaded PDF file is empty."

    upload_dir = current_app.config["UPLOAD_FOLDER"]
    os.makedirs(upload_dir, exist_ok=True)

    stem = original.rsplit(".", 1)[0][:40] or "resume"
    unique_name = f"{stem}_{uuid.uuid4().hex[:12]}.pdf"
    save_path = os.path.join(upload_dir, unique_name)
    file_storage.save(save_path)
    return unique_name, None


def remove_resume_file(filename: str | None) -> None:
    if not filename:
        return
    safe_name = os.path.basename(filename)
    path = os.path.join(current_app.config["UPLOAD_FOLDER"], safe_name)
    if os.path.isfile(path):
        try:
            os.remove(path)
        except OSError:
            pass
