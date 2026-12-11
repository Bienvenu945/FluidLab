import json
from pathlib import Path
import sys

from fastapi.testclient import TestClient

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.main import app  # noqa: E402

client = TestClient(app)


def test_health_and_openapi_docs():
    health = client.get("/health")
    assert health.status_code == 200
    payload = health.json()
    assert payload["status"] == "ok"
    assert "FLUIDLAB" in payload["service"]

    docs = client.get("/docs")
    assert docs.status_code == 200
    schema = client.get("/openapi.json")
    assert schema.status_code == 200
    paths = schema.json()["paths"]
    assert "/api/courbe" in paths
    assert "/api/curves/pump-study" in paths
    assert "/api/curves/moody" in paths


def test_get_courbe_generic_types_and_domain_holes():
    res_sine = client.get("/api/courbe", params={"type": "sine", "xmin": 0, "xmax": 6.283185, "points": 50})
    assert res_sine.status_code == 200
    data = res_sine.json()
    assert len(data["x"]) == 50
    assert len(data["y"]) == 50
    assert abs(data["y"][0]) < 1e-6

    res_log = client.get("/api/courbe", params={"type": "logarithmic", "xmin": -2, "xmax": 5, "points": 40})
    assert res_log.status_code == 200
    log_data = res_log.json()
    assert len(log_data["x"]) == 40
    assert log_data["y"][0] is None
    assert log_data["y"][-1] is not None
    assert log_data["meta"]["domainHoles"] > 0

    res_rat = client.get("/api/courbe", params={"type": "rational", "xmin": -2, "xmax": 2, "points": 101, "pole": 0.0})
    assert res_rat.status_code == 200
    rat_data = res_rat.json()
    assert rat_data["y"][50] is None


def test_get_courbe_fluidlab_domain_aliases():
    for curve_type in ("moody", "hydraulic_profile", "pipe_head_loss", "venturi_calibration"):
        res = client.get("/api/courbe", params={"type": curve_type, "xmin": 2, "xmax": 20, "points": 25})
        assert res.status_code == 200
        body = res.json()
        assert len(body["x"]) >= 10
        assert len(body["y"]) >= 10


def test_validation_errors_on_bad_bounds_and_excessive_points():
    bad_bounds = client.get("/api/courbe", params={"type": "sine", "xmin": 10, "xmax": 5, "points": 50})
    assert bad_bounds.status_code == 422

    bad_type = client.get("/api/courbe", params={"type": "unknown_curve"})
    assert bad_type.status_code == 422

    too_many = client.get("/api/courbe", params={"type": "sine", "xmin": 0, "xmax": 1, "points": 50000})
    assert too_many.status_code == 422


def test_cors_headers_strict_allowlist():
    res = client.options(
        "/api/courbe",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == "http://localhost:5173"
    assert res.headers.get("access-control-allow-origin") != "*"


def test_json_never_contains_nan_or_infinity():
    res = client.post(
        "/api/curves/regression",
        json={"x_data": [0, 5, 10, 15, 20], "y_data": [45, 43, 39, 32, 22], "degree": 2, "n_points": 31},
    )
    assert res.status_code == 200
    raw = json.dumps(res.json(), allow_nan=False)
    assert "NaN" not in raw and "Infinity" not in raw
