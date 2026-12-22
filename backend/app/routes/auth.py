from flask import Blueprint, jsonify, request
from flask_jwt_extended import create_access_token, get_jwt, jwt_required
from app.extensions import db
from app.models import User, SeekerProfile, RecruiterProfile
from app.auth_utils import get_current_user, revoke_token
from app.schemas import clean_str, is_valid_email

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/register", methods=["POST"])
def register():
    data = request.get_json(silent=True) or {}
    name = clean_str(data.get("name"), 120)
    email = clean_str(data.get("email"), 191).lower()
    password = data.get("password") or ""
    role = clean_str(data.get("role"), 30).lower() or "job_seeker"
    company_name = clean_str(data.get("company_name"), 150)

    if len(name) < 2:
        return jsonify({"error": "Full name must be at least 2 characters."}), 400
    if not is_valid_email(email):
        return jsonify({"error": "Please enter a valid email address."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters long."}), 400
    if role not in ("job_seeker", "recruiter"):
        return jsonify({"error": "Invalid role. Select Job Seeker or Recruiter."}), 400
    if role == "recruiter" and len(company_name) < 2:
        return jsonify({"error": "Company name is required for recruiter accounts."}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists."}), 409

    user = User(name=name, email=email, role=role)
    user.set_password(password)
    db.session.add(user)
    db.session.flush()

    if role == "job_seeker":
        db.session.add(SeekerProfile(user_id=user.id))
    else:
        db.session.add(RecruiterProfile(user_id=user.id, company_name=company_name))

    db.session.commit()

    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={"role": user.role, "email": user.email},
    )
    return jsonify(
        {
            "message": "Account created successfully.",
            "access_token": access_token,
            "user": user.to_dict(include_profile=True),
        }
    ), 201


@auth_bp.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True) or {}
    email = clean_str(data.get("email"), 191).lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = User.query.filter_by(email=email).first()
    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid email or password."}), 401
    if not user.is_active:
        return jsonify({"error": "Your account has been deactivated. Contact an administrator."}), 403

    access_token = create_access_token(
        identity=str(user.id),
        additional_claims={"role": user.role, "email": user.email},
    )
    return jsonify(
        {
            "message": "Logged in successfully.",
            "access_token": access_token,
            "user": user.to_dict(include_profile=True),
        }
    ), 200


@auth_bp.route("/logout", methods=["POST"])
@jwt_required()
def logout():
    jti = get_jwt().get("jti")
    if jti:
        revoke_token(jti)
    return jsonify({"message": "Logged out successfully."}), 200


@auth_bp.route("/me", methods=["GET"])
@jwt_required()
def me():
    user = get_current_user()
    if not user:
        return jsonify({"error": "User not found."}), 404
    if not user.is_active:
        return jsonify({"error": "Your account has been deactivated."}), 403
    return jsonify({"user": user.to_dict(include_profile=True)}), 200
