import os
import time
import uuid
import pytest
import requests

BASE_URL = os.environ.get("BASE_URL", "http://localhost:3000").rstrip("/")
LATENCY_BUDGET_MS = 500


def timed_request(method: str, path: str, **kwargs):
    start = time.perf_counter()
    response = requests.request(method, f"{BASE_URL}{path}", timeout=5, **kwargs)
    elapsed_ms = (time.perf_counter() - start) * 1000
    assert elapsed_ms < LATENCY_BUDGET_MS, (
        f"{method} {path} took {elapsed_ms:.1f}ms (exceeded {LATENCY_BUDGET_MS}ms budget)"
    )
    return response, elapsed_ms


def test_health_endpoint():
    res, _ = timed_request("GET", "/api/health")
    assert res.status_code == 200
    data = res.json()
    assert data["status"] == "healthy"
    assert data["service"] == "krazypulse-qa-workbench"
    assert isinstance(data["uptimeSeconds"], int)
    assert data["counts"]["testCases"] >= 16


def test_list_and_filter_records():
    res, _ = timed_request("GET", "/api/records")
    assert res.status_code == 200
    data = res.json()
    assert isinstance(data["records"], list)
    assert data["total"] == len(data["records"])

    filtered, _ = timed_request("GET", "/api/records", params={"status": "Verified"})
    assert filtered.status_code == 200
    for rec in filtered.json()["records"]:
        assert rec["status"] == "Verified"


def test_get_record_by_id_found_and_not_found():
    found, _ = timed_request("GET", "/api/records/REC-1001")
    assert found.status_code == 200
    assert found.json()["record"]["id"] == "REC-1001"

    missing, _ = timed_request("GET", "/api/records/REC-9999")
    assert missing.status_code == 404
    assert missing.json()["code"] == "ERR_RECORD_NOT_FOUND"


def test_validate_missing_required_returns_400():
    payload = {"username": "", "email": "", "ageOrQuantity": "", "amount": ""}
    res, _ = timed_request("POST", "/api/records/validate", json=payload)
    assert res.status_code == 400
    data = res.json()
    assert data["valid"] is False
    assert data["code"] == "ERR_MISSING_REQUIRED"
    assert len(data["fieldErrors"]) == 4


@pytest.mark.parametrize(
    "field_overrides,expected_code",
    [
        ({"username": "ab"}, "ERR_USERNAME_LENGTH"),
        ({"username": "bad user!"}, "ERR_USERNAME_FORMAT"),
        ({"email": "missing-tld@domain"}, "ERR_INVALID_EMAIL"),
        ({"ageOrQuantity": 0}, "ERR_BOUNDARY_RANGE"),
        ({"ageOrQuantity": 101}, "ERR_BOUNDARY_RANGE"),
        ({"amount": 0.0}, "ERR_AMOUNT_RANGE"),
        ({"amount": 10000.0}, "ERR_AMOUNT_RANGE"),
        ({"amount": 12.345}, "ERR_AMOUNT_PRECISION"),
        ({"promoCode": "bad-promo"}, "ERR_PROMO_FORMAT"),
    ],
)
def test_validate_boundary_and_format_returns_422(field_overrides, expected_code):
    base_payload = {
        "username": "pytest_valid_01",
        "email": "pytest@krazypulse.dev",
        "ageOrQuantity": 50,
        "amount": 199.95,
        "promoCode": "QA2026",
    }
    base_payload.update(field_overrides)
    res, _ = timed_request("POST", "/api/records/validate", json=base_payload)
    assert res.status_code == 422
    codes = [err["code"] for err in res.json()["fieldErrors"]]
    assert expected_code in codes


def test_create_record_201_and_duplicate_409_conflict():
    suffix = uuid.uuid4().hex[:8]
    payload = {
        "username": f"pytest_{suffix}",
        "email": f"pytest.{suffix}@krazypulse.dev",
        "ageOrQuantity": 1,
        "amount": 0.01,
        "promoCode": "MIN1",
    }

    created, _ = timed_request("POST", "/api/records", json=payload)
    assert created.status_code == 201
    record_id = created.json()["record"]["id"]

    duplicate, _ = timed_request("POST", "/api/records", json=payload)
    assert duplicate.status_code == 409
    assert duplicate.json()["code"] == "ERR_DUPLICATE_RECORD"

    # Cleanup
    deleted, _ = timed_request("DELETE", f"/api/records/{record_id}")
    assert deleted.status_code == 200


def test_defect_lifecycle_crud():
    new_defect = {
        "title": "PyTest automated defect probe",
        "severity": "Major",
        "priority": "P2",
        "module": "Form Validation",
        "stepsToReproduce": "1. Send malformed payload.",
        "expectedResult": "422 returned.",
        "actualResult": "Simulated regression check.",
        "reportedBy": "PyTest Runner",
    }
    created, _ = timed_request("POST", "/api/defects", json=new_defect)
    assert created.status_code == 201
    bug_id = created.json()["defect"]["id"]

    patched, _ = timed_request(
        "PATCH", f"/api/defects/{bug_id}", json={"status": "Resolved"}
    )
    assert patched.status_code == 200
    assert patched.json()["defect"]["status"] == "Resolved"

    removed, _ = timed_request("DELETE", f"/api/defects/{bug_id}")
    assert removed.status_code == 200
