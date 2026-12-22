from flask import Blueprint, jsonify
from app.extensions import db
from app.models import Notification
from app.auth_utils import get_current_user, role_required

notifications_bp = Blueprint("notifications", __name__)


@notifications_bp.route("", methods=["GET"])
@role_required()
def list_notifications():
    user = get_current_user()
    items = (
        Notification.query.filter_by(user_id=user.id)
        .order_by(Notification.created_at.desc())
        .limit(30)
        .all()
    )
    unread_count = Notification.query.filter_by(user_id=user.id, is_read=False).count()
    return jsonify(
        {
            "notifications": [n.to_dict() for n in items],
            "unread_count": unread_count,
        }
    ), 200


@notifications_bp.route("/<int:notif_id>/read", methods=["PUT"])
@role_required()
def mark_read(notif_id: int):
    user = get_current_user()
    notif = Notification.query.get(notif_id)
    if not notif or notif.user_id != user.id:
        return jsonify({"error": "Notification not found."}), 404

    notif.is_read = True
    db.session.commit()
    return jsonify({"message": "Notification marked as read.", "notification": notif.to_dict()}), 200


@notifications_bp.route("/read-all", methods=["PUT"])
@role_required()
def mark_all_read():
    user = get_current_user()
    Notification.query.filter_by(user_id=user.id, is_read=False).update({"is_read": True})
    db.session.commit()
    return jsonify({"message": "All notifications marked as read."}), 200


@notifications_bp.route("/<int:notif_id>", methods=["DELETE"])
@role_required()
def delete_notification(notif_id: int):
    user = get_current_user()
    notif = Notification.query.get(notif_id)
    if not notif or notif.user_id != user.id:
        return jsonify({"error": "Notification not found."}), 404

    db.session.delete(notif)
    db.session.commit()
    return jsonify({"message": "Notification deleted."}), 200
