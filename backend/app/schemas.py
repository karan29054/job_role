import re
from datetime import date
from decimal import Decimal, InvalidOperation
from urllib.parse import urlparse
from app.models import JOB_CATEGORIES, JOB_TYPES

EMAIL_RE = re.compile(r"^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$")
PHONE_RE = re.compile(r"^[0-9+\-\s()]{7,25}$")


def clean_str(value, max_len: int | None = None) -> str:
    if value is None:
        return ""
    text = str(value).strip()
    if max_len is not None:
        text = text[:max_len]
    return text


def is_valid_email(email: str) -> bool:
    return bool(email and len(email) <= 191 and EMAIL_RE.match(email))


def is_valid_url(url: str) -> bool:
    if not url:
        return True
    parsed = urlparse(url)
    return parsed.scheme in ("http", "https") and bool(parsed.netloc)


def is_valid_phone(phone: str) -> bool:
    if not phone:
        return True
    return bool(PHONE_RE.match(phone))


def parse_positive_decimal(value, field_name: str = "Salary") -> tuple[Decimal | None, str | None]:
    if value is None or str(value).strip() == "":
        return None, None
    try:
        dec = Decimal(str(value).strip())
    except InvalidOperation:
        return None, f"{field_name} must be a valid number."
    if dec < 0:
        return None, f"{field_name} cannot be negative."
    if dec > Decimal("99999999.99"):
        return None, f"{field_name} exceeds the maximum allowed value."
    return dec.quantize(Decimal("0.01")), None


def parse_date(value, field_name: str = "Deadline") -> tuple[date | None, str | None]:
    if value is None or str(value).strip() == "":
        return None, None
    try:
        return date.fromisoformat(str(value).strip()), None
    except ValueError:
        return None, f"{field_name} must use YYYY-MM-DD format."


def validate_job_payload(data: dict, require_all: bool = True) -> tuple[dict | None, str | None]:
    title = clean_str(data.get("title"), 150)
    company = clean_str(data.get("company"), 150)
    category = clean_str(data.get("category"), 80) or "Software Engineering"
    location = clean_str(data.get("location"), 120)
    job_type = clean_str(data.get("job_type"), 40) or "Full-time"
    description = clean_str(data.get("description"))
    requirements = clean_str(data.get("requirements"))

    if require_all or "title" in data:
        if len(title) < 3:
            return None, "Job title must be at least 3 characters long."
    if require_all or "company" in data:
        if len(company) < 2:
            return None, "Company name is required."
    if require_all or "location" in data:
        if len(location) < 2:
            return None, "Job location is required."
    if require_all or "description" in data:
        if len(description) < 20:
            return None, "Job description must be at least 20 characters long."
    if category not in JOB_CATEGORIES:
        return None, f"Invalid job category. Choose one of: {', '.join(JOB_CATEGORIES)}."
    if job_type not in JOB_TYPES:
        return None, f"Invalid job type. Choose one of: {', '.join(JOB_TYPES)}."

    salary, salary_err = parse_positive_decimal(data.get("salary"), "Salary")
    if salary_err:
        return None, salary_err

    deadline, date_err = parse_date(data.get("deadline"), "Application deadline")
    if date_err:
        return None, date_err

    result = {
        "title": title,
        "company": company,
        "category": category,
        "location": location,
        "job_type": job_type,
        "description": description,
        "requirements": requirements,
        "salary": salary,
        "deadline": deadline,
    }
    if "is_active" in data:
        result["is_active"] = bool(data.get("is_active"))
    return result, None
