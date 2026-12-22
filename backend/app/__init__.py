import os
from flask import Flask, jsonify
from sqlalchemy import text
from app.config import Config
from app.extensions import db, jwt, cors
from app.auth_utils import is_token_revoked


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    # Initialize extensions
    db.init_app(app)
    jwt.init_app(app)
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=True,
    )

    # JWT callbacks
    @jwt.token_in_blocklist_loader
    def check_if_token_revoked(_jwt_header, jwt_payload):
        return is_token_revoked(jwt_payload.get("jti", ""))

    @jwt.expired_token_loader
    def expired_token_callback(_jwt_header, _jwt_payload):
        return jsonify({"error": "Your session has expired. Please log in again."}), 401

    @jwt.invalid_token_loader
    def invalid_token_callback(_reason):
        return jsonify({"error": "Invalid authentication token."}), 401

    @jwt.unauthorized_loader
    def missing_token_callback(_reason):
        return jsonify({"error": "Authentication required. Please log in."}), 401

    @jwt.revoked_token_loader
    def revoked_token_callback(_jwt_header, _jwt_payload):
        return jsonify({"error": "This session has been logged out. Please log in again."}), 401

    # Security headers
    @app.after_request
    def add_security_headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "SAMEORIGIN"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response

    # Global error handlers
    @app.errorhandler(404)
    def not_found(_err):
        return jsonify({"error": "Resource not found."}), 404

    @app.errorhandler(405)
    def method_not_allowed(_err):
        return jsonify({"error": "HTTP method not allowed."}), 405

    @app.errorhandler(413)
    def payload_too_large(_err):
        return (
            jsonify(
                {
                    "error": f"File too large. Maximum upload size is {app.config['MAX_UPLOAD_MB']} MB."
                }
            ),
            413,
        )

    @app.errorhandler(500)
    def internal_error(_err):
        db.session.rollback()
        return jsonify({"error": "An unexpected server error occurred."}), 500

    # Register blueprints
    from app.routes.auth import auth_bp
    from app.routes.jobs import jobs_bp
    from app.routes.seeker import seeker_bp
    from app.routes.recruiter import recruiter_bp
    from app.routes.admin import admin_bp
    from app.routes.notifications import notifications_bp
    from app.routes.uploads import uploads_bp

    app.register_blueprint(auth_bp, url_prefix="/api/auth")
    app.register_blueprint(jobs_bp, url_prefix="/api/jobs")
    app.register_blueprint(seeker_bp, url_prefix="/api/seeker")
    app.register_blueprint(recruiter_bp, url_prefix="/api/recruiter")
    app.register_blueprint(admin_bp, url_prefix="/api/admin")
    app.register_blueprint(notifications_bp, url_prefix="/api/notifications")
    app.register_blueprint(uploads_bp, url_prefix="/api/uploads")

    @app.route("/api/health", methods=["GET"])
    def health():
        db_ok = True
        try:
            db.session.execute(text("SELECT 1"))
        except Exception:
            db_ok = False
        engine_name = db.engine.dialect.name
        return jsonify(
            {
                "status": "ok" if db_ok else "degraded",
                "service": "JobConnect API",
                "database": engine_name,
            }
        ), (200 if db_ok else 503)

    # Create tables if they don't exist yet
    with app.app_context():
        db.create_all()

    return app
