import math
from typing import Any

import numpy as np
from scipy.optimize import brentq

from app.core.config import settings
from app.core.exceptions import CurveDomainError
from app.schemas.curve import (
    GenericCurveRequest,
    HydraulicProfileRequest,
    MoodyRequest,
    PipeSweepRequest,
    VenturiSweepRequest,
)
from app.utils.validation import sanitize_array, sanitize_float, sanitize_nested, validate_domain_bounds

DEFAULT_ROUGHNESS_BANDS: list[float] = [
    0.00001,
    0.00005,
    0.0001,
    0.0002,
    0.0005,
    0.001,
    0.002,
    0.005,
    0.01,
    0.02,
    0.05,
]

UNIVERSAL_GAS_CONSTANT_J_MOL_K = 8.314462618

GAS_PRESETS: dict[str, dict[str, Any]] = {
    "air": {"id": "air", "labelFr": "Air sec standard", "formula": "Air", "molarMassKgMol": 0.02897, "gamma": 1.4},
    "n2": {"id": "n2", "labelFr": "Azote industriel (N₂)", "formula": "N₂", "molarMassKgMol": 0.0280134, "gamma": 1.4},
    "co2": {"id": "co2", "labelFr": "Dioxyde de carbone (CO₂)", "formula": "CO₂", "molarMassKgMol": 0.04401, "gamma": 1.289},
    "ch4": {"id": "ch4", "labelFr": "Méthane / Gaz naturel (CH₄)", "formula": "CH₄", "molarMassKgMol": 0.016043, "gamma": 1.304},
    "he": {"id": "he", "labelFr": "Hélium (He)", "formula": "He", "molarMassKgMol": 0.0040026, "gamma": 1.667},
    "custom": {"id": "custom", "labelFr": "Gaz personnalisé (saisie libre)", "formula": "Gaz", "molarMassKgMol": 0.02897, "gamma": 1.4},
}


def flow_to_si(value: float, unit: str) -> float:
    if unit == "m3/h":
        return value / 3600.0
    if unit == "L/s":
        return value / 1000.0
    if unit == "L/min":
        return value / 60000.0
    if unit == "m3/s":
        return value
    return value / 3600.0


def flow_from_si(value_si: float, unit: str) -> float:
    if unit == "m3/h":
        return value_si * 3600.0
    if unit == "L/s":
        return value_si * 1000.0
    if unit == "L/min":
        return value_si * 60000.0
    if unit == "m3/s":
        return value_si
    return value_si * 3600.0


def solve_colebrook_scalar(re: float, relative_roughness: float) -> float:
    """Solve Darcy friction factor f via Poiseuille / SciPy brentq Colebrook-White."""
    if not math.isfinite(re) or re <= 0:
        return 0.0
    if re < 2300.0:
        return 64.0 / re

    eps_d = max(0.0, float(relative_roughness))

    def _colebrook(r_val: float) -> float:
        def residual(f_val: float) -> float:
            sq = math.sqrt(f_val)
            arg = eps_d / 3.7 + 2.51 / (r_val * sq)
            return 1.0 / sq + 2.0 * math.log10(max(1e-18, arg))

        return float(brentq(residual, 0.004, 0.2, xtol=1e-12, maxiter=100))

    if re <= 4000.0:
        f_lam = 64.0 / 2300.0
        f_turb = _colebrook(4000.0)
        alpha = (re - 2300.0) / 1700.0
        return f_lam + alpha * (f_turb - f_lam)

    return _colebrook(re)


def solve_colebrook_vector(re_arr: np.ndarray, relative_roughness: float) -> np.ndarray:
    """Evaluate friction factors over a Reynolds vector."""
    return np.array([solve_colebrook_scalar(float(r), relative_roughness) for r in re_arr], dtype=float)


def compute_generic_math_curve(req: GenericCurveRequest) -> dict[str, Any]:
    """Evaluate mathematical curve over [xmin, xmax] with explicit None for domain holes/poles."""
    validate_domain_bounds(req.xmin, req.xmax, req.points)
    x = np.linspace(req.xmin, req.xmax, req.points, dtype=float)
    y = np.full_like(x, np.nan, dtype=float)

    if req.type == "sine":
        y = req.offset + req.amplitude * np.sin(req.frequency * x + req.phase)
    elif req.type == "cosine":
        y = req.offset + req.amplitude * np.cos(req.frequency * x + req.phase)
    elif req.type == "exponential":
        arg = np.clip(req.frequency * x + req.phase, -700.0, 700.0)
        y = req.offset + req.amplitude * np.exp(arg)
    elif req.type == "logarithmic":
        valid = x > 0.0
        y[valid] = req.offset + req.amplitude * np.log(x[valid])
    elif req.type == "rational":
        denom = x - req.pole
        span = max(1e-9, req.xmax - req.xmin)
        tol = span / max(req.points * 2.0, 200.0)
        valid = np.abs(denom) > tol
        y[valid] = req.offset + req.amplitude / denom[valid]
        y[np.abs(y) > 1e8] = np.nan
    elif req.type == "gaussian":
        sigma = max(1e-6, abs(req.frequency))
        y = req.offset + req.amplitude * np.exp(-0.5 * ((x - req.phase) / sigma) ** 2)
    elif req.type == "damped_oscillation":
        y = req.offset + req.amplitude * np.exp(-req.damping * np.maximum(0.0, x)) * np.cos(
            req.frequency * x + req.phase
        )
    elif req.type == "polynomial":
        coeffs = req.coefficients or [0.0, 1.0]
        acc = np.zeros_like(x)
        for deg, c in enumerate(coeffs[: req.degree + 1]):
            acc = acc + float(c) * (x ** deg)
        y = acc

    x_list = sanitize_array(x)
    y_list = sanitize_array(y)
    null_count = sum(1 for v in y_list if v is None)

    return {
        "x": x_list,
        "y": y_list,
        "series": [
            {
                "id": f"curve_{req.type}",
                "name": req.type,
                "x": x_list,
                "y": y_list,
                "mode": "line",
            }
        ],
        "markers": [],
        "meta": {
            "type": req.type,
            "points": req.points,
            "xmin": req.xmin,
            "xmax": req.xmax,
            "domainHoles": null_count,
            "engine": "numpy",
        },
    }


def compute_moody_diagram(req: MoodyRequest) -> dict[str, Any]:
    """Generate Poiseuille laminar branch, ISO roughness bands, and optional active roughness curve."""
    if req.re_min >= req.re_max:
        raise CurveDomainError("re_min doit être strictement inférieur à re_max.")

    laminar_re = np.geomspace(max(100.0, min(req.re_min, 2100.0)), 2100.0, 18)
    laminar_f = 64.0 / laminar_re

    turb_min = max(4000.0, req.re_min)
    turb_max = max(turb_min * 1.1, req.re_max)
    re_grid = np.geomspace(turb_min, turb_max, req.n_points)

    bands = req.roughness_bands if req.roughness_bands else DEFAULT_ROUGHNESS_BANDS
    series: list[dict[str, Any]] = [
        {
            "id": "laminar_poiseuille",
            "name": "Laminaire (f = 64/Re)",
            "x": sanitize_array(laminar_re),
            "y": sanitize_array(laminar_f),
            "color": "#059669",
            "mode": "line",
            "stroke_width": 2.5,
        }
    ]

    for eps_d in bands:
        f_vals = solve_colebrook_vector(re_grid, float(eps_d))
        series.append(
            {
                "id": f"moody_band_{eps_d}",
                "name": f"ε/D = {eps_d:g}",
                "x": sanitize_array(re_grid),
                "y": sanitize_array(f_vals),
                "mode": "line",
                "stroke_width": 1.15,
            }
        )

    active_x: list[float | None] = sanitize_array(re_grid)
    active_y: list[float | None] = []
    if req.relative_roughness is not None:
        f_active = solve_colebrook_vector(re_grid, float(req.relative_roughness))
        active_y = sanitize_array(f_active)
        series.append(
            {
                "id": "active_roughness_curve",
                "name": f"Courbe active (ε/D = {req.relative_roughness:.5f})",
                "x": active_x,
                "y": active_y,
                "color": "#0284c7",
                "mode": "line",
                "stroke_width": 2.6,
            }
        )
    else:
        active_y = sanitize_array(solve_colebrook_vector(re_grid, 0.0005))

    return sanitize_nested(
        {
            "x": active_x,
            "y": active_y,
            "laminar": {"re": sanitize_array(laminar_re), "f": sanitize_array(laminar_f)},
            "re_grid": sanitize_array(re_grid),
            "bands": [
                {"eps_d": float(eps_d), "f": sanitize_array(solve_colebrook_vector(re_grid, float(eps_d)))}
                for eps_d in bands
            ],
            "active_roughness": req.relative_roughness,
            "active_f": active_y if req.relative_roughness is not None else None,
            "series": series,
            "markers": [],
            "meta": {
                "type": "moody",
                "method": "Poiseuille (Re < 2300) + SciPy brentq Colebrook-White (Re >= 4000)",
                "re_min": req.re_min,
                "re_max": req.re_max,
                "n_points": req.n_points,
            },
        }
    )


def compute_hydraulic_profile(req: HydraulicProfileRequest) -> dict[str, Any]:
    """Compute axial Hydraulic Grade Line (LP) and Total Energy Line (LCT) along 1D conduit."""
    g = req.gravity if req.gravity > 0 else settings.default_gravity
    rho = max(1e-6, req.density_kg_m3)
    mu = max(1e-9, req.viscosity_pa_s)
    d1 = max(1e-4, req.diameter_m)
    length_m = max(0.05, req.length_m)
    eps = max(0.0, req.roughness_m)
    q = max(0.0, req.flow_rate_m3_s)
    z1 = req.z_inlet_m
    z2 = req.z_outlet_m
    k_sing = max(0.0, req.k_singular)

    d2_default = (
        d1 * 0.55
        if req.geometry == "venturi"
        else d1 * 1.65
        if req.geometry == "sudden_expansion"
        else d1
    )
    d2 = max(1e-4, req.secondary_diameter_m if req.secondary_diameter_m is not None else d2_default)

    a1 = math.pi * d1 * d1 / 4.0
    v1 = q / a1
    re = (rho * v1 * d1) / mu
    f = solve_colebrook_scalar(re, eps / d1)

    dyn_head_1 = (v1 * v1) / (2.0 * g)
    hf_darcy = f * (length_m / d1) * dyn_head_1
    hs_singular = k_sing * dyn_head_1

    extra_loss = 0.0
    if req.geometry == "sudden_expansion" and d2 > d1:
        v_exp = q / (math.pi * d2 * d2 / 4.0)
        extra_loss = ((v1 - v_exp) ** 2) / (2.0 * g)
    elif req.geometry == "elbow90":
        extra_loss = 0.75 * dyn_head_1
    elif req.geometry == "sphere_obstacle":
        extra_loss = 0.45 * dyn_head_1

    total_loss = hf_darcy + hs_singular + extra_loss
    h_inlet_total = (req.p_inlet_kpa * 1000.0) / (rho * g) + z1 + dyn_head_1

    steps = req.n_points - 1
    s = np.linspace(0.0, 1.0, req.n_points, dtype=float)
    x_arr = s * length_m
    z_arr = z1 + (z2 - z1) * s

    if req.geometry == "venturi":
        gauss = np.exp(-(((s - 0.45) / 0.14) ** 2))
        local_d = d1 - (d1 - min(d2, d1 * 0.92)) * gauss
    elif req.geometry == "sudden_expansion":
        local_d = np.where(s < 0.38, d1, max(d2, d1 * 1.15))
    elif req.geometry == "sphere_obstacle":
        blockage = 0.16 * np.exp(-(((s - 0.45) / 0.08) ** 2))
        local_d = d1 * np.sqrt(np.maximum(0.35, 1.0 - blockage))
    else:
        local_d = np.full_like(s, d1)

    a_local = math.pi * (local_d ** 2) / 4.0
    v_local = q / a_local
    dyn_local = (v_local ** 2) / (2.0 * g)

    if req.geometry == "sudden_expansion":
        loss_fraction = np.where(s < 0.38, s * 0.4, 0.4 * 0.38 + (s - 0.38) * 1.15)
        loss_fraction = np.clip(loss_fraction, 0.0, 1.0)
    elif req.geometry in ("elbow90", "sphere_obstacle"):
        step_drop = np.where(s > 0.48, 1.0, 0.0)
        loss_fraction = np.clip(
            (hf_darcy * s + (hs_singular + extra_loss) * step_drop) / max(1e-9, total_loss),
            0.0,
            1.0,
        )
    else:
        loss_fraction = s

    total_energy_head = h_inlet_total - total_loss * loss_fraction
    piezometric_head = total_energy_head - dyn_local
    pressure_kpa = ((piezometric_head - z_arr) * rho * g) / 1000.0

    points = [
        {
            "xM": float(x_arr[i]),
            "localDiameterM": float(local_d[i]),
            "velocityMs": float(v_local[i]),
            "piezometricHeadM": float(piezometric_head[i]),
            "totalEnergyHeadM": float(total_energy_head[i]),
            "pressureKpa": float(pressure_kpa[i]),
        }
        for i in range(req.n_points)
    ]

    p15 = points[round(0.15 * steps)]
    p45 = points[round(0.45 * steps)]
    p85 = points[round(0.85 * steps)]

    labels_map = {
        "venturi": ["Amont (1)", "Col Venturi", "Aval (2)"],
        "sudden_expansion": ["Amont étroit", "Zone élargie", "Aval stabilisé"],
        "elbow90": ["Entrée coude", "Extrados 45°", "Sortie aval"],
        "sphere_obstacle": ["Amont sphère", "Sillage obstacle", "Aval rétabli"],
        "straight": ["Amont (0,15 L)", "Milieu (0,45 L)", "Aval (0,85 L)"],
    }

    return sanitize_nested(
        {
            "x": sanitize_array(x_arr),
            "y": sanitize_array(piezometric_head),
            "points": points,
            "piezometerHeadsM": [
                p15["piezometricHeadM"],
                p45["piezometricHeadM"],
                p85["piezometricHeadM"],
            ],
            "piezometerLabels": labels_map[req.geometry],
            "totalHeadLossM": float(total_loss),
            "deltaPressureKpa": float(points[0]["pressureKpa"] - points[-1]["pressureKpa"]),
            "throatVelocityMs": float(max(float(np.max(v_local)), v1)),
            "throatPressureKpa": float(np.min(pressure_kpa)),
            "reynolds": float(re),
            "frictionFactor": float(f),
            "meta": {"type": "hydraulic_profile", "geometry": req.geometry, "n_points": req.n_points},
        }
    )


def compute_pipe_sweep(req: PipeSweepRequest) -> dict[str, Any]:
    """Compute Darcy-Weisbach head-loss curve ΔH(Q) over a flow sweep."""
    d_m = max(1e-4, req.diameter_mm / 1000.0)
    area = math.pi * d_m * d_m / 4.0
    rel_rough = max(0.0, req.roughness_mm / 1000.0) / d_m
    q_ls = np.linspace(req.q_min_ls, req.q_max_ls, req.n_points, dtype=float)
    q_si = q_ls / 1000.0
    v = q_si / area
    re = (req.density_kg_m3 * v * d_m) / req.viscosity_pa_s
    f_vec = solve_colebrook_vector(re, rel_rough)
    dyn = (v ** 2) / (2.0 * req.gravity)
    dh = (f_vec * (req.length_m / d_m) + req.k_singular) * dyn

    return sanitize_nested(
        {
            "x": sanitize_array(q_ls),
            "y": sanitize_array(dh),
            "points": [{"x": float(q_ls[i]), "y": float(dh[i])} for i in range(req.n_points)],
            "meta": {"type": "pipe_head_loss", "n_points": req.n_points},
        }
    )


def compute_venturi_sweep(req: VenturiSweepRequest) -> dict[str, Any]:
    """Compute ISO 5167-4 Venturi differential pressure calibration curve Δp(Q)."""
    d1 = max(1e-4, req.d1_mm / 1000.0)
    d2 = max(1e-4, min(req.d2_mm, req.d1_mm - 1.0) / 1000.0)
    beta = d2 / d1
    a2 = math.pi * d2 * d2 / 4.0
    q_ls = np.linspace(req.q_min_ls, req.q_max_ls, req.n_points, dtype=float)
    q_si = q_ls / 1000.0
    dp_kpa = (req.density_kg_m3 * (1.0 - beta ** 4) * ((q_si / (req.cd * a2)) ** 2)) / 2000.0

    return sanitize_nested(
        {
            "x": sanitize_array(q_ls),
            "y": sanitize_array(dp_kpa),
            "points": [{"x": float(q_ls[i]), "y": float(dp_kpa[i])} for i in range(req.n_points)],
            "meta": {"type": "venturi_calibration", "beta": beta, "n_points": req.n_points},
        }
    )


# ============================================================================
# PUMP FAMILIES: GEAR, PISTON, AXIAL
# ============================================================================

def evaluate_gear_pump(spec: dict[str, Any], gravity: float = 9.81, n_points: int = 25) -> dict[str, Any]:
    warnings: list[str] = []
    cyl_si = max(1e-7, float(spec.get("displacementCm3PerRev", 25.0)) * 1e-6)
    rpm = max(10.0, float(spec.get("speedRpm", 1450.0)))
    dp_bar_spec = float(spec.get("deltaPressureBar", 80.0))
    dp_pa = max(0.0, dp_bar_spec * 1e5)
    rho = max(100.0, float(spec.get("fluidDensityKgM3", 870.0)))
    mu = max(1e-4, float(spec.get("fluidViscosityPaS", 0.045)))
    k_leak = max(0.0, float(spec.get("leakageGeomFactorE13", 2.0)) * 1e-13)
    eta_m = max(0.1, min(1.0, float(spec.get("mechanicalEfficiencyPercent", 90.0)) / 100.0))

    q_th_si = cyl_si * (rpm / 60.0)
    q_leak_raw = k_leak * (dp_pa / mu)
    q_leak_si = min(q_th_si, q_leak_raw)
    q_net_si = max(0.0, q_th_si - q_leak_si)
    eta_v = q_net_si / q_th_si if q_th_si > 0 else 0.0
    eta_global = eta_v * eta_m

    head_m = dp_pa / (rho * gravity)
    hyd_kw = (dp_pa * q_net_si) / 1000.0
    shaft_kw = (dp_pa * q_th_si) / (1000.0 * eta_m) if eta_m > 0 else 0.0
    omega = (2.0 * math.pi * rpm) / 60.0
    torque_nm = (shaft_kw * 1000.0) / omega if omega > 0 else 0.0

    if eta_v < 0.7:
        warnings.append(
            f"Glissement interne élevé (η_v = {eta_v * 100:.1f} %) : viscosité trop faible ({mu * 1000:.1f} mPa·s) ou ΔP excessive ({dp_bar_spec:.0f} bar)."
        )
    if q_leak_raw >= q_th_si:
        warnings.append(
            "Débit de fuite interne supérieur au débit théorique : perte de pompage à haute pression."
        )

    max_sweep_bar = max(120.0, dp_bar_spec * 1.4)
    p_bars = np.linspace(0.0, max_sweep_bar, n_points)
    p_pas = p_bars * 1e5
    q_ls = np.minimum(q_th_si, k_leak * (p_pas / mu))
    q_ns = np.maximum(0.0, q_th_si - q_ls)
    sweep = [
        {
            "deltaPBar": float(p_bars[i]),
            "qNetM3h": float(flow_from_si(float(q_ns[i]), "m3/h")),
            "qNetLMin": float(flow_from_si(float(q_ns[i]), "L/min")),
            "etaVolPct": float((q_ns[i] / q_th_si) * 100.0) if q_th_si > 0 else 0.0,
            "pAbsKw": float((p_pas[i] * q_th_si) / (1000.0 * eta_m)),
            "headM": float(p_pas[i] / (rho * gravity)),
        }
        for i in range(n_points)
    ]

    return sanitize_nested(
        {
            "x": [pt["deltaPBar"] for pt in sweep],
            "y": [pt["qNetLMin"] for pt in sweep],
            "displacementM3PerRev": cyl_si,
            "qTheoreticalSi": q_th_si,
            "qTheoreticalM3h": flow_from_si(q_th_si, "m3/h"),
            "qLeakageSi": q_leak_si,
            "qLeakageM3h": flow_from_si(q_leak_si, "m3/h"),
            "qNetSi": q_net_si,
            "qNetM3h": flow_from_si(q_net_si, "m3/h"),
            "qNetLMin": flow_from_si(q_net_si, "L/min"),
            "headM": head_m,
            "volumetricEfficiencyPercent": eta_v * 100.0,
            "globalEfficiencyPercent": eta_global * 100.0,
            "hydraulicPowerKw": hyd_kw,
            "shaftPowerKw": shaft_kw,
            "torqueNm": torque_nm,
            "omegaRadS": omega,
            "warnings": warnings,
            "pressureSweepCurve": sweep,
        }
    )


def evaluate_piston_pump(spec: dict[str, Any], gravity: float = 9.81, n_points: int = 73) -> dict[str, Any]:
    warnings: list[str] = []
    d_m = max(0.005, float(spec.get("pistonDiameterMm", 50.0)) / 1000.0)
    stroke_m = max(0.005, float(spec.get("strokeMm", 70.0)) / 1000.0)
    z = max(1, min(3, int(spec.get("cylinderCount", 3))))
    acting_mode = spec.get("actingMode", "single")
    k_effet = 2 if acting_mode == "double" else 1
    rpm = max(5.0, float(spec.get("speedRpm", 320.0)))
    eta_v = max(0.1, min(1.0, float(spec.get("volumetricEfficiencyPercent", 95.0)) / 100.0))
    eta_m = max(0.1, min(1.0, float(spec.get("mechanicalEfficiencyPercent", 88.0)) / 100.0))
    eta_global = eta_v * eta_m
    head_m = max(0.0, float(spec.get("dischargeHeadM", 65.0)))
    rho = max(100.0, float(spec.get("fluidDensityKgM3", 998.2)))

    area = math.pi * d_m * d_m / 4.0
    swept_vol = z * k_effet * area * stroke_m
    q_th_si = swept_vol * (rpm / 60.0)
    q_mean_si = q_th_si * eta_v
    q_mean_m3h = flow_from_si(q_mean_si, "m3/h")
    q_mean_lmin = flow_from_si(q_mean_si, "L/min")

    delta_p_pa = rho * gravity * head_m
    delta_p_bar = delta_p_pa / 1e5
    hyd_kw = (delta_p_pa * q_mean_si) / 1000.0
    shaft_kw = hyd_kw / eta_global if eta_global > 0 else 0.0
    omega = (2.0 * math.pi * rpm) / 60.0
    torque_nm = (shaft_kw * 1000.0) / omega if omega > 0 else 0.0

    rod_ratio = 0.24
    samples = max(12, n_points - 1)
    thetas = np.linspace(0.0, 2.0 * math.pi, samples + 1)
    raw_inst = np.zeros_like(thetas)
    for c in range(z):
        phi = thetas + (2.0 * math.pi * c) / z
        v1 = np.sin(phi) + (rod_ratio / 2.0) * np.sin(2.0 * phi)
        raw_inst += np.maximum(0.0, v1)
        if acting_mode == "double":
            v2 = np.sin(phi + math.pi) + (rod_ratio / 2.0) * np.sin(2.0 * (phi + math.pi))
            raw_inst += np.maximum(0.0, v2)

    avg_raw = float(np.mean(raw_inst[:-1]))
    norm = (q_mean_lmin / avg_raw) if avg_raw > 1e-9 else 0.0
    q_inst_lmin = raw_inst * norm

    waveform = [
        {
            "angleDeg": float((360.0 * i) / samples),
            "qInstantLMin": float(q_inst_lmin[i]),
            "qMeanLMin": float(q_mean_lmin),
        }
        for i in range(samples + 1)
    ]

    q_max_w = float(np.max(q_inst_lmin))
    q_min_w = float(np.min(q_inst_lmin))
    pulsation_pct = ((q_max_w - q_min_w) / q_mean_lmin) * 100.0 if q_mean_lmin > 0 else 0.0

    if z == 1 and acting_mode == "single":
        warnings.append(
            "Pompe monocylindre simple effet : forte pulsation de débit (~314 %). Prévoir un amortisseur de pulsations (accumulateur hydropneumatique) au refoulement."
        )
    if rpm > 650:
        warnings.append(
            f"Vitesse élevée pour une pompe à piston ({rpm} tr/min) : risque de retard de fermeture des clapets et cavitation d’inertie."
        )

    return sanitize_nested(
        {
            "x": [pt["angleDeg"] for pt in waveform],
            "y": [pt["qInstantLMin"] for pt in waveform],
            "sweptVolumePerRevM3": swept_vol,
            "qTheoreticalSi": q_th_si,
            "qMeanSi": q_mean_si,
            "qMeanM3h": q_mean_m3h,
            "qMeanLMin": q_mean_lmin,
            "deltaPPa": delta_p_pa,
            "deltaPBar": delta_p_bar,
            "globalEfficiencyPercent": eta_global * 100.0,
            "hydraulicPowerKw": hyd_kw,
            "shaftPowerKw": shaft_kw,
            "torqueNm": torque_nm,
            "pulsationIndexPercent": pulsation_pct,
            "kinematicWaveform": waveform,
            "warnings": warnings,
        }
    )


def evaluate_axial_pump(spec: dict[str, Any], gravity: float = 9.81, n_points: int = 30) -> dict[str, Any]:
    warnings: list[str] = []
    d_tip = max(0.08, float(spec.get("tipDiameterMm", 360.0)) / 1000.0)
    nu = max(0.25, min(0.7, float(spec.get("hubRatio", 0.42))))
    rpm = max(100.0, float(spec.get("speedRpm", 980.0)))
    beta_deg = max(10.0, min(38.0, float(spec.get("bladePitchDeg", 22.0))))
    eta_max = max(0.2, min(0.95, float(spec.get("maxEfficiencyPercent", 84.0)) / 100.0))
    rho = max(100.0, float(spec.get("fluidDensityKgM3", 998.2)))
    h_static = float(spec.get("networkStaticHeadM", 3.2))
    k_net = max(0.0, float(spec.get("networkQuadCoeffMPerM3h2", 0.000012)))

    d_mean = (d_tip * (1.0 + nu)) / 2.0
    omega = (2.0 * math.pi * rpm) / 60.0
    mean_tip_speed = omega * (d_mean / 2.0)
    annular_area = (math.pi * d_tip * d_tip / 4.0) * (1.0 - nu * nu)

    phi_des = 0.82 * math.tan(math.radians(beta_deg))
    bep_q_si = phi_des * mean_tip_speed * annular_area
    bep_q_m3h = flow_from_si(bep_q_si, "m3/h")

    bep_head_m = 0.34 * ((mean_tip_speed * mean_tip_speed) / gravity)
    shutoff_head_m = 2.25 * bep_head_m
    bep_hyd_kw = (rho * gravity * bep_q_si * bep_head_m) / 1000.0
    bep_shaft_kw = bep_hyd_kw / eta_max

    def eval_at_ratio(q_ratio: float) -> tuple[float, float, float]:
        h = max(0.0, bep_head_m * (2.25 - 1.05 * q_ratio - 0.2 * q_ratio * q_ratio))
        eta = eta_max * max(0.0, 2.0 * q_ratio - q_ratio * q_ratio)
        p_abs = (rho * gravity * bep_q_si * h) / (1000.0 * eta_max * max(0.25, 2.0 - q_ratio))
        return h, eta * 100.0, p_abs

    shutoff_power_kw = eval_at_ratio(0.0)[2]

    def net_head_at(q_m3h: float) -> float:
        return h_static + k_net * q_m3h * q_m3h

    def diff_at_ratio(qr: float) -> float:
        return eval_at_ratio(qr)[0] - net_head_at(qr * bep_q_m3h)

    found = False
    op_qr = 1.0
    scan_qrs = np.linspace(0.0, 1.45, 146)
    prev_qr = float(scan_qrs[0])
    prev_d = diff_at_ratio(prev_qr)
    for qr in scan_qrs[1:]:
        d = diff_at_ratio(float(qr))
        if prev_d >= 0.0 and d <= 0.0:
            op_qr = float(brentq(diff_at_ratio, prev_qr, float(qr), xtol=1e-8))
            found = True
            break
        prev_qr = float(qr)
        prev_d = d

    op_h, op_eta, op_pabs = eval_at_ratio(op_qr)
    op_q_m3h = op_qr * bep_q_m3h
    op_q_si = flow_to_si(op_q_m3h, "m3/h")
    op_hyd_kw = (rho * gravity * op_q_si * op_h) / 1000.0
    op_torque = (op_pabs * 1000.0) / omega if omega > 0 else 0.0

    if not found:
        warnings.append(
            "Aucune intersection sur la plage nominale [0 ; 1,45·Q_BEP] : vérifiez H_g ou le calage des pales."
        )
    if op_qr < 0.65:
        warnings.append(
            f"Débit réduit (Q/Q_BEP = {op_qr * 100:.0f} %) : surcharge mécanique typique des pompes hélices (P_arbre = {op_pabs:.1f} kW vs {bep_shaft_kw:.1f} kW au BEP) et risque de pompage."
        )

    qr_grid = np.linspace(0.0, 1.45, n_points)
    curve_points = []
    for qr in qr_grid:
        q_m3h = float(qr) * bep_q_m3h
        h, eta_p, p_abs = eval_at_ratio(float(qr))
        curve_points.append(
            {
                "qM3h": q_m3h,
                "headM": h,
                "netHeadM": net_head_at(q_m3h),
                "etaPercent": eta_p,
                "shaftPowerKw": p_abs,
            }
        )

    return sanitize_nested(
        {
            "x": [pt["qM3h"] for pt in curve_points],
            "y": [pt["headM"] for pt in curve_points],
            "annularAreaM2": annular_area,
            "meanTipSpeedMs": mean_tip_speed,
            "bepQSi": bep_q_si,
            "bepQM3h": bep_q_m3h,
            "bepHeadM": bep_head_m,
            "bepShaftPowerKw": bep_shaft_kw,
            "shutoffHeadM": shutoff_head_m,
            "shutoffPowerKw": shutoff_power_kw,
            "operatingPoint": {
                "found": found,
                "qM3h": op_q_m3h if found else 0.0,
                "qSi": op_q_si if found else 0.0,
                "headM": op_h if found else 0.0,
                "etaPercent": op_eta if found else 0.0,
                "hydraulicPowerKw": op_hyd_kw if found else 0.0,
                "shaftPowerKw": op_pabs if found else 0.0,
                "torqueNm": op_torque if found else 0.0,
            },
            "curvePoints": curve_points,
            "warnings": warnings,
        }
    )


# ============================================================================
# TURBINES: PELTON, FRANCIS, KAPLAN
# ============================================================================

def evaluate_pelton_turbine(spec: dict[str, Any], gravity: float = 9.81) -> dict[str, Any]:
    warnings: list[str] = []
    rho = max(100.0, float(spec.get("fluidDensityKgM3", 998.2)))
    hn = max(1.0, float(spec.get("headNetM", 340.0)))
    conduit_loss = max(0.0, float(spec.get("conduitLossM", 0.0)))
    gross_head = hn + conduit_loss
    d = max(0.1, float(spec.get("wheelDiameterMm", 1400.0)) / 1000.0)
    d_max = max(0.005, float(spec.get("nozzleMaxDiameterMm", 120.0)) / 1000.0)
    n_jets = max(1, min(6, round(float(spec.get("jetCount", 2)))))
    open_frac = max(0.02, min(1.0, float(spec.get("needleOpeningPercent", 80.0)) / 100.0))
    def_frac = max(0.0, min(1.0, float(spec.get("deflectorCutPercent", 0.0)) / 100.0))
    rpm = max(10.0, float(spec.get("speedRpm", 500.0)))
    cv = max(0.85, min(1.0, float(spec.get("nozzleVelocityCoeffCv", 0.985))))
    beta2_deg_raw = float(spec.get("bucketExitAngleDeg", 173.0))
    clamped_beta2 = max(130.0, min(176.0, beta2_deg_raw))
    beta2_rad = math.radians(clamped_beta2)
    psi = max(0.7, min(1.0, float(spec.get("bucketFrictionCoeff", 0.92))))
    eta_m = max(0.7, min(0.995, float(spec.get("mechanicalEfficiencyPercent", 98.0)) / 100.0))

    def compute_at(op_frac: float, rpm_val: float, def_cut_frac: float) -> dict[str, float]:
        c1 = cv * math.sqrt(2.0 * gravity * hn)
        area_max = n_jets * (math.pi * d_max * d_max / 4.0)
        q_max = area_max * c1
        q = q_max * op_frac
        u = (math.pi * d * rpm_val) / 60.0
        w1 = c1 - u
        w2 = psi * w1
        cu1 = c1
        cu2 = u + w2 * math.cos(beta2_rad)
        euler_head = max(0.0, (u * (cu1 - cu2)) / gravity)
        p_hyd_kw = (rho * gravity * q * hn) / 1000.0
        nozzle_quality = 1.0 - 0.14 * ((1.0 - op_frac) ** 2)
        p_euler_kw = ((rho * gravity * q * euler_head) / 1000.0) * nozzle_quality * (1.0 - def_cut_frac)
        hyd_loss_kw = max(0.0, p_hyd_kw - p_euler_kw)
        mech_loss_kw = p_euler_kw * (1.0 - eta_m)
        p_shaft_kw = max(0.0, p_euler_kw - mech_loss_kw)
        eta_pct = (p_shaft_kw / p_hyd_kw) * 100.0 if p_hyd_kw > 0 else 0.0
        return {
            "c1": c1, "u": u, "w1": w1, "w2": w2, "cu1": cu1, "cu2": cu2,
            "q": q, "qMax": q_max, "eulerHead": euler_head,
            "pHydKw": p_hyd_kw, "pEulerKw": p_euler_kw, "hydLossKw": hyd_loss_kw,
            "mechLossKw": mech_loss_kw, "pShaftKw": p_shaft_kw, "etaPct": eta_pct,
        }

    cur = compute_at(open_frac, rpm, def_frac)
    omega = (2.0 * math.pi * rpm) / 60.0
    torque_nm = (cur["pShaftKw"] * 1000.0) / omega if omega > 0 else 0.0
    nq = (rpm * math.sqrt(cur["q"])) / (hn ** 0.75)
    ns = (rpm * math.sqrt(max(0.0, cur["pShaftKw"]))) / (hn ** 1.25)
    runaway = (60.0 * 0.92 * cur["c1"]) / (math.pi * d)

    d_eff_mm = float(spec.get("nozzleMaxDiameterMm", 120.0)) * math.sqrt(open_frac)
    w_j_nom = float(spec.get("wheelDiameterMm", 1400.0)) / max(1.0, float(spec.get("nozzleMaxDiameterMm", 120.0)))
    w_j_act = float(spec.get("wheelDiameterMm", 1400.0)) / max(1.0, d_eff_mm)
    cm2 = cur["w2"] * math.sin(beta2_rad)
    c2 = math.hypot(cur["cu2"], cm2)
    spec_work = 0.5 * (cur["c1"] ** 2 - c2 ** 2)

    phi = cur["u"] / cur["c1"] if cur["c1"] > 0 else 0.0
    if phi < 0.35 or phi > 0.58:
        warnings.append(
            f"Rapport périphérique U/v₃ = {phi:.2f} éloigné de l’optimum théorique 0,50 ([0,44 ; 0,50]) : ajustez n ou le diamètre D."
        )
    if w_j_nom < 9:
        warnings.append(
            f"Rapport critique D/d = {w_j_nom:.1f} < 9 (Grévesse, p. 185) : risque d’interférence du jet sur les augets ; augmentez D ou envisagez une turbine Turgo (D/d ≥ 4)."
        )
    if n_jets > 2:
        warnings.append(
            f"Configuration à {n_jets} jets : arbre vertical requis pour éviter l’interférence des jets retombants (Grévesse, pp. 167–168 : ≤ 2 jets à axe horizontal, jusqu’à 4 jets à 90° à axe vertical)."
        )
    if float(spec.get("deflectorCutPercent", 0.0)) > 5:
        warnings.append(
            f"Déflecteur (étrier-écran) engagé à {float(spec.get('deflectorCutPercent', 0.0)):.0f} % : déviation du jet hors augets pendant la fermeture lente de l’aiguille (protection anti-coup de bélier, Grévesse p. 166)."
        )

    efficiency_curve = []
    for o_pct in np.linspace(5.0, 100.0, 20):
        m = compute_at(float(o_pct) / 100.0, rpm, def_frac)
        efficiency_curve.append(
            {
                "openingPct": float(o_pct),
                "qM3s": m["q"],
                "shaftPowerKw": m["pShaftKw"],
                "efficiencyPercent": m["etaPct"],
            }
        )

    x_values = [float(cur["qMax"] * (0.1 + (0.9 * i) / 12.0)) for i in range(13)]
    n_opt = (60.0 * 0.48 * cur["c1"]) / (math.pi * d)
    y_values = [float(n_opt * (0.55 + (0.9 * j) / 10.0)) for j in range(11)]
    z_grid = [
        [round(compute_at(q_col / cur["qMax"] if cur["qMax"] > 0 else 0.5, n_row, 0.0)["etaPct"], 2) for q_col in x_values]
        for n_row in y_values
    ]

    eta_h = (cur["pEulerKw"] / cur["pHydKw"]) * 100.0 if cur["pHydKw"] > 0 else 0.0
    p_gross_kw = (rho * gravity * cur["q"] * gross_head) / 1000.0
    eta_inst = (cur["pShaftKw"] / p_gross_kw) * 100.0 if p_gross_kw > 0 else cur["etaPct"]
    useful_head_m = (hn * cur["etaPct"]) / 100.0

    return sanitize_nested(
        {
            "x": [pt["qM3s"] for pt in efficiency_curve],
            "y": [pt["efficiencyPercent"] for pt in efficiency_curve],
            "type": "pelton",
            "qM3s": cur["q"],
            "qMaxM3s": cur["qMax"],
            "headNetM": hn,
            "conduitLossM": conduit_loss,
            "grossHeadM": gross_head,
            "usefulHeadM": useful_head_m,
            "speedRpm": rpm,
            "runawaySpeedRpm": runaway,
            "hydraulicPowerGrossKw": p_gross_kw,
            "hydraulicPowerKw": cur["pHydKw"],
            "eulerPowerKw": cur["pEulerKw"],
            "hydraulicLossesKw": cur["hydLossKw"],
            "mechanicalLossesKw": cur["mechLossKw"],
            "totalLossesKw": cur["hydLossKw"] + cur["mechLossKw"],
            "shaftPowerKw": cur["pShaftKw"],
            "hydraulicEfficiencyPercent": eta_h,
            "mechanicalEfficiencyPercent": eta_m * 100.0,
            "efficiencyPercent": cur["etaPct"],
            "installEfficiencyPercent": eta_inst,
            "torqueNm": torque_nm,
            "nqMetric": nq,
            "nsKwMetric": ns,
            "thomaSigmaPlant": 0.0,
            "thomaSigmaCritical": 0.0,
            "cavitationSafe": True,
            "eulerHeadM": cur["eulerHead"],
            "triangle": {
                "u1Ms": cur["u"],
                "c1Ms": cur["c1"],
                "w1Ms": abs(cur["w1"]),
                "cu1Ms": cur["cu1"],
                "cm1Ms": 0.0,
                "alpha1Deg": 0.0,
                "u2Ms": cur["u"],
                "c2Ms": c2,
                "w2Ms": abs(cur["w2"]),
                "cu2Ms": cur["cu2"],
                "cm2Ms": cm2,
                "beta2Deg": beta2_deg_raw,
            },
            "efficiencyCurve": efficiency_curve,
            "hillGrid": {"xValues": x_values, "yValues": y_values, "zGrid": z_grid},
            "peltonDetails": {
                "wheelToJetNominalRatio": w_j_nom,
                "wheelToJetActiveRatio": w_j_act,
                "jetDiameterMm": d_eff_mm,
                "jetSectionCm2": (cur["q"] / max(0.1, cur["c1"])) * 1e4,
                "devAngleAlphaDeg": 180.0 - clamped_beta2,
                "uOptMs": cur["c1"] / 2.0,
                "specificWorkJKg": spec_work,
                "bucketDimsMm": {"M": 3.0 * d_eff_mm, "N": 2.5 * d_eff_mm, "P": d_eff_mm},
            },
            "warnings": warnings,
        }
    )


def evaluate_francis_turbine(spec: dict[str, Any], gravity: float = 9.81) -> dict[str, Any]:
    warnings: list[str] = []
    rho = max(100.0, float(spec.get("fluidDensityKgM3", 998.2)))
    hn = max(2.0, float(spec.get("headNetM", 85.0)))
    conduit_loss = max(0.0, float(spec.get("conduitLossM", 0.0)))
    gross_head = hn + conduit_loss
    d1 = max(0.15, float(spec.get("runnerInletDiameterMm", 1450.0)) / 1000.0)
    r2_ratio = max(0.55, min(1.0, float(spec.get("runnerOutletRatio", 0.78))))
    b0_ratio = max(0.1, min(0.45, float(spec.get("distributorHeightRatio", 0.24))))
    b0 = d1 * b0_ratio
    open_pct = max(15.0, min(100.0, float(spec.get("guideVaneOpeningPercent", 82.0))))
    rpm = max(30.0, float(spec.get("speedRpm", 375.0)))
    eta_m = max(0.75, min(0.995, float(spec.get("mechanicalEfficiencyPercent", 98.0)) / 100.0))
    suction_h = float(spec.get("suctionHeightM", 1.5))
    area_ratio_s3s2 = max(1.0, min(4.0, float(spec.get("draftTubeAreaRatio", 1.5))))
    p_atm = float(spec.get("pAtmKpa", 101.325))
    pv = float(spec.get("vaporPressureKpa", 2.34))

    nominal_open_frac = 0.82

    def compute_at(op_pct: float, rpm_val: float) -> dict[str, float]:
        op_frac = max(0.15, min(1.0, op_pct / 100.0))
        alpha1_deg = 7.0 + 27.0 * op_frac
        alpha1_rad = math.radians(alpha1_deg)
        u1 = (math.pi * d1 * rpm_val) / 60.0
        u2 = u1 * r2_ratio
        c_jet_ref = math.sqrt(2.0 * gravity * hn)
        cm1 = 0.28 * c_jet_ref * (op_frac / nominal_open_frac) * math.sin(alpha1_rad) * 2.1
        cu1 = cm1 / math.tan(alpha1_rad)
        c1 = math.hypot(cm1, cu1)
        w1 = math.hypot(cm1, cu1 - u1)
        q_max = math.pi * d1 * b0 * (0.28 * c_jet_ref * (1.0 / nominal_open_frac) * math.sin(math.radians(34.0)) * 2.1)
        q = math.pi * d1 * b0 * cm1

        cm2 = cm1 * (1.0 / max(0.4, r2_ratio * r2_ratio)) * 0.72
        u_opt = 0.68 * c_jet_ref
        cu2 = (u1 - u_opt) * 0.45 + (op_frac - nominal_open_frac) * 0.55 * u2
        c2 = math.hypot(cm2, cu2)
        w2 = math.hypot(cm2, cu2 - u2)
        euler_head = min(hn * 0.97, max(0.0, (u1 * cu1 - u2 * cu2) / gravity))

        off_op = 0.36 * ((op_frac - nominal_open_frac) ** 2)
        off_spd = 0.45 * (((u1 - u_opt) / max(1.0, u_opt)) ** 2)
        eta_hyd = max(0.25, 1.0 - 0.065 - off_op - off_spd)
        p_hyd_kw = (rho * gravity * q * hn) / 1000.0
        p_euler_kw = p_hyd_kw * eta_hyd
        hyd_loss_kw = max(0.0, p_hyd_kw - p_euler_kw)
        mech_loss_kw = p_euler_kw * (1.0 - eta_m)
        p_shaft_kw = max(0.0, p_euler_kw - mech_loss_kw)
        eta_pct = (p_shaft_kw / p_hyd_kw) * 100.0 if p_hyd_kw > 0 else 0.0
        return {
            "alpha1Deg": alpha1_deg, "u1": u1, "c1": c1, "w1": w1, "cu1": cu1, "cm1": cm1,
            "u2": u2, "c2": c2, "w2": w2, "cu2": cu2, "cm2": cm2, "q": q, "qMax": q_max,
            "eulerHead": euler_head, "etaHyd": eta_hyd, "pHydKw": p_hyd_kw, "pEulerKw": p_euler_kw,
            "hydLossKw": hyd_loss_kw, "mechLossKw": mech_loss_kw, "pShaftKw": p_shaft_kw, "etaPct": eta_pct,
        }

    cur = compute_at(open_pct, rpm)
    omega = (2.0 * math.pi * rpm) / 60.0
    torque_nm = (cur["pShaftKw"] * 1000.0) / omega if omega > 0 else 0.0
    nq = (rpm * math.sqrt(cur["q"])) / (hn ** 0.75)
    ns = (rpm * math.sqrt(max(0.0, cur["pShaftKw"]))) / (hn ** 1.25)

    baro_head = ((p_atm - pv) * 1000.0) / (rho * gravity)
    sigma_plant = (baro_head - suction_h) / hn
    sigma_crit = 0.035 + 0.0011 * (max(10.0, nq) ** 1.4)
    cav_safe = sigma_plant >= sigma_crit

    v2 = max(0.0, cur["c2"])
    v3 = v2 / area_ratio_s3s2
    exit_loss_jkg = 0.5 * v3 * v3
    recovery_jkg = gravity * suction_h + 0.5 * (v2 * v2 - v3 * v3)
    dp_over_rho = 0.5 * v2 * v2 + gravity * suction_h - exit_loss_jkg
    suction_dep_kpa = (rho * dp_over_rho) / 1000.0
    runner_exit_p_kpa = max(0.5, p_atm - suction_dep_kpa)
    draft_recovery_kw = (rho * cur["q"] * recovery_jkg) / 1000.0
    runaway = rpm * (1.72 + min(0.45, nq / 260.0))

    if not cav_safe:
        warnings.append(
            f"Risque de cavitation à l’aspirateur-diffuseur (σ_inst = {sigma_plant:.3f} < σ_crit = {sigma_crit:.3f}, p₂ ≈ {runner_exit_p_kpa:.1f} kPa) : abaissez la cote H_AV sous le bief aval."
        )
    if open_pct < 40.0:
        warnings.append(
            f"Charge partielle ({open_pct:.0f} %) : précession de torche dans le diffuseur et chute du rendement."
        )

    efficiency_curve = []
    for o_pct in np.linspace(15.0, 100.0, 18):
        m = compute_at(float(o_pct), rpm)
        efficiency_curve.append(
            {
                "openingPct": float(o_pct),
                "qM3s": m["q"],
                "shaftPowerKw": m["pShaftKw"],
                "efficiencyPercent": m["etaPct"],
            }
        )

    x_values = [float(cur["qMax"] * (0.2 + (0.8 * i) / 12.0)) for i in range(13)]
    n_design = (60.0 * 0.68 * math.sqrt(2.0 * gravity * hn)) / (math.pi * d1)
    y_values = [float(n_design * (0.65 + (0.7 * j) / 10.0)) for j in range(11)]
    z_grid = [
        [
            round(compute_at(max(15.0, min(100.0, (q_col / max(1e-6, cur["qMax"])) * 100.0)), n_row)["etaPct"], 2)
            for q_col in x_values
        ]
        for n_row in y_values
    ]

    p_gross_kw = (rho * gravity * cur["q"] * gross_head) / 1000.0
    eta_inst = (cur["pShaftKw"] / p_gross_kw) * 100.0 if p_gross_kw > 0 else cur["etaPct"]
    useful_head_m = (hn * cur["etaPct"]) / 100.0

    return sanitize_nested(
        {
            "x": [pt["qM3s"] for pt in efficiency_curve],
            "y": [pt["efficiencyPercent"] for pt in efficiency_curve],
            "type": "francis",
            "qM3s": cur["q"],
            "qMaxM3s": cur["qMax"],
            "headNetM": hn,
            "conduitLossM": conduit_loss,
            "grossHeadM": gross_head,
            "usefulHeadM": useful_head_m,
            "speedRpm": rpm,
            "runawaySpeedRpm": runaway,
            "hydraulicPowerGrossKw": p_gross_kw,
            "hydraulicPowerKw": cur["pHydKw"],
            "eulerPowerKw": cur["pEulerKw"],
            "hydraulicLossesKw": cur["hydLossKw"],
            "mechanicalLossesKw": cur["mechLossKw"],
            "totalLossesKw": cur["hydLossKw"] + cur["mechLossKw"],
            "shaftPowerKw": cur["pShaftKw"],
            "hydraulicEfficiencyPercent": cur["etaHyd"] * 100.0,
            "mechanicalEfficiencyPercent": eta_m * 100.0,
            "efficiencyPercent": cur["etaPct"],
            "installEfficiencyPercent": eta_inst,
            "torqueNm": torque_nm,
            "nqMetric": nq,
            "nsKwMetric": ns,
            "thomaSigmaPlant": sigma_plant,
            "thomaSigmaCritical": sigma_crit,
            "cavitationSafe": cav_safe,
            "eulerHeadM": cur["eulerHead"],
            "triangle": {
                "u1Ms": cur["u1"], "c1Ms": cur["c1"], "w1Ms": cur["w1"],
                "cu1Ms": cur["cu1"], "cm1Ms": cur["cm1"], "alpha1Deg": cur["alpha1Deg"],
                "u2Ms": cur["u2"], "c2Ms": cur["c2"], "w2Ms": cur["w2"],
                "cu2Ms": cur["cu2"], "cm2Ms": cur["cm2"],
                "beta2Deg": math.degrees(math.atan2(cur["cm2"], max(0.05, cur["u2"] - cur["cu2"]))),
            },
            "efficiencyCurve": efficiency_curve,
            "hillGrid": {"xValues": x_values, "yValues": y_values, "zGrid": z_grid},
            "francisDetails": {
                "draftTubeAreaRatio": area_ratio_s3s2,
                "diffuserExitVelMs": v3,
                "draftTubeRecoveryJKg": recovery_jkg,
                "draftTubeRecoveryKw": draft_recovery_kw,
                "suctionDepressionKpa": suction_dep_kpa,
                "runnerExitAbsPressureKpa": runner_exit_p_kpa,
            },
            "warnings": warnings,
        }
    )


def evaluate_kaplan_turbine(spec: dict[str, Any], gravity: float = 9.81) -> dict[str, Any]:
    warnings: list[str] = []
    rho = max(100.0, float(spec.get("fluidDensityKgM3", 998.2)))
    hn = max(1.5, float(spec.get("headNetM", 16.0)))
    conduit_loss = max(0.0, float(spec.get("conduitLossM", 0.0)))
    gross_head = hn + conduit_loss
    d_ext = max(0.2, float(spec.get("runnerDiameterMm", 2400.0)) / 1000.0)
    nu = max(0.3, min(0.6, float(spec.get("hubRatio", 0.42))))
    d_mean = (d_ext * (1.0 + nu)) / 2.0
    annular_area = (math.pi * d_ext * d_ext / 4.0) * (1.0 - nu * nu)
    open_pct = max(15.0, min(100.0, float(spec.get("guideVaneOpeningPercent", 78.0))))
    pitch_deg = float(spec.get("bladePitchDeg", 24.0))
    conjugate = bool(spec.get("conjugateCamEnabled", True))
    rpm = max(30.0, float(spec.get("speedRpm", 187.5)))
    eta_m = max(0.75, min(0.995, float(spec.get("mechanicalEfficiencyPercent", 98.0)) / 100.0))
    suction_h = float(spec.get("suctionHeightM", -1.2))
    p_atm = float(spec.get("pAtmKpa", 101.325))
    pv = float(spec.get("vaporPressureKpa", 2.34))

    def compute_at(op_pct: float, rpm_val: float, pitch_val: float, conj: bool) -> dict[str, float]:
        op_frac = max(0.15, min(1.0, op_pct / 100.0))
        opt_pitch = 8.0 + 24.0 * op_frac
        eff_pitch = opt_pitch if conj else pitch_val
        pitch_rad = math.radians(eff_pitch)

        u_mean = (math.pi * d_mean * rpm_val) / 60.0
        c_ref = math.sqrt(2.0 * gravity * hn)
        q_max = annular_area * 0.56 * c_ref
        q = q_max * (0.65 * op_frac + 0.35 * (eff_pitch / 32.0))
        cm = q / annular_area if annular_area > 0 else 0.0

        alpha1_deg = 18.0 + 38.0 * op_frac
        alpha1_rad = math.radians(alpha1_deg)
        cu1 = cm / math.tan(alpha1_rad)
        c1 = math.hypot(cm, cu1)
        w1 = math.hypot(cm, cu1 - u_mean)

        ideal_tan = cm / u_mean if u_mean > 0 else 0.4
        pitch_mismatch = math.tan(pitch_rad) - ideal_tan * 1.15
        cu2 = u_mean * pitch_mismatch * 0.45
        c2 = math.hypot(cm, cu2)
        w2 = math.hypot(cm, u_mean - cu2)
        euler_head = min(hn * 0.96, max(0.0, (u_mean * (cu1 - cu2)) / gravity))

        speed_opt = 1.35 * c_ref
        off_speed = 0.32 * (((u_mean - speed_opt) / max(1.0, speed_opt)) ** 2)
        mismatch = (
            0.04 * ((op_frac - 0.72) ** 2)
            if conj
            else (0.75 * ((eff_pitch - opt_pitch) ** 2)) / 400.0
        )
        eta_hyd = max(0.28, 0.945 - off_speed - mismatch)
        p_hyd_kw = (rho * gravity * q * hn) / 1000.0
        p_euler_kw = p_hyd_kw * eta_hyd
        hyd_loss_kw = max(0.0, p_hyd_kw - p_euler_kw)
        mech_loss_kw = p_euler_kw * (1.0 - eta_m)
        p_shaft_kw = max(0.0, p_euler_kw - mech_loss_kw)
        eta_pct = (p_shaft_kw / p_hyd_kw) * 100.0 if p_hyd_kw > 0 else 0.0
        return {
            "effPitchDeg": eff_pitch, "alpha1Deg": alpha1_deg, "uMean": u_mean,
            "cm": cm, "cu1": cu1, "c1": c1, "w1": w1, "cu2": cu2, "c2": c2, "w2": w2,
            "q": q, "qMax": q_max, "eulerHead": euler_head, "etaHyd": eta_hyd,
            "pHydKw": p_hyd_kw, "pEulerKw": p_euler_kw, "hydLossKw": hyd_loss_kw,
            "mechLossKw": mech_loss_kw, "pShaftKw": p_shaft_kw, "etaPct": eta_pct,
        }

    cur = compute_at(open_pct, rpm, pitch_deg, conjugate)
    omega = (2.0 * math.pi * rpm) / 60.0
    torque_nm = (cur["pShaftKw"] * 1000.0) / omega if omega > 0 else 0.0
    nq = (rpm * math.sqrt(cur["q"])) / (hn ** 0.75)
    ns = (rpm * math.sqrt(max(0.0, cur["pShaftKw"]))) / (hn ** 1.25)

    baro_head = ((p_atm - pv) * 1000.0) / (rho * gravity)
    sigma_plant = (baro_head - suction_h) / hn
    sigma_crit = 0.25 + 0.00018 * (max(40.0, nq) ** 1.6)
    cav_safe = sigma_plant >= sigma_crit
    runaway = rpm * (2.35 + min(0.45, abs(30.0 - cur["effPitchDeg"]) * 0.02))

    if not cav_safe:
        warnings.append(
            f"Cavitation probable en bout de pale (σ_inst = {sigma_plant:.3f} < σ_crit = {sigma_crit:.3f}) : prévoyez une immersion négative H_AV < 0 m."
        )
    if not conjugate:
        warnings.append(
            "Mode turbine hélice à pales fixes (sans double réglage conjugué, Grévesse p. 178) : la pale n’est plus tangente à w⃗ hors point nominal, entraînant une chute de rendement."
        )

    efficiency_curve = []
    for o_pct in np.linspace(15.0, 100.0, 18):
        m = compute_at(float(o_pct), rpm, pitch_deg, conjugate)
        efficiency_curve.append(
            {
                "openingPct": float(o_pct),
                "qM3s": m["q"],
                "shaftPowerKw": m["pShaftKw"],
                "efficiencyPercent": m["etaPct"],
            }
        )

    x_values = [float(cur["qMax"] * (0.2 + (0.8 * i) / 12.0)) for i in range(13)]
    n_design = (60.0 * 1.35 * math.sqrt(2.0 * gravity * hn)) / (math.pi * d_mean)
    y_values = [float(n_design * (0.65 + (0.7 * j) / 10.0)) for j in range(11)]
    z_grid = [
        [
            round(
                compute_at(max(15.0, min(100.0, (q_col / max(1e-6, cur["qMax"])) * 100.0)), n_row, pitch_deg, conjugate)["etaPct"],
                2,
            )
            for q_col in x_values
        ]
        for n_row in y_values
    ]

    p_gross_kw = (rho * gravity * cur["q"] * gross_head) / 1000.0
    eta_inst = (cur["pShaftKw"] / p_gross_kw) * 100.0 if p_gross_kw > 0 else cur["etaPct"]
    useful_head_m = (hn * cur["etaPct"]) / 100.0

    return sanitize_nested(
        {
            "x": [pt["qM3s"] for pt in efficiency_curve],
            "y": [pt["efficiencyPercent"] for pt in efficiency_curve],
            "type": "kaplan",
            "qM3s": cur["q"],
            "qMaxM3s": cur["qMax"],
            "headNetM": hn,
            "conduitLossM": conduit_loss,
            "grossHeadM": gross_head,
            "usefulHeadM": useful_head_m,
            "speedRpm": rpm,
            "runawaySpeedRpm": runaway,
            "hydraulicPowerGrossKw": p_gross_kw,
            "hydraulicPowerKw": cur["pHydKw"],
            "eulerPowerKw": cur["pEulerKw"],
            "hydraulicLossesKw": cur["hydLossKw"],
            "mechanicalLossesKw": cur["mechLossKw"],
            "totalLossesKw": cur["hydLossKw"] + cur["mechLossKw"],
            "shaftPowerKw": cur["pShaftKw"],
            "hydraulicEfficiencyPercent": cur["etaHyd"] * 100.0,
            "mechanicalEfficiencyPercent": eta_m * 100.0,
            "efficiencyPercent": cur["etaPct"],
            "installEfficiencyPercent": eta_inst,
            "torqueNm": torque_nm,
            "nqMetric": nq,
            "nsKwMetric": ns,
            "thomaSigmaPlant": sigma_plant,
            "thomaSigmaCritical": sigma_crit,
            "cavitationSafe": cav_safe,
            "eulerHeadM": cur["eulerHead"],
            "triangle": {
                "u1Ms": cur["uMean"], "c1Ms": cur["c1"], "w1Ms": cur["w1"],
                "cu1Ms": cur["cu1"], "cm1Ms": cur["cm"], "alpha1Deg": cur["alpha1Deg"],
                "u2Ms": cur["uMean"], "c2Ms": cur["c2"], "w2Ms": cur["w2"],
                "cu2Ms": cur["cu2"], "cm2Ms": cur["cm"], "beta2Deg": cur["effPitchDeg"],
            },
            "efficiencyCurve": efficiency_curve,
            "hillGrid": {"xValues": x_values, "yValues": y_values, "zGrid": z_grid},
            "kaplanDetails": {"annularAreaM2": annular_area, "annularVelMs": cur["cm"]},
            "warnings": warnings,
        }
    )


# ============================================================================
# COMPRESSORS: PISTON, SCREW, CENTRIFUGAL
# ============================================================================

def _compute_gas_constants(spec: dict[str, Any], p1_bar: float, t1_c: float) -> dict[str, Any]:
    gas_id = str(spec.get("gasId", "air"))
    base = GAS_PRESETS.get(gas_id, GAS_PRESETS["air"])
    if gas_id == "custom":
        label = str(spec.get("customGasLabel") or "").strip() or base["labelFr"]
        gas = {
            "id": "custom",
            "labelFr": label,
            "formula": label,
            "molarMassKgMol": max(0.002, min(0.25, float(spec.get("customMolarMassKgMol") or base["molarMassKgMol"]))),
            "gamma": max(1.05, min(1.75, float(spec.get("customGamma") or base["gamma"]))),
        }
    else:
        gas = dict(base)

    r_spec = UNIVERSAL_GAS_CONSTANT_J_MOL_K / gas["molarMassKgMol"]
    gamma = gas["gamma"]
    cv = r_spec / (gamma - 1.0)
    cp = gamma * cv
    p1_pa = max(0.1, p1_bar) * 1e5
    t1_k = max(150.0, t1_c + 273.15)
    rho1 = p1_pa / (r_spec * t1_k)
    return {"gas": gas, "rSpecificJKgK": r_spec, "cpJKgK": cp, "cvJKgK": cv, "gamma": gamma, "rho1KgM3": rho1}


def _polytropic_specific_work(r_spec: float, t_in_k: float, ratio_stage: float, n: float) -> float:
    r = max(1.0, ratio_stage)
    if r <= 1.0 + 1e-9:
        return 0.0
    if abs(n - 1.0) < 1e-5:
        return r_spec * t_in_k * math.log(r)
    exp = (n - 1.0) / n
    return (n / (n - 1.0)) * r_spec * t_in_k * (r ** exp - 1.0)


def _evaluate_multistage_train(
    gas: dict[str, Any],
    p1_bar: float,
    p2_bar: float,
    t1_k: float,
    n_poly: float,
    stages_count: int,
    intercooler_eff: float,
    irr_mult: float,
) -> dict[str, Any]:
    ratio_total = max(1.01, p2_bar / max(0.1, p1_bar))
    stages = max(1, min(3, int(stages_count)))
    ratio_stage = ratio_total ** (1.0 / stages)
    gamma = gas["gamma"]
    exp_isen = (gamma - 1.0) / gamma
    exp_poly = 0.0 if abs(n_poly - 1.0) < 1e-5 else (n_poly - 1.0) / n_poly

    t2_single_isen_k = t1_k * (ratio_total ** exp_isen)
    w_single_isen = gas["cpJKgK"] * (t2_single_isen_k - t1_k)

    w_isen_total = 0.0
    w_poly_total = 0.0
    t_stage_in = t1_k
    t2_isen_first = t1_k * (ratio_stage ** exp_isen)
    t2_actual_last = t1_k

    ts_isen = [{"sJkgK": 0.0, "tempK": t1_k, "label": "1 (Aspiration)"}]
    ts_real = [{"sJkgK": 0.0, "tempK": t1_k, "label": "1 (Aspiration)"}]
    p_cur = p1_bar
    eps_cool = max(0.0, min(1.0, intercooler_eff))

    for st in range(1, stages + 1):
        t2s = t_stage_in * (ratio_stage ** exp_isen)
        w_isen_total += gas["cpJKgK"] * (t2s - t_stage_in)
        w_poly_st = _polytropic_specific_work(gas["rSpecificJKgK"], t_stage_in, ratio_stage, n_poly)
        w_poly_total += w_poly_st

        t2_poly = t_stage_in if abs(n_poly - 1.0) < 1e-5 else t_stage_in * (ratio_stage ** exp_poly)
        extra_dt = ((w_poly_st * max(0.0, irr_mult - 1.0)) / gas["cpJKgK"]) * 0.75
        t2_real = max(t1_k, t2_poly + extra_dt)
        if st == 1:
            t2_isen_first = t2s
        t2_actual_last = t2_real

        p_cur *= ratio_stage
        s_isen = gas["cpJKgK"] * math.log(t2s / t1_k) - gas["rSpecificJKgK"] * math.log(p_cur / p1_bar)
        s_real = gas["cpJKgK"] * math.log(t2_real / t1_k) - gas["rSpecificJKgK"] * math.log(p_cur / p1_bar)

        ts_isen.append({"sJkgK": round(s_isen, 2), "tempK": round(t2s, 2), "label": f"2s.{st}" if stages > 1 else "2s (Isentropique)"})
        ts_real.append({"sJkgK": round(s_real, 2), "tempK": round(t2_real, 2), "label": f"2.{st}" if stages > 1 else "2 (Réel)"})

        if st < stages:
            t_next_in = t2_real - eps_cool * (t2_real - t1_k)
            t_next_isen = t2s - eps_cool * (t2s - t1_k)
            s_next_isen = gas["cpJKgK"] * math.log(t_next_isen / t1_k) - gas["rSpecificJKgK"] * math.log(p_cur / p1_bar)
            s_next_real = gas["cpJKgK"] * math.log(t_next_in / t1_k) - gas["rSpecificJKgK"] * math.log(p_cur / p1_bar)
            ts_isen.append({"sJkgK": round(s_next_isen, 2), "tempK": round(t_next_isen, 2), "label": f"1'.{st + 1}"})
            ts_real.append({"sJkgK": round(s_next_real, 2), "tempK": round(t_next_in, 2), "label": f"1'.{st + 1} (Refroidi)"})
            t_stage_in = t_next_in

    w_actual_gas = w_poly_total * irr_mult
    saving_pct = max(0.0, ((w_single_isen - w_isen_total) / w_single_isen) * 100.0) if w_single_isen > 1e-6 else 0.0

    return {
        "ratioTotal": ratio_total,
        "ratioStage": ratio_stage,
        "t2SingleStageIsenK": t2_single_isen_k,
        "t2IsenFirstStageK": t2_isen_first,
        "t2ActualLastStageK": t2_actual_last,
        "wSingleStageIsenJKg": w_single_isen,
        "wIsenTotalJKg": w_isen_total,
        "wPolyTotalJKg": w_poly_total,
        "wActualGasJKg": w_actual_gas,
        "savingPct": saving_pct,
        "tsIsentropic": ts_isen,
        "tsReal": ts_real,
    }


def _evaluate_piston_cycle_point(spec: dict[str, Any], theta_rad_raw: float) -> dict[str, Any]:
    two_pi = 2.0 * math.pi
    theta = ((theta_rad_raw % two_pi) + two_pi) % two_pi
    p1_bar = max(0.1, float(spec.get("p1Bar", 1.0)))
    p2_bar = max(p1_bar * 1.01, float(spec.get("p2Bar", 6.0)))
    t1_c = float(spec.get("t1Celsius", 20.0))
    t1_k = max(150.0, t1_c + 273.15)
    gas = _compute_gas_constants(spec, p1_bar, t1_c)

    stages = max(1, min(3, int(spec.get("stagesCount", 1))))
    ratio_stage = (p2_bar / p1_bar) ** (1.0 / stages)
    n = max(1.01, min(1.8, float(spec.get("polytropicExponentN", 1.32))))
    eps0 = max(0.01, min(0.22, float(spec.get("clearanceRatio", 0.06))))

    bore_m = max(0.02, float(spec.get("boreMm", 110.0)) / 1000.0)
    stroke_m = max(0.02, float(spec.get("strokeMm", 95.0)) / 1000.0)
    v_cyl = (math.pi * bore_m * bore_m / 4.0) * stroke_m
    v_dead = eps0 * v_cyl
    v_max = v_dead + v_cyl

    lam = 0.25
    sin_t = math.sin(theta)
    cos_t = math.cos(theta)
    x_frac = 0.5 * (1.0 - cos_t + (1.0 / lam) * (1.0 - math.sqrt(max(0.01, 1.0 - lam * lam * sin_t * sin_t))))
    v_now = v_dead + max(0.0, min(1.0, x_frac)) * v_cyl
    v_norm = v_now / v_max

    ring_leak = bool(spec.get("ringLeakFault", False))
    valve_leak = bool(spec.get("valveLeakFault", False))
    p_suc = p1_bar * (1.0 - (0.08 if valve_leak else 0.025))
    p_dis = p1_bar * ratio_stage * (1.0 + (0.10 if valve_leak else 0.03))
    r_eff = p_dis / p_suc

    n_comp = max(1.05, n - 0.14) if ring_leak else (max(1.05, n - 0.18) if valve_leak else n)
    n_exp = max(1.05, n - 0.15) if valve_leak else n
    v_open_suc = min(v_max, v_dead * (r_eff ** (1.0 / n_exp)))
    v_open_dis = max(v_dead, v_max * (r_eff ** (-1.0 / n_comp)))

    if theta <= math.pi:
        if v_now < v_open_suc:
            p_bar = max(p_suc, p_dis * ((v_dead / v_now) ** n_exp))
            phase_label = "Détente espace mort"
            phase_id = "expansion"
        else:
            p_bar = p_suc
            phase_label = "Admission"
            phase_id = "suction"
    else:
        if v_now > v_open_dis:
            p_bar = min(p_dis, p_suc * ((v_max / v_now) ** n_comp))
            phase_label = "Compression"
            phase_id = "compression"
        else:
            p_bar = p_dis
            phase_label = "Refoulement"
            phase_id = "discharge"

    t2_stage = t1_k * (ratio_stage ** ((n - 1.0) / n)) + (14.0 if valve_leak else 0.0)
    if phase_id == "compression":
        temp_k = t1_k * (max(1.0, p_bar / p_suc) ** ((n - 1.0) / n))
    elif phase_id == "discharge":
        temp_k = t2_stage
    elif phase_id == "expansion":
        temp_k = t2_stage * (max(0.1, p_bar / p_dis) ** ((n - 1.0) / n))
    else:
        temp_k = t1_k + (6.0 if ring_leak else 0.0)

    return {
        "thetaDeg": math.degrees(theta),
        "volumeM3": v_now,
        "volumeNorm": v_norm,
        "pressureBar": p_bar,
        "tempK": temp_k,
        "phaseLabelFr": phase_label,
    }


def evaluate_piston_compressor(spec: dict[str, Any]) -> dict[str, Any]:
    warnings: list[str] = []
    p1_bar = max(0.1, float(spec.get("p1Bar", 1.0)))
    p2_bar = max(p1_bar * 1.01, float(spec.get("p2Bar", 6.0)))
    t1_c = float(spec.get("t1Celsius", 20.0))
    t1_k = max(150.0, t1_c + 273.15)
    gas = _compute_gas_constants(spec, p1_bar, t1_c)

    n = max(1.01, min(1.8, float(spec.get("polytropicExponentN", 1.32))))
    eps0 = max(0.01, min(0.22, float(spec.get("clearanceRatio", 0.06))))
    bore_m = max(0.02, float(spec.get("boreMm", 110.0)) / 1000.0)
    stroke_m = max(0.02, float(spec.get("strokeMm", 95.0)) / 1000.0)
    z = max(1, round(float(spec.get("cylindersCount", 2))))
    v_cyl = (math.pi * bore_m * bore_m / 4.0) * stroke_m
    v_dead = eps0 * v_cyl
    speed_rpm = max(100.0, float(spec.get("speedRpm", 950.0)))
    stages = max(1, min(3, int(spec.get("stagesCount", 1))))
    ring_leak = bool(spec.get("ringLeakFault", False))
    valve_leak = bool(spec.get("valveLeakFault", False))

    irr_mult = 1.08 + (0.14 if ring_leak else 0.0) + (0.19 if valve_leak else 0.0)
    train = _evaluate_multistage_train(
        gas, p1_bar, p2_bar, t1_k, n, stages, float(spec.get("intercoolerEffectiveness", 0.9)), irr_mult
    )

    eta_vol_th = max(0.0, 1.0 - eps0 * ((train["ratioStage"] ** (1.0 / n)) - 1.0))
    eta_vol_real = max(0.02, eta_vol_th * (1.0 - 0.03 - (0.22 if ring_leak else 0.0) - (0.28 if valve_leak else 0.0)))
    swept_m3h = v_cyl * z * (speed_rpm / 60.0) * 3600.0
    suction_m3h = swept_m3h * eta_vol_real
    mass_flow = (suction_m3h / 3600.0) * gas["rho1KgM3"]

    isen_kw = (mass_flow * train["wIsenTotalJKg"]) / 1000.0
    single_isen_kw = (mass_flow * train["wSingleStageIsenJKg"]) / 1000.0
    gas_ind_kw = (mass_flow * train["wActualGasJKg"]) / 1000.0
    eta_mech = max(0.5, min(0.99, float(spec.get("mechanicalEfficiencyPercent", 93.0)) / 100.0))
    shaft_kw = gas_ind_kw / eta_mech
    mech_loss_kw = shaft_kw - gas_ind_kw
    enthalpy_kw = (mass_flow * gas["cpJKgK"] * (train["t2ActualLastStageK"] - t1_k)) / 1000.0
    heat_rej_kw = gas_ind_kw - enthalpy_kw
    residual_kw = abs(shaft_kw - (enthalpy_kw + heat_rej_kw + mech_loss_kw))

    eta_isen = min(0.99, isen_kw / gas_ind_kw) if gas_ind_kw > 1e-9 else 0.0
    eta_poly = min(0.99, train["wPolyTotalJKg"] / train["wActualGasJKg"]) if train["wActualGasJKg"] > 1e-9 else 0.0
    omega = (2.0 * math.pi * speed_rpm) / 60.0
    torque_nm = (shaft_kw * 1000.0) / omega if omega > 1e-6 else 0.0
    c_sound = math.sqrt(gas["gamma"] * gas["rSpecificJKgK"] * t1_k)
    mach_tip = (2.0 * stroke_m * (speed_rpm / 60.0)) / c_sound

    pv_curve = []
    for i in range(73):
        pt = _evaluate_piston_cycle_point(spec, (i / 72.0) * 2.0 * math.pi)
        pv_curve.append(
            {
                "vNorm": round(pt["volumeNorm"], 4),
                "vCm3": round(pt["volumeM3"] * 1e6, 2),
                "pBar": round(pt["pressureBar"], 3),
                "thetaDeg": round(pt["thetaDeg"], 1),
                "phaseLabelFr": pt["phaseLabelFr"],
            }
        )

    pv_isen_ref = []
    for i in range(25):
        v_norm = 1.0 - (i / 24.0) * (1.0 - eps0 / (1.0 + eps0))
        v_abs = v_norm * (v_cyl + v_dead)
        p_iso = min(p1_bar * train["ratioStage"] * 1.15, p1_bar * (((v_cyl + v_dead) / v_abs) ** gas["gamma"]))
        pv_isen_ref.append(
            {"vNorm": round(v_norm, 4), "vCm3": round(v_abs * 1e6, 2), "pBar": round(p_iso, 3)}
        )

    pv_int = 0.0
    for i in range(len(pv_curve) - 1):
        a, b = pv_curve[i], pv_curve[i + 1]
        pv_int += -0.5 * (a["pBar"] + b["pBar"]) * ((b["vCm3"] - a["vCm3"]) * 1e-6)
    ind_work_j = max(0.0, pv_int * 1e5)

    if eta_vol_th < 0.35:
        warnings.append(
            f"Rendement volumétrique faible ({eta_vol_real * 100:.1f} %) : l’espace mort ε₀ = {eps0 * 100:.1f} % et r_étage = {train['ratioStage']:.2f} limitent le débit aspiré. Envisagez {3 if stages >= 3 else stages + 1} étages."
        )
    if train["t2ActualLastStageK"] - 273.15 > 180:
        warnings.append(
            f"Température de refoulement élevée ({train['t2ActualLastStageK'] - 273.15:.0f} °C) : risque de cokéfaction de l’huile ou fatigue thermique des clapets ; activez la compression étagée refroidie."
        )
    if ring_leak:
        warnings.append("Défaut actif — Fuite aux segments : blow-by vers le carter, chute de η_v et augmentation de la température.")
    if valve_leak:
        warnings.append("Défaut actif — Clapet défaillant : ré-aspiration au refoulement, déformation du cycle P–V et surcharge thermique.")

    return sanitize_nested(
        {
            "x": [p["vNorm"] for p in pv_curve],
            "y": [p["pBar"] for p in pv_curve],
            "type": "piston",
            "labelFr": "Compresseur alternatif à piston",
            "gas": gas,
            "pressureRatioTotal": train["ratioTotal"],
            "pressureRatioPerStage": train["ratioStage"],
            "p1Bar": p1_bar,
            "p2Bar": p2_bar,
            "t1K": t1_k,
            "t2IsentropicStageK": train["t2IsenFirstStageK"],
            "t2ActualStageK": train["t2ActualLastStageK"],
            "t2SingleStageIsentropicK": train["t2SingleStageIsenK"],
            "specificWorkIsentropicJKg": train["wIsenTotalJKg"],
            "specificWorkSingleStageIsentropicJKg": train["wSingleStageIsenJKg"],
            "specificWorkPolytropicJKg": train["wPolyTotalJKg"],
            "specificWorkActualGasJKg": train["wActualGasJKg"],
            "intercoolingSavingPercent": train["savingPct"],
            "volumetricEfficiencyPct": eta_vol_real * 100.0,
            "isentropicEfficiencyPct": eta_isen * 100.0,
            "polytropicEfficiencyPct": eta_poly * 100.0,
            "suctionFlowM3h": suction_m3h,
            "sweptFlowM3h": swept_m3h,
            "massFlowKgS": mass_flow,
            "shaftTorqueNm": torque_nm,
            "speedRpm": speed_rpm,
            "machTip": mach_tip,
            "energyBalance": {
                "isentropicPowerKw": isen_kw,
                "singleStageIsentropicPowerKw": single_isen_kw,
                "gasIndicatedPowerKw": gas_ind_kw,
                "enthalpyRiseKw": enthalpy_kw,
                "heatRejectedKw": heat_rej_kw,
                "mechanicalLossesKw": mech_loss_kw,
                "shaftPowerKw": shaft_kw,
                "energyBalanceResidualKw": residual_kw,
            },
            "diagrams": {
                "pvCurve": pv_curve,
                "pvIsentropicRef": pv_isen_ref,
                "tsIsentropic": train["tsIsentropic"],
                "tsReal": train["tsReal"],
            },
            "pistonCycleDetails": {
                "vCylCm3": v_cyl * 1e6,
                "vDeadCm3": v_dead * 1e6,
                "etaVolTheoreticalPct": eta_vol_th * 100.0,
                "indicatedWorkPerCycleJ": ind_work_j,
                "specSnapshot": spec,
            },
            "warnings": warnings,
        }
    )


def evaluate_screw_compressor(spec: dict[str, Any]) -> dict[str, Any]:
    warnings: list[str] = []
    p1_bar = max(0.1, float(spec.get("p1Bar", 1.0)))
    p2_bar = max(p1_bar * 1.01, float(spec.get("p2Bar", 7.5)))
    t1_c = float(spec.get("t1Celsius", 20.0))
    t1_k = max(150.0, t1_c + 273.15)
    gas = _compute_gas_constants(spec, p1_bar, t1_c)

    n = max(1.02, min(1.75, float(spec.get("polytropicExponentN", 1.25))))
    speed_rpm = max(400.0, float(spec.get("speedRpm", 3000.0)))
    vi = max(1.5, min(5.5, float(spec.get("builtInVolumeRatioVi", 3.6))))
    slide_load = max(0.3, min(1.0, float(spec.get("slideValveLoadPercent", 100.0)) / 100.0))
    stages = max(1, min(3, int(spec.get("stagesCount", 1))))
    fault_clearance = bool(spec.get("rotorClearanceFault", False))

    ratio_total = p2_bar / p1_bar
    ratio_stage = ratio_total ** (1.0 / stages)
    r_built_in = vi ** n
    w_built_in_factor = (
        math.log(vi) + ratio_stage / vi - 1.0
        if abs(n - 1.0) < 1e-5
        else ((vi ** (n - 1.0)) - 1.0) / (n - 1.0) + ratio_stage / vi - 1.0
    )
    w_stage_ideal = _polytropic_specific_work(gas["rSpecificJKgK"], t1_k, ratio_stage, n)
    w_stage_fixed = max(w_stage_ideal, gas["rSpecificJKgK"] * t1_k * w_built_in_factor)
    mismatch_mult = w_stage_fixed / w_stage_ideal if w_stage_ideal > 1e-6 else 1.0
    slide_pen = 1.0 + 0.14 * ((1.0 - slide_load) ** 1.4)
    irr_mult = max(1.06, mismatch_mult * slide_pen * (1.15 if fault_clearance else 1.06))

    train = _evaluate_multistage_train(
        gas, p1_bar, p2_bar, t1_k, n, stages, float(spec.get("intercoolerEffectiveness", 0.92)), irr_mult
    )

    slip_leak = (0.045 + (0.16 if fault_clearance else 0.0)) * ((ratio_stage - 1.0) / 3.5) * (3000.0 / speed_rpm)
    eta_vol_real = max(0.25, min(0.96, 0.94 - slip_leak))
    disp_l_rev = float(spec.get("displacementLPerRev", 1.45))
    disp_m3_rev = max(0.0001, disp_l_rev / 1000.0)
    swept_m3h = disp_m3_rev * (speed_rpm / 60.0) * 3600.0
    suction_m3h = swept_m3h * slide_load * eta_vol_real
    mass_flow = (suction_m3h / 3600.0) * gas["rho1KgM3"]

    isen_kw = (mass_flow * train["wIsenTotalJKg"]) / 1000.0
    single_isen_kw = (mass_flow * train["wSingleStageIsenJKg"]) / 1000.0
    gas_ind_kw = (mass_flow * train["wActualGasJKg"]) / 1000.0
    eta_mech = max(0.5, min(0.99, float(spec.get("mechanicalEfficiencyPercent", 94.0)) / 100.0))
    shaft_kw = gas_ind_kw / eta_mech
    mech_loss_kw = shaft_kw - gas_ind_kw
    enthalpy_kw = (mass_flow * gas["cpJKgK"] * (train["t2ActualLastStageK"] - t1_k)) / 1000.0
    heat_rej_kw = gas_ind_kw - enthalpy_kw
    residual_kw = abs(shaft_kw - (enthalpy_kw + heat_rej_kw + mech_loss_kw))

    eta_isen = min(0.98, isen_kw / gas_ind_kw) if gas_ind_kw > 1e-9 else 0.0
    eta_poly = min(0.98, train["wPolyTotalJKg"] / train["wActualGasJKg"]) if train["wActualGasJKg"] > 1e-9 else 0.0
    omega = (2.0 * math.pi * speed_rpm) / 60.0
    torque_nm = (shaft_kw * 1000.0) / omega if omega > 1e-6 else 0.0

    pv_isen_ref = []
    for i in range(25):
        v_norm = 1.0 - (i / 24.0) * (1.0 - 1.0 / max(1.2, vi))
        p_iso = min(p1_bar * ratio_stage * 1.25, p1_bar * ((1.0 / v_norm) ** gas["gamma"]))
        pv_isen_ref.append(
            {"vNorm": round(v_norm, 4), "vCm3": round(v_norm * disp_l_rev * 1000.0, 1), "pBar": round(p_iso, 3)}
        )

    v_close_norm = 1.0 / vi
    p_built_in_bar = p1_bar * (vi ** n)
    p_dis_bar = p1_bar * ratio_stage
    pv_curve: list[dict[str, Any]] = [
        {"vNorm": 0.04, "vCm3": 0.0, "pBar": round(p1_bar, 3), "thetaDeg": 0.0, "phaseLabelFr": "Admission"},
        {"vNorm": 1.0, "vCm3": round(disp_l_rev * 1000.0, 1), "pBar": round(p1_bar, 3), "thetaDeg": 140.0, "phaseLabelFr": "Fermeture lobes"},
    ]
    for i in range(16):
        u = (i + 1) / 16.0
        vn = 1.0 - u * (1.0 - v_close_norm)
        pv_curve.append(
            {
                "vNorm": round(vn, 4),
                "vCm3": round(vn * disp_l_rev * 1000.0, 1),
                "pBar": round(p1_bar * ((1.0 / vn) ** n), 3),
                "thetaDeg": round(140.0 + u * 120.0, 1),
                "phaseLabelFr": "Compression interne",
            }
        )
    pv_curve.append(
        {
            "vNorm": round(v_close_norm, 4),
            "vCm3": round(v_close_norm * disp_l_rev * 1000.0, 1),
            "pBar": round(p_dis_bar, 3),
            "thetaDeg": 265.0,
            "phaseLabelFr": "Sous-compression" if p_built_in_bar < p_dis_bar else "Sur-compression",
        }
    )
    pv_curve.append(
        {"vNorm": 0.04, "vCm3": 0.0, "pBar": round(p_dis_bar, 3), "thetaDeg": 360.0, "phaseLabelFr": "Refoulement"}
    )

    if abs(ratio_stage - r_built_in) / r_built_in > 0.22:
        warnings.append(
            f"Désadaptation du rapport interne V_i = {vi:.2f} (r_i = V_i^n = {r_built_in:.2f} vs r_étage = {ratio_stage:.2f}) : pertes par {'sous-compression' if r_built_in < ratio_stage else 'sur-compression'}."
        )
    if fault_clearance:
        warnings.append(
            "Défaut actif — Jeu excessif aux rotors hélicoïdaux : fuite interne au blowhole et baisse de rendement volumétrique."
        )

    return sanitize_nested(
        {
            "x": [p["vNorm"] for p in pv_curve],
            "y": [p["pBar"] for p in pv_curve],
            "type": "screw",
            "labelFr": "Compresseur volumétrique à vis hélicoïdale",
            "gas": gas,
            "pressureRatioTotal": ratio_total,
            "pressureRatioPerStage": ratio_stage,
            "p1Bar": p1_bar,
            "p2Bar": p2_bar,
            "t1K": t1_k,
            "t2IsentropicStageK": train["t2IsenFirstStageK"],
            "t2ActualStageK": train["t2ActualLastStageK"],
            "t2SingleStageIsentropicK": train["t2SingleStageIsenK"],
            "specificWorkIsentropicJKg": train["wIsenTotalJKg"],
            "specificWorkSingleStageIsentropicJKg": train["wSingleStageIsenJKg"],
            "specificWorkPolytropicJKg": train["wPolyTotalJKg"],
            "specificWorkActualGasJKg": train["wActualGasJKg"],
            "intercoolingSavingPercent": train["savingPct"],
            "volumetricEfficiencyPct": eta_vol_real * 100.0,
            "isentropicEfficiencyPct": eta_isen * 100.0,
            "polytropicEfficiencyPct": eta_poly * 100.0,
            "suctionFlowM3h": suction_m3h,
            "sweptFlowM3h": swept_m3h,
            "massFlowKgS": mass_flow,
            "shaftTorqueNm": torque_nm,
            "speedRpm": speed_rpm,
            "machTip": 0.18 * (speed_rpm / 3000.0),
            "energyBalance": {
                "isentropicPowerKw": isen_kw,
                "singleStageIsentropicPowerKw": single_isen_kw,
                "gasIndicatedPowerKw": gas_ind_kw,
                "enthalpyRiseKw": enthalpy_kw,
                "heatRejectedKw": heat_rej_kw,
                "mechanicalLossesKw": mech_loss_kw,
                "shaftPowerKw": shaft_kw,
                "energyBalanceResidualKw": residual_kw,
            },
            "diagrams": {
                "pvCurve": pv_curve,
                "pvIsentropicRef": pv_isen_ref,
                "tsIsentropic": train["tsIsentropic"],
                "tsReal": train["tsReal"],
            },
            "warnings": warnings,
        }
    )


def _eval_centrifugal_stage(
    gas: dict[str, Any],
    t1_k: float,
    speed_ratio: float,
    q_corr: float,
    q_corr_nom: float,
    igv_deg: float,
    nom_stage_ratio: float,
    impeller_d_mm: float,
) -> dict[str, float]:
    igv_factor = max(0.55, 1.0 - 0.0065 * igv_deg)
    q_ref = max(50.0, q_corr_nom * speed_ratio * igv_factor)
    phi = q_corr / q_ref
    phi_surge = 0.62 * (1.0 - 0.002 * max(0.0, igv_deg))
    phi_choke = 1.28

    exp_isen = (gas["gamma"] - 1.0) / gas["gamma"]
    dh_nom = gas["cpJKgK"] * t1_k * (max(1.05, nom_stage_ratio) ** exp_isen - 1.0)

    psi = 1.03 - 0.42 * ((phi - 0.72) ** 2)
    if phi > 1.05:
        psi -= 2.4 * (((phi - 1.05) / (phi_choke - 1.02)) ** 2.1)
    if phi < phi_surge:
        psi -= 0.75 * ((phi_surge - phi) ** 1.4)
    psi = max(0.05, psi)

    igv_head = max(0.75, 1.0 - 0.003 * igv_deg)
    dh_stage = dh_nom * (speed_ratio ** 2) * psi * igv_head * (impeller_d_mm / 320.0)
    stage_ratio = max(1.01, 1.0 + dh_stage / (gas["cpJKgK"] * t1_k)) ** (gas["gamma"] / (gas["gamma"] - 1.0))

    eta_isen = 0.84 - 0.58 * ((phi - 0.98) ** 2)
    if phi < phi_surge:
        eta_isen -= 0.25
    if phi > 1.15:
        eta_isen -= 0.35 * (phi - 1.15)
    eta_isen = max(0.28, min(0.87, eta_isen))

    return {
        "phi": phi, "phiSurge": phi_surge, "phiChoke": phi_choke,
        "qSurgeM3h": phi_surge * q_ref, "qChokeM3h": phi_choke * q_ref,
        "stageRatio": stage_ratio, "etaIsen": eta_isen,
    }


def evaluate_centrifugal_compressor(spec: dict[str, Any]) -> dict[str, Any]:
    warnings: list[str] = []
    p1_bar = max(0.1, float(spec.get("p1Bar", 1.013)))
    t1_c = float(spec.get("t1Celsius", 15.0))
    t1_k = max(150.0, t1_c + 273.15)
    gas = _compute_gas_constants(spec, p1_bar, t1_c)

    n_nom = max(2000.0, float(spec.get("nominalSpeedRpm", 14500.0)))
    speed_rpm = max(1000.0, float(spec.get("speedRpm", 14500.0)))
    speed_ratio = speed_rpm / n_nom
    stages = max(1, min(3, int(spec.get("stagesCount", 1))))
    q_corr_nom = max(100.0, float(spec.get("nominalCorrectedFlowM3h", 4200.0)))
    igv_deg = float(spec.get("igvAngleDeg", 0.0))
    nom_stage_ratio = float(spec.get("nominalStageRatio", 2.6))
    impeller_d = float(spec.get("impellerDiameterMm", 320.0))
    surge_force = bool(spec.get("surgeDemoForce", False))

    t_ref, p_ref = 288.15, 1.01325
    corr_factor = math.sqrt(t_ref / t1_k) * (p_ref / p1_bar)
    raw_q = float(spec.get("actualInletFlowM3h", 4100.0))
    preview = _eval_centrifugal_stage(gas, t1_k, speed_ratio, raw_q * corr_factor, q_corr_nom, igv_deg, nom_stage_ratio, impeller_d)
    actual_q = min(raw_q, (preview["qSurgeM3h"] * 0.84) / corr_factor) if surge_force else max(30.0, raw_q)

    q_corr_op = actual_q * corr_factor
    op = _eval_centrifugal_stage(gas, t1_k, speed_ratio, q_corr_op, q_corr_nom, igv_deg, nom_stage_ratio, impeller_d)

    regime_status = "surge" if q_corr_op < op["qSurgeM3h"] else ("choke" if q_corr_op > op["qChokeM3h"] * 0.96 else "normal")
    ratio_total = op["stageRatio"] ** stages
    p2_bar = p1_bar * ratio_total

    eta_s = op["etaIsen"]
    n_eff = 1.0 / max(0.15, 1.0 - (gas["gamma"] - 1.0) / (gas["gamma"] * max(0.35, eta_s)))
    train = _evaluate_multistage_train(
        gas, p1_bar, p2_bar, t1_k, n_eff, stages, float(spec.get("intercoolerEffectiveness", 0.9)), max(1.02, 1.0 / max(0.4, eta_s * 1.15))
    )

    mass_flow = (actual_q / 3600.0) * gas["rho1KgM3"]
    isen_kw = (mass_flow * train["wIsenTotalJKg"]) / 1000.0
    single_isen_kw = (mass_flow * train["wSingleStageIsenJKg"]) / 1000.0
    gas_ind_kw = isen_kw / max(0.3, eta_s)
    eta_mech = max(0.5, min(0.99, float(spec.get("mechanicalEfficiencyPercent", 96.0)) / 100.0))
    shaft_kw = gas_ind_kw / eta_mech
    mech_loss_kw = shaft_kw - gas_ind_kw
    enthalpy_kw = (mass_flow * gas["cpJKgK"] * (train["t2ActualLastStageK"] - t1_k)) / 1000.0
    heat_rej_kw = gas_ind_kw - enthalpy_kw
    residual_kw = abs(shaft_kw - (enthalpy_kw + heat_rej_kw + mech_loss_kw))

    omega = (2.0 * math.pi * speed_rpm) / 60.0
    torque_nm = (shaft_kw * 1000.0) / omega if omega > 1e-6 else 0.0
    tip_speed = (math.pi * (impeller_d / 1000.0) * speed_rpm) / 60.0
    mach_tip = tip_speed / math.sqrt(gas["gamma"] * gas["rSpecificJKgK"] * t1_k)

    sample_grid = q_corr_nom * (0.42 + np.linspace(0.0, 0.96, 28))
    active_curve = []
    nominal_curve = []
    for q in sample_grid:
        pt_a = _eval_centrifugal_stage(gas, t1_k, speed_ratio, float(q), q_corr_nom, igv_deg, nom_stage_ratio, impeller_d)
        pt_n = _eval_centrifugal_stage(gas, t1_k, 1.0, float(q), q_corr_nom, 0.0, nom_stage_ratio, impeller_d)
        active_curve.append({"flowM3h": round(float(q)), "ratio": round(pt_a["stageRatio"] ** stages, 3), "efficiencyPct": round(pt_a["etaIsen"] * 100.0, 1)})
        nominal_curve.append({"flowM3h": round(float(q)), "ratio": round(pt_n["stageRatio"] ** stages, 3), "efficiencyPct": round(pt_n["etaIsen"] * 100.0, 1)})

    surge_line = []
    choke_line = []
    for sr in [0.65, 0.78, 0.9, 1.0, 1.1, 1.18]:
        base = _eval_centrifugal_stage(gas, t1_k, sr, q_corr_nom * sr, q_corr_nom, igv_deg, nom_stage_ratio, impeller_d)
        pt_s = _eval_centrifugal_stage(gas, t1_k, sr, base["qSurgeM3h"], q_corr_nom, igv_deg, nom_stage_ratio, impeller_d)
        pt_c = _eval_centrifugal_stage(gas, t1_k, sr, base["qChokeM3h"] * 0.95, q_corr_nom, igv_deg, nom_stage_ratio, impeller_d)
        surge_line.append({"flowM3h": round(base["qSurgeM3h"]), "ratio": round(pt_s["stageRatio"] ** stages, 3)})
        choke_line.append({"flowM3h": round(base["qChokeM3h"] * 0.95), "ratio": round(pt_c["stageRatio"] ** stages, 3)})

    pv_curve = []
    pv_isen_ref = []
    for i in range(24):
        u = i / 23.0
        p_now = p1_bar * (op["stageRatio"] ** u)
        vn_poly = (p1_bar / p_now) ** (1.0 / n_eff)
        vn_iso = (p1_bar / p_now) ** (1.0 / gas["gamma"])
        pv_curve.append(
            {
                "vNorm": round(vn_poly, 4),
                "vCm3": round(vn_poly * 1000.0, 1),
                "pBar": round(p_now, 3),
                "thetaDeg": round(u * 360.0, 1),
                "phaseLabelFr": "Roue (impulse)" if u < 0.65 else "Diffuseur & Volute",
            }
        )
        pv_isen_ref.append({"vNorm": round(vn_iso, 4), "vCm3": round(vn_iso * 1000.0, 1), "pBar": round(p_now, 3)})

    if regime_status == "surge":
        warnings.append(
            f"POMPAGE (SURGE) DÉTECTÉ : débit corrigé {q_corr_op:.0f} m³/h < limite de pompage {op['qSurgeM3h']:.0f} m³/h. Risque d’inversion de flux, pulsations violentes et échauffement — ouvrez le recyclage ou réduisez la vitesse / augmentez le pré-rotation IGV."
        )
    elif regime_status == "choke":
        warnings.append(
            f"BLOCAGE SONIQUE (CHOKE) : débit corrigé {q_corr_op:.0f} m³/h proche de la limite sonique {op['qChokeM3h']:.0f} m³/h. Chute brutale du rapport de pression et du rendement."
        )
    if mach_tip > 0.95:
        warnings.append(
            f"Nombre de Mach périphérique Ma_u2 = {mach_tip:.2f} élevé : effets de compressibilité transsoniques marqués en entrée de roue."
        )

    return sanitize_nested(
        {
            "x": [p["flowM3h"] for p in active_curve],
            "y": [p["ratio"] for p in active_curve],
            "type": "centrifugal",
            "labelFr": "Compresseur centrifuge à diffuseur",
            "gas": gas,
            "pressureRatioTotal": ratio_total,
            "pressureRatioPerStage": op["stageRatio"],
            "p1Bar": p1_bar,
            "p2Bar": p2_bar,
            "t1K": t1_k,
            "t2IsentropicStageK": train["t2IsenFirstStageK"],
            "t2ActualStageK": train["t2ActualLastStageK"],
            "t2SingleStageIsentropicK": train["t2SingleStageIsenK"],
            "specificWorkIsentropicJKg": train["wIsenTotalJKg"],
            "specificWorkSingleStageIsentropicJKg": train["wSingleStageIsenJKg"],
            "specificWorkPolytropicJKg": train["wPolyTotalJKg"],
            "specificWorkActualGasJKg": train["wActualGasJKg"],
            "intercoolingSavingPercent": train["savingPct"],
            "volumetricEfficiencyPct": 97.0,
            "isentropicEfficiencyPct": eta_s * 100.0,
            "polytropicEfficiencyPct": min(96.0, (eta_s + 0.04) * 100.0),
            "suctionFlowM3h": actual_q,
            "sweptFlowM3h": q_corr_nom,
            "massFlowKgS": mass_flow,
            "shaftTorqueNm": torque_nm,
            "speedRpm": speed_rpm,
            "machTip": mach_tip,
            "energyBalance": {
                "isentropicPowerKw": isen_kw,
                "singleStageIsentropicPowerKw": single_isen_kw,
                "gasIndicatedPowerKw": gas_ind_kw,
                "enthalpyRiseKw": enthalpy_kw,
                "heatRejectedKw": heat_rej_kw,
                "mechanicalLossesKw": mech_loss_kw,
                "shaftPowerKw": shaft_kw,
                "energyBalanceResidualKw": residual_kw,
            },
            "diagrams": {
                "pvCurve": pv_curve,
                "pvIsentropicRef": pv_isen_ref,
                "tsIsentropic": train["tsIsentropic"],
                "tsReal": train["tsReal"],
            },
            "centrifugalMap": {
                "activeCurve": active_curve,
                "nominalCurve": nominal_curve,
                "surgeLine": surge_line,
                "chokeLine": choke_line,
                "surgeFlowM3h": op["qSurgeM3h"],
                "chokeFlowM3h": op["qChokeM3h"],
                "operatingFlowM3h": q_corr_op,
                "operatingRatio": ratio_total,
                "regimeStatus": regime_status,
            },
            "warnings": warnings,
        }
    )
