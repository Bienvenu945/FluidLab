import math
from typing import Any

import numpy as np
from scipy.optimize import brentq

from app.engines.numerical_engine import flow_from_si, flow_to_si, solve_colebrook_scalar
from app.schemas.curve import NetworkSpecIn, PumpStudyIn, RegressionRequest, SuctionSpecIn
from app.utils.validation import sanitize_array, sanitize_nested


def evaluate_polynomial_scalar(coeffs_asc: list[float], x: float) -> float:
    acc = 0.0
    for c in reversed(coeffs_asc):
        acc = acc * x + c
    return acc


def fit_polynomial_ols(
    xs_raw: list[float | None],
    ys_raw: list[float | None],
    requested_degree: int,
    n_points: int = 51,
    xmin_override: float | None = None,
    xmax_override: float | None = None,
) -> dict[str, Any] | None:
    """Fit deterministic OLS polynomial with NumPy and sample fitted curve without silent extrapolation."""
    pairs = [
        (float(x), float(y))
        for x, y in zip(xs_raw, ys_raw)
        if x is not None and y is not None and math.isfinite(float(x)) and math.isfinite(float(y))
    ]
    if len(pairs) < 2:
        return None

    x_vals = np.array([p[0] for p in pairs], dtype=float)
    y_vals = np.array([p[1] for p in pairs], dtype=float)
    unique_x = len(set(x_vals.tolist()))
    deg = max(1, min(int(requested_degree), unique_x - 1, 4))

    # Solve OLS via NumPy polyfit (descending power -> flip to ascending [a0, a1, ...])
    while deg >= 1:
        try:
            coeffs_desc = np.polyfit(x_vals, y_vals, deg)
            if np.all(np.isfinite(coeffs_desc)):
                break
        except (np.linalg.LinAlgError, ValueError):
            pass
        deg -= 1
    else:
        return None

    coeffs_asc = [float(c) for c in coeffs_desc[::-1]]
    preds = np.polyval(coeffs_desc, x_vals)
    ss_res = float(np.sum((y_vals - preds) ** 2))
    ss_tot = float(np.sum((y_vals - np.mean(y_vals)) ** 2))
    r2 = 1.0 if ss_tot < 1e-18 else max(0.0, 1.0 - ss_res / ss_tot)
    rmse = math.sqrt(ss_res / len(pairs))

    x_min_data = float(np.min(x_vals))
    x_max_data = float(np.max(x_vals))
    x_lo = x_min_data if xmin_override is None else max(x_min_data, float(xmin_override))
    x_hi = x_max_data if xmax_override is None else min(x_max_data, float(xmax_override))
    if x_lo >= x_hi:
        x_lo, x_hi = x_min_data, x_max_data

    x_grid = np.linspace(x_lo, x_hi, n_points, dtype=float)
    y_grid = np.polyval(coeffs_desc, x_grid)

    def _fmt_coeff(c: float) -> str:
        return f"{abs(c):.3g}"

    terms: list[str] = []
    latex_terms: list[str] = []
    for d, c in enumerate(coeffs_asc):
        sign = ("" if d == 0 else " + ") if c >= 0 else ("-" if d == 0 else " - ")
        mag = _fmt_coeff(c)
        if d == 0:
            terms.append(f"{sign}{mag}")
            latex_terms.append(f"{sign}{mag}")
        elif d == 1:
            terms.append(f"{sign}{mag}·Q")
            latex_terms.append(f"{sign}{mag}\\,Q")
        else:
            terms.append(f"{sign}{mag}·Q^{d}")
            latex_terms.append(f"{sign}{mag}\\,Q^{{{d}}}")

    return sanitize_nested(
        {
            "degree": deg,
            "coefficients": coeffs_asc,
            "r2": r2,
            "rmse": rmse,
            "xMin": x_min_data,
            "xMax": x_max_data,
            "equationText": f"y(Q) = {''.join(terms)}",
            "equationLatex": f"y(Q) = {''.join(latex_terms)}",
            "x": sanitize_array(x_grid),
            "y": sanitize_array(y_grid),
            "points": [{"x": float(x_grid[i]), "y": float(y_grid[i])} for i in range(n_points)],
        }
    )


def compute_regression_endpoint(req: RegressionRequest) -> dict[str, Any]:
    res = fit_polynomial_ols(
        req.x_data,
        req.y_data,
        req.degree,
        n_points=req.n_points,
        xmin_override=req.xmin,
        xmax_override=req.xmax,
    )
    if res is None:
        return {
            "valid": False,
            "x": [],
            "y": [],
            "points": [],
            "fit": None,
            "meta": {"type": "regression", "detail": "Au moins 2 points distincts finis sont requis."},
        }
    return {
        "valid": True,
        "x": res["x"],
        "y": res["y"],
        "points": res["points"],
        "fit": {
            "degree": res["degree"],
            "coefficients": res["coefficients"],
            "r2": res["r2"],
            "rmse": res["rmse"],
            "xMin": res["xMin"],
            "xMax": res["xMax"],
            "equationText": res["equationText"],
            "equationLatex": res["equationLatex"],
        },
        "meta": {"type": "regression", "degree": res["degree"], "r2": res["r2"]},
    }


def _hydrate_pump_points(study: PumpStudyIn, gravity: float) -> tuple[list[dict[str, Any]], int, list[str]]:
    warnings: list[str] = []
    valid: list[dict[str, Any]] = []
    ignored = 0

    for pt in study.points:
        if pt.q is None or pt.h is None or not math.isfinite(pt.q) or not math.isfinite(pt.h):
            ignored += 1
            continue
        if pt.q < 0:
            warnings.append(f"Point ignoré : débit négatif ({pt.q} {study.qUnit}).")
            ignored += 1
            continue

        q_si = flow_to_si(pt.q, study.qUnit)
        h_m = float(pt.h)
        p_hyd_kw = (study.fluidDensityKgM3 * gravity * q_si * h_m) / 1000.0

        p_abs_kw: float | None = None
        p_abs_source = "missing"
        if pt.pAbs is not None and math.isfinite(pt.pAbs) and pt.pAbs > 0:
            p_abs_kw = pt.pAbs / 1000.0 if study.pUnit == "W" else float(pt.pAbs)
            p_abs_source = pt.provenance

        eta_pct: float | None = None
        eta_source = "missing"
        if pt.etaPercent is not None and math.isfinite(pt.etaPercent) and pt.etaPercent > 0:
            eta_pct = float(pt.etaPercent)
            eta_source = pt.provenance

        if eta_pct is None and p_abs_kw is not None and p_abs_kw > 0 and q_si > 0 and h_m >= 0:
            comp_eta = (p_hyd_kw / p_abs_kw) * 100.0
            if comp_eta > 100.5:
                warnings.append(
                    f"Incohérence physique à Q={pt.q} {study.qUnit} : P_hyd ({p_hyd_kw:.2f} kW) > P_abs ({p_abs_kw:.2f} kW), rendement calculé > 100 %."
                )
            eta_pct = comp_eta
            eta_source = "calculated"
        elif p_abs_kw is None and eta_pct is not None and eta_pct > 0 and q_si > 0 and h_m >= 0:
            p_abs_kw = p_hyd_kw / (eta_pct / 100.0)
            p_abs_source = "calculated"

        npshr_m = float(pt.npshr) if (pt.npshr is not None and math.isfinite(pt.npshr) and pt.npshr >= 0) else None
        npshr_source = pt.provenance if npshr_m is not None else "missing"

        valid.append(
            {
                "id": pt.id,
                "qUser": float(pt.q),
                "qSi": q_si,
                "hM": h_m,
                "pHydKw": p_hyd_kw,
                "pAbsKw": p_abs_kw,
                "pAbsSource": p_abs_source,
                "etaPercent": eta_pct,
                "etaSource": eta_source,
                "npshrM": npshr_m,
                "npshrSource": npshr_source,
                "provenance": pt.provenance,
                "note": pt.note,
            }
        )

    valid.sort(key=lambda item: item["qUser"])
    if ignored > 0:
        warnings.append(
            f"{ignored} ligne(s) incomplète(s) sans couple (Q, H) valide ont été exclues des ajustements."
        )
    return valid, ignored, warnings


def _compute_network_head_m(
    q_user: float,
    q_unit: str,
    network: NetworkSpecIn,
    density: float,
    viscosity: float,
    gravity: float,
) -> float | None:
    if not math.isfinite(q_user) or q_user < 0:
        return None
    q_si = flow_to_si(q_user, q_unit)
    base_static = network.staticHeadM + (network.deltaPressureKpa * 1000.0) / (density * gravity)

    if network.mode == "quadratic_k":
        q_m3h = flow_from_si(q_si, "m3/h")
        return base_static + max(0.0, network.quadCoeffK) * q_m3h * q_m3h

    if network.mode == "tabulated":
        pts = sorted(
            [p for p in network.customPoints if math.isfinite(p.q) and math.isfinite(p.h)],
            key=lambda p: p.q,
        )
        if len(pts) < 2 or q_user < pts[0].q or q_user > pts[-1].q:
            return None
        for i in range(len(pts) - 1):
            if pts[i].q <= q_user <= pts[i + 1].q:
                span = pts[i + 1].q - pts[i].q
                if span <= 0:
                    return pts[i].h
                frac = (q_user - pts[i].q) / span
                return pts[i].h + frac * (pts[i + 1].h - pts[i].h)
        return None

    d_m = network.pipeDiameterMm / 1000.0
    if d_m <= 0:
        return None
    if q_si == 0:
        return base_static
    area = math.pi * d_m * d_m / 4.0
    v = q_si / area
    re = (density * v * d_m) / max(1e-9, viscosity)
    rel_rough = max(0.0, network.roughnessMm / 1000.0) / d_m
    f = solve_colebrook_scalar(re, rel_rough)
    dyn = (v * v) / (2.0 * gravity)
    hf = f * (max(0.0, network.pipeLengthM) / d_m) * dyn
    hs = max(0.0, network.kSingular) * dyn
    return base_static + hf + hs


def _calculate_npsha_at_flow(
    q_user: float,
    q_unit: str,
    suction: SuctionSpecIn,
    density: float,
    viscosity: float,
    gravity: float,
) -> float:
    p_abs_pa = (suction.pAtmKpa + suction.pTankRelKpa) * 1000.0
    pv_pa = suction.vaporPressureKpa * 1000.0
    static_term = (p_abs_pa - pv_pa) / (density * gravity) + suction.zSuctionM

    if not suction.useDynamicSuctionLoss or not suction.suctionPipeDiameterMm or suction.suctionPipeDiameterMm <= 0:
        return static_term - suction.hfSuctionM

    q_si = max(0.0, flow_to_si(q_user, q_unit))
    if q_si == 0:
        return static_term
    d_m = suction.suctionPipeDiameterMm / 1000.0
    l_m = max(0.0, suction.suctionPipeLengthM or 0.0)
    eps = max(0.0, (suction.suctionRoughnessMm or 0.045) / 1000.0)
    k_sing = max(0.0, suction.suctionKSingular or 0.0)
    area = math.pi * d_m * d_m / 4.0
    v = q_si / area
    re = (density * v * d_m) / max(1e-9, viscosity)
    f = solve_colebrook_scalar(re, eps / d_m)
    hf_dyn = (f * (l_m / d_m) + k_sing) * ((v * v) / (2.0 * gravity))
    return static_term - hf_dyn


def analyze_pump_study_data(
    study: PumpStudyIn, gravity: float = 9.81, n_samples: int = 61
) -> dict[str, Any]:
    missing_data: list[str] = []
    valid_points, _, warnings = _hydrate_pump_points(study, gravity)
    npsha_zero = _calculate_npsha_at_flow(0.0, study.qUnit, study.suction, study.fluidDensityKgM3, study.fluidViscosityPaS, gravity)

    if len(valid_points) < 3:
        missing_data.append(
            f"Données insuffisantes : {len(valid_points)} point(s) (Q, H) saisi(s). Saisissez ou importez au moins 3 points constructeur ou expérimentaux pour ajuster H(Q) et déterminer le point de fonctionnement."
        )
        return sanitize_nested(
            {
                "canAnalyze": False,
                "missingData": missing_data,
                "warnings": warnings,
                "points": valid_points,
                "fitH": None,
                "fitP": None,
                "fitEta": None,
                "fitNpshr": None,
                "sampledPumpCurve": [],
                "operatingPoint": {
                    "found": False,
                    "qUser": None,
                    "qSi": None,
                    "hM": None,
                    "pHydKw": None,
                    "pAbsKw": None,
                    "etaPercent": None,
                    "npshrM": None,
                    "npshaM": npsha_zero,
                    "cavitationMarginM": None,
                    "bepQUser": None,
                    "bepEtaPercent": None,
                    "bepRatio": None,
                    "diagnostic": "Calcul impossible sans au moins 3 points de courbe H(Q).",
                },
                "npshaAtZeroFlowM": npsha_zero,
                "qMaxCavitationUser": None,
                "qMaxCavitationStrictUser": None,
            }
        )

    p_pts = [p for p in valid_points if p["pAbsKw"] is not None]
    eta_pts = [p for p in valid_points if p["etaPercent"] is not None]
    npsh_pts = [p for p in valid_points if p["npshrM"] is not None]

    if len(p_pts) < 3:
        missing_data.append("Puissance absorbée P_abs(Q) non fournie (ni rendement η permettant de la déduire).")
    if len(eta_pts) < 3:
        missing_data.append("Rendement η(Q) non calculable (< 3 points avec P_abs ou η).")
    if len(npsh_pts) < 3:
        missing_data.append("Courbe NPSHr(Q) constructeur absente (< 3 points).")

    fit_h = fit_polynomial_ols([p["qUser"] for p in valid_points], [p["hM"] for p in valid_points], min(2, len(valid_points) - 1))
    fit_p = fit_polynomial_ols([p["qUser"] for p in p_pts], [p["pAbsKw"] for p in p_pts], min(2, len(p_pts) - 1)) if len(p_pts) >= 3 else None
    fit_eta = fit_polynomial_ols([p["qUser"] for p in eta_pts], [p["etaPercent"] for p in eta_pts], min(3, len(eta_pts) - 1)) if len(eta_pts) >= 3 else None
    fit_npshr = fit_polynomial_ols([p["qUser"] for p in npsh_pts], [p["npshrM"] for p in npsh_pts], min(2, len(npsh_pts) - 1)) if len(npsh_pts) >= 3 else None

    q_min = valid_points[0]["qUser"]
    q_max = valid_points[-1]["qUser"]
    q_grid = np.linspace(q_min, q_max, n_samples)

    sampled_curve = []
    for q in q_grid:
        qf = float(q)
        h_val = evaluate_polynomial_scalar(fit_h["coefficients"], qf) if fit_h else 0.0
        h_net = _compute_network_head_m(qf, study.qUnit, study.network, study.fluidDensityKgM3, study.fluidViscosityPaS, gravity)
        p_abs = (
            max(0.0, evaluate_polynomial_scalar(fit_p["coefficients"], qf))
            if (fit_p and fit_p["xMin"] <= qf <= fit_p["xMax"])
            else None
        )
        eta_val = (
            max(0.0, min(100.0, evaluate_polynomial_scalar(fit_eta["coefficients"], qf)))
            if (fit_eta and fit_eta["xMin"] <= qf <= fit_eta["xMax"])
            else None
        )
        npshr_val = (
            max(0.0, evaluate_polynomial_scalar(fit_npshr["coefficients"], qf))
            if (fit_npshr and fit_npshr["xMin"] <= qf <= fit_npshr["xMax"])
            else None
        )
        npsha_val = _calculate_npsha_at_flow(qf, study.qUnit, study.suction, study.fluidDensityKgM3, study.fluidViscosityPaS, gravity)
        sampled_curve.append(
            {
                "q": qf,
                "h": h_val,
                "hNet": h_net,
                "pAbs": p_abs,
                "eta": eta_val,
                "npshr": npshr_val,
                "npshrWithMargin": (npshr_val + 0.5) if npshr_val is not None else None,
                "npsha": npsha_val,
            }
        )

    q_max_cav: float | None = None
    q_max_cav_strict: float | None = None
    if fit_npshr:
        def _find_cav_limit(margin: float) -> float | None:
            def fn(q_v: float) -> float:
                return _calculate_npsha_at_flow(
                    q_v, study.qUnit, study.suction, study.fluidDensityKgM3, study.fluidViscosityPaS, gravity
                ) - (max(0.0, evaluate_polynomial_scalar(fit_npshr["coefficients"], q_v)) + margin)

            scan = np.linspace(fit_npshr["xMin"], fit_npshr["xMax"], 121)
            prev_q = float(scan[0])
            prev_f = fn(prev_q)
            for q_v in scan[1:]:
                cur_f = fn(float(q_v))
                if prev_f >= 0.0 and cur_f <= 0.0:
                    return float(brentq(fn, prev_q, float(q_v), xtol=1e-7))
                prev_q = float(q_v)
                prev_f = cur_f
            return None

        q_max_cav = _find_cav_limit(0.5)
        q_max_cav_strict = _find_cav_limit(0.0)

    bep_q: float | None = None
    bep_eta: float | None = None
    if fit_eta:
        for q_v in np.linspace(fit_eta["xMin"], fit_eta["xMax"], 201):
            e_v = evaluate_polynomial_scalar(fit_eta["coefficients"], float(q_v))
            if bep_eta is None or e_v > bep_eta:
                bep_eta = e_v
                bep_q = float(q_v)

    op_point: dict[str, Any] = {
        "found": False,
        "qUser": None,
        "qSi": None,
        "hM": None,
        "pHydKw": None,
        "pAbsKw": None,
        "etaPercent": None,
        "globalEfficiencyPercent": None,
        "electricalPowerKw": None,
        "npshrM": None,
        "npshaM": npsha_zero,
        "cavitationMarginM": None,
        "bepQUser": bep_q,
        "bepEtaPercent": bep_eta,
        "bepRatio": None,
        "diagnostic": "",
    }

    if fit_h:
        def _diff_at(q_v: float) -> float | None:
            hp = evaluate_polynomial_scalar(fit_h["coefficients"], q_v)
            hn = _compute_network_head_m(q_v, study.qUnit, study.network, study.fluidDensityKgM3, study.fluidViscosityPaS, gravity)
            return None if hn is None else (hp - hn)

        scan_qs = np.linspace(q_min, q_max, 121)
        bracket: tuple[float, float] | None = None
        prev_q = float(scan_qs[0])
        prev_d = _diff_at(prev_q)
        for q_v in scan_qs[1:]:
            d = _diff_at(float(q_v))
            if prev_d is not None and d is not None:
                if abs(d) < 1e-7:
                    bracket = (float(q_v), float(q_v))
                    break
                if (prev_d >= 0.0 and d <= 0.0) or (prev_d <= 0.0 and d >= 0.0):
                    bracket = (prev_q, float(q_v))
                    break
            prev_q = float(q_v)
            prev_d = d

        if bracket is not None:
            q_op = bracket[0] if bracket[0] == bracket[1] else float(brentq(lambda q_v: _diff_at(q_v) or 0.0, bracket[0], bracket[1], xtol=1e-8))
            h_op = evaluate_polynomial_scalar(fit_h["coefficients"], q_op)
            q_si_op = flow_to_si(q_op, study.qUnit)
            p_hyd_op = (study.fluidDensityKgM3 * gravity * q_si_op * h_op) / 1000.0
            p_abs_op = evaluate_polynomial_scalar(fit_p["coefficients"], q_op) if (fit_p and fit_p["xMin"] <= q_op <= fit_p["xMax"]) else None
            eta_op = evaluate_polynomial_scalar(fit_eta["coefficients"], q_op) if (fit_eta and fit_eta["xMin"] <= q_op <= fit_eta["xMax"]) else None
            npshr_op = evaluate_polynomial_scalar(fit_npshr["coefficients"], q_op) if (fit_npshr and fit_npshr["xMin"] <= q_op <= fit_npshr["xMax"]) else None
            npsha_op = _calculate_npsha_at_flow(q_op, study.qUnit, study.suction, study.fluidDensityKgM3, study.fluidViscosityPaS, gravity)
            cav_margin = (npsha_op - npshr_op) if npshr_op is not None else None
            bep_ratio = (q_op / bep_q) if (bep_q and bep_q > 0) else None

            eta_trans = (study.transmissionEfficiencyPercent if study.transmissionEfficiencyPercent is not None else 100.0) / 100.0
            eta_motor = (study.motorEfficiencyPercent if study.motorEfficiencyPercent is not None else 100.0) / 100.0
            has_chain = (
                eta_op is not None
                and eta_op > 0
                and (study.motorEfficiencyPercent is not None or study.transmissionEfficiencyPercent is not None)
            )
            global_eff = (eta_op * eta_trans * eta_motor) if has_chain else None
            elec_kw = (
                p_hyd_op / (global_eff / 100.0)
                if (global_eff is not None and global_eff > 0)
                else (p_abs_op / (eta_trans * eta_motor) if (p_abs_op is not None and (study.motorEfficiencyPercent is not None or study.transmissionEfficiencyPercent is not None)) else None)
            )

            if cav_margin is not None and cav_margin < 0:
                warnings.append(
                    f"Risque critique de cavitation au point de fonctionnement : NPSHa ({npsha_op:.2f} m) < NPSHr ({npshr_op:.2f} m)."
                )
            elif cav_margin is not None and cav_margin < 0.5:
                warnings.append(
                    f"Marge de cavitation faible ({cav_margin:.2f} m < 0,50 m recommandé par les bonnes pratiques ISO 9906)."
                )
            if bep_ratio is not None and (bep_ratio < 0.7 or bep_ratio > 1.2):
                warnings.append(
                    f"Point de fonctionnement éloigné du BEP (Q/Q_BEP = {bep_ratio * 100:.0f} %) : vibrations, recirculation ou surcharge possibles hors plage 70 %–120 %."
                )

            op_point = {
                "found": True,
                "qUser": q_op,
                "qSi": q_si_op,
                "hM": h_op,
                "pHydKw": p_hyd_op,
                "pAbsKw": p_abs_op,
                "etaPercent": eta_op,
                "globalEfficiencyPercent": global_eff,
                "electricalPowerKw": elec_kw,
                "npshrM": npshr_op,
                "npshaM": npsha_op,
                "cavitationMarginM": cav_margin,
                "bepQUser": bep_q,
                "bepEtaPercent": bep_eta,
                "bepRatio": bep_ratio,
                "diagnostic": f"Intersection trouvée dans l’intervalle mesuré [{q_min}, {q_max}] {study.qUnit}.",
            }
        else:
            d_start = _diff_at(q_min)
            d_end = _diff_at(q_max)
            reason = "Aucune intersection trouvée dans le domaine de débit saisi (pas d’extrapolation silencieuse hors courbe)."
            if d_start is not None and d_start < 0 and d_end is not None and d_end < 0:
                reason = "La hauteur manométrique de la pompe reste inférieure à la courbe résistante du réseau sur tout le domaine saisi : débit nul ou clapet fermé."
            elif d_start is not None and d_start > 0 and d_end is not None and d_end > 0:
                reason = "La courbe de pompe reste au-dessus de la courbe du réseau jusqu’au débit maximal saisi (Q_op > Q_max mesuré : risque de fonctionnement en bout de courbe hors domaine validé)."
            warnings.append(reason)
            op_point["diagnostic"] = reason

    def _strip_fit(fit_dict: dict[str, Any] | None) -> dict[str, Any] | None:
        if fit_dict is None:
            return None
        return {
            "degree": fit_dict["degree"],
            "coefficients": fit_dict["coefficients"],
            "r2": fit_dict["r2"],
            "rmse": fit_dict["rmse"],
            "xMin": fit_dict["xMin"],
            "xMax": fit_dict["xMax"],
            "equationText": fit_dict["equationText"],
            "equationLatex": fit_dict["equationLatex"],
        }

    return sanitize_nested(
        {
            "canAnalyze": True,
            "missingData": missing_data,
            "warnings": warnings,
            "points": valid_points,
            "fitH": _strip_fit(fit_h),
            "fitP": _strip_fit(fit_p),
            "fitEta": _strip_fit(fit_eta),
            "fitNpshr": _strip_fit(fit_npshr),
            "sampledPumpCurve": sampled_curve,
            "operatingPoint": op_point,
            "npshaAtZeroFlowM": npsha_zero,
            "qMaxCavitationUser": q_max_cav,
            "qMaxCavitationStrictUser": q_max_cav_strict,
        }
    )


def compute_pump_efficiency_hill(fit_eta: dict[str, Any] | None, rated_speed_rpm: float, q_max: float) -> dict[str, Any] | None:
    if not fit_eta or rated_speed_rpm <= 0 or q_max <= 0:
        return None
    n_cols, n_rows = 24, 16
    q_min_grid = max(0.0, float(fit_eta["xMin"]) * 0.5)
    q_max_grid = max(float(fit_eta["xMax"]) * 1.2, q_max * 1.15)
    q_values = np.linspace(q_min_grid, q_max_grid, n_cols)
    n_min = round(rated_speed_rpm * 0.6)
    n_max = round(rated_speed_rpm * 1.25)
    speed_values = np.linspace(n_min, n_max, n_rows)

    eta_grid: list[list[float]] = []
    max_eta = 0.0
    min_eta = 100.0
    for n_val in speed_values:
        ratio = float(n_val) / rated_speed_rpm
        penalty = (1.0 - 0.08 * ((1.0 - ratio) ** 1.5)) if ratio < 1.0 else (1.0 - 0.02 * ((ratio - 1.0) ** 2))
        row: list[float] = []
        for q_val in q_values:
            q_hom = float(q_val) / max(0.1, ratio)
            raw_eta = evaluate_polynomial_scalar(fit_eta["coefficients"], q_hom)
            env = 1.0
            if q_hom < fit_eta["xMin"]:
                span = max(1.0, fit_eta["xMin"] or fit_eta["xMax"] * 0.2)
                env = max(0.0, 1.0 - ((fit_eta["xMin"] - q_hom) / span) ** 2)
            elif q_hom > fit_eta["xMax"]:
                span = max(1.0, fit_eta["xMax"] * 0.35)
                env = max(0.0, 1.0 - ((q_hom - fit_eta["xMax"]) / span) ** 2)
            clamped = max(0.0, min(96.0, raw_eta * penalty * env))
            max_eta = max(max_eta, clamped)
            min_eta = min(min_eta, clamped)
            row.append(clamped)
        eta_grid.append(row)

    return sanitize_nested(
        {
            "qValues": q_values.tolist(),
            "speedValues": speed_values.tolist(),
            "etaGrid": eta_grid,
            "maxEta": max(1.0, max_eta),
            "minEta": min_eta,
        }
    )


def simulate_centrifugal_live(
    study: PumpStudyIn, gravity: float = 9.81, n_samples: int = 61, include_hill_grid: bool = True
) -> dict[str, Any]:
    baseline = analyze_pump_study_data(study, gravity, n_samples)

    rated_rpm = study.ratedSpeedRpm if (study.ratedSpeedRpm and study.ratedSpeedRpm > 0) else 1450.0
    rated_dia = study.impellerDiameterMm if (study.impellerDiameterMm and study.impellerDiameterMm > 0) else 220.0
    eff_rpm = study.liveSpeedRpm if (study.liveSpeedRpm and study.liveSpeedRpm > 0) else rated_rpm
    eff_dia = study.liveImpellerDiameterMm if (study.liveImpellerDiameterMm and study.liveImpellerDiameterMm > 0) else rated_dia
    n_ratio = eff_rpm / rated_rpm
    d_ratio = eff_dia / rated_dia

    wear_pct = max(0.0, min(100.0, study.faults.wearRingWearPercent if study.faults else 0.0))
    air_pct = max(0.0, min(100.0, study.faults.airIngressPercent if study.faults else 0.0))
    u_w = wear_pct / 100.0
    u_a = air_pct / 100.0
    wear_clearance = 0.25 * (1.0 + 4.0 * u_w)
    vol_eff_factor = 1.0 - 0.28 * u_w
    head_air_factor = 1.0 if u_a == 0 else max(0.05, 1.0 - 0.85 * (u_a ** 1.15))
    head_fault_factor = (1.0 - 0.12 * u_w) * head_air_factor
    flow_fault_factor = vol_eff_factor * (1.0 if u_a == 0 else max(0.08, 1.0 - 0.75 * u_a))
    power_fault_factor = (1.0 + 0.05 * u_w) * max(0.15, 1.0 - 0.55 * u_a)
    has_fault = wear_pct > 0 or air_pct > 0

    diag_msgs: list[str] = []
    if wear_pct > 0:
        diag_msgs.append(
            f"Usure bagues {wear_pct:.0f} % (jeu radial {wear_clearance:.2f} mm) : fuites internes réduisant le rendement volumétrique de {(1.0 - vol_eff_factor) * 100:.1f} %."
        )
    if air_pct > 0:
        diag_msgs.append(
            f"Désamorçage critique ({air_pct:.0f} % d’air à l’aspiration) : effondrement de la hauteur manométrique (−{(1.0 - head_air_factor) * 100:.0f} %) et blocage de l’écoulement."
            if air_pct >= 65
            else f"Entrée d’air partielle ({air_pct:.0f} %) : poches diphasiques dans l’œil de roue dégradant H et Q."
        )

    fault_summary = {
        "wearRingWearPercent": wear_pct,
        "airIngressPercent": air_pct,
        "wearClearanceMm": wear_clearance,
        "volumetricEfficiencyFactor": vol_eff_factor,
        "headFaultFactor": head_fault_factor,
        "powerFaultFactor": power_fault_factor,
        "flowFaultFactor": flow_fault_factor,
        "hasActiveFault": has_fault,
        "diagnosticMessages": diag_msgs,
    }

    is_nom = abs(n_ratio - 1.0) < 1e-9 and abs(d_ratio - 1.0) < 1e-9
    if is_nom and not has_fault:
        effective = baseline
    else:
        q_aff = n_ratio * d_ratio
        h_aff = (n_ratio ** 2) * (d_ratio ** 2)
        p_aff = (n_ratio ** 3) * (d_ratio ** 3)
        scaled_points = []
        for pt in study.points:
            pt_copy = pt.model_copy()
            pt_copy.q = pt.q * q_aff * flow_fault_factor if pt.q is not None else None
            pt_copy.h = pt.h * h_aff * head_fault_factor if pt.h is not None else None
            pt_copy.pAbs = pt.pAbs * p_aff * power_fault_factor if pt.pAbs is not None else None
            pt_copy.etaPercent = (
                pt.etaPercent * ((flow_fault_factor * head_fault_factor) / power_fault_factor)
                if pt.etaPercent is not None
                else None
            )
            pt_copy.npshr = pt.npshr * h_aff if pt.npshr is not None else None
            scaled_points.append(pt_copy)
        transformed = study.model_copy(
            update={"ratedSpeedRpm": eff_rpm, "impellerDiameterMm": eff_dia, "points": scaled_points}
        )
        effective = analyze_pump_study_data(transformed, gravity, n_samples)
        if diag_msgs:
            effective["warnings"] = diag_msgs + effective["warnings"]

    hill_grid = None
    if include_hill_grid and effective.get("fitEta"):
        max_q = max([p["qUser"] for p in effective["points"]] or [10.0])
        hill_grid = compute_pump_efficiency_hill(effective["fitEta"], rated_rpm, max_q)

    return sanitize_nested(
        {
            "x": [pt["q"] for pt in effective["sampledPumpCurve"]],
            "y": [pt["h"] for pt in effective["sampledPumpCurve"]],
            "baseline": baseline,
            "effective": effective,
            "effectiveSpeedRpm": eff_rpm,
            "effectiveDiameterMm": eff_dia,
            "nRatio": n_ratio,
            "dRatio": d_ratio,
            "faultSummary": fault_summary,
            "efficiencyHillGrid": hill_grid,
        }
    )


def compute_pump_affinity_curves(
    study: PumpStudyIn,
    target_speed_rpm: float,
    target_diameter_mm: float,
    trimming_model: str = "constant_width_trim",
    gravity: float = 9.81,
    n_samples: int = 51,
) -> dict[str, Any]:
    warnings: list[str] = []
    assumptions: list[str] = []
    valid_points, _, _ = _hydrate_pump_points(study, gravity)

    if len(valid_points) < 3:
        return {
            "valid": False,
            "warnings": ["Au moins 3 points (Q, H) sont nécessaires pour appliquer les lois d’affinité."],
            "assumptions": [],
            "transformedPoints": [],
            "networkPoints": [],
            "fitH": None,
            "x": [],
            "y": [],
        }

    if not study.ratedSpeedRpm or study.ratedSpeedRpm <= 0 or target_speed_rpm <= 0:
        return {
            "valid": False,
            "warnings": ["Vitesse nominale N₁ ou vitesse cible N₂ manquante ou invalide (> 0 tr/min requise)."],
            "assumptions": [],
            "transformedPoints": [],
            "networkPoints": [],
            "fitH": None,
            "x": [],
            "y": [],
        }

    n_ratio = target_speed_rpm / study.ratedSpeedRpm
    has_dia = bool(study.impellerDiameterMm and study.impellerDiameterMm > 0 and target_diameter_mm > 0)
    d_ratio = (target_diameter_mm / study.impellerDiameterMm) if has_dia else 1.0

    if not has_dia and target_diameter_mm != (study.impellerDiameterMm or target_diameter_mm):
        warnings.append("Diamètre nominal D₁ non renseigné : seul le rapport de vitesse N₂/N₁ a été appliqué.")
    if n_ratio < 0.5 or n_ratio > 1.25:
        warnings.append(
            f"Rapport de vitesse N₂/N₁ = {n_ratio:.2f} hors plage recommandée [0,50 ; 1,25] : les pertes mécaniques fixes et la chute du nombre de Reynolds altèrent le rendement réel."
        )
    if has_dia and abs(d_ratio - 1.0) > 1e-4:
        if d_ratio > 1.0:
            warnings.append(
                f"Diamètre cible D₂ > D₁ (D₂/D₁ = {d_ratio:.3f}) : il n’est pas physiquement possible d’usiner une roue vers un diamètre plus grand sans changer de corps de pompe."
            )
        elif d_ratio < 0.85:
            warnings.append(
                f"Rognage important (D₂/D₁ = {d_ratio:.3f} < 0,85, soit > 15 % de réduction) : la loi d’affinité sur le rognage devient imprécise et le rendement η chute sensiblement."
            )

    q_scale = n_ratio * d_ratio if trimming_model == "constant_width_trim" else n_ratio * (d_ratio ** 3)
    h_scale = (n_ratio ** 2) * (d_ratio ** 2)
    p_scale = (n_ratio ** 3) * (d_ratio ** 3) if trimming_model == "constant_width_trim" else (n_ratio ** 3) * (d_ratio ** 5)
    npsh_scale = (n_ratio ** 2) * (d_ratio ** 2)

    assumptions.append(
        f"Rapport de vitesse appliqué : N₂/N₁ = {n_ratio:.3f} ({target_speed_rpm} / {study.ratedSpeedRpm} tr/min)."
    )
    if has_dia:
        assumptions.append(
            f"Rognage à largeur de sortie b₂ constante (D₂/D₁ = {d_ratio:.3f}) : Q ∝ (N₂/N₁)(D₂/D₁), H ∝ (N₂/N₁)²(D₂/D₁)², P ∝ (N₂/N₁)³(D₂/D₁)³."
            if trimming_model == "constant_width_trim"
            else f"Similitude géométrique complète 3D (D₂/D₁ = {d_ratio:.3f}) : Q ∝ (N₂/N₁)(D₂/D₁)³, H ∝ (N₂/N₁)²(D₂/D₁)², P ∝ (N₂/N₁)³(D₂/D₁)⁵."
        )
    assumptions.append(
        "Hypothèse de similitude : le rendement hydraulique est supposé conservé aux points homologues pour de faibles variations, et le fluide reste identique sans cavitation."
    )

    transformed_points = [
        {
            "q": pt["qUser"] * q_scale,
            "h": pt["hM"] * h_scale,
            "pAbs": pt["pAbsKw"] * p_scale if pt["pAbsKw"] is not None else None,
            "etaPercent": pt["etaPercent"],
            "npshr": pt["npshrM"] * npsh_scale if pt["npshrM"] is not None else None,
        }
        for pt in valid_points
    ]

    fit_h = fit_polynomial_ols(
        [p["q"] for p in transformed_points],
        [p["h"] for p in transformed_points],
        min(2, len(transformed_points) - 1),
        n_points=n_samples,
    )

    net_points = []
    for pt in transformed_points:
        hn = _compute_network_head_m(pt["q"], study.qUnit, study.network, study.fluidDensityKgM3, study.fluidViscosityPaS, gravity)
        if hn is not None:
            net_points.append({"x": pt["q"], "y": hn})

    return sanitize_nested(
        {
            "valid": True,
            "warnings": warnings,
            "assumptions": assumptions,
            "transformedPoints": transformed_points,
            "networkPoints": net_points,
            "fitH": {
                "degree": fit_h["degree"],
                "coefficients": fit_h["coefficients"],
                "r2": fit_h["r2"],
                "rmse": fit_h["rmse"],
                "xMin": fit_h["xMin"],
                "xMax": fit_h["xMax"],
                "equationText": fit_h["equationText"],
                "equationLatex": fit_h["equationLatex"],
            }
            if fit_h
            else None,
            "x": [p["q"] for p in transformed_points],
            "y": [p["h"] for p in transformed_points],
        }
    )


def compute_pump_combine_curves(
    study_a: PumpStudyIn, study_b: PumpStudyIn, gravity: float = 9.81, n_samples: int = 41
) -> dict[str, Any]:
    pump_a = analyze_pump_study_data(study_a, gravity, n_samples)
    pump_b = analyze_pump_study_data(study_b, gravity, n_samples)

    fit_a = pump_a.get("fitH")
    fit_b = pump_b.get("fitH")

    # Series
    series_warnings: list[str] = []
    series_points: list[dict[str, float]] = []
    if not fit_a or not fit_b:
        series_warnings.append("Les deux pompes doivent disposer d’au moins 3 points (Q, H) valides pour l’association en série.")
    else:
        q_min = max(fit_a["xMin"], fit_b["xMin"])
        q_max = min(fit_a["xMax"], fit_b["xMax"])
        if q_max <= q_min:
            series_warnings.append("Les plages de débit des deux pompes ne se recouvrent pas : impossible de tracer la série sans extrapolation.")
        else:
            for q in np.linspace(q_min, q_max, n_samples):
                qf = float(q)
                h = evaluate_polynomial_scalar(fit_a["coefficients"], qf) + evaluate_polynomial_scalar(fit_b["coefficients"], qf)
                series_points.append({"q": qf, "h": h})
            series_warnings.append(
                f"Association en série calculée strictement sur le domaine de débit commun [{q_min:.2f} ; {q_max:.2f}]. Vérifiez la tenue en pression des corps de pompe en aval."
            )

    # Parallel
    parallel_warnings: list[str] = []
    parallel_points: list[dict[str, float]] = []
    if not fit_a or not fit_b:
        parallel_warnings.append("Les deux pompes doivent disposer d’au moins 3 points (Q, H) valides pour l’association en parallèle.")
    else:
        def _sample_inverse(fit: dict[str, Any], h_target: float) -> float | None:
            h_min_q = evaluate_polynomial_scalar(fit["coefficients"], fit["xMin"])
            h_max_q = evaluate_polynomial_scalar(fit["coefficients"], fit["xMax"])
            h_high = max(h_min_q, h_max_q)
            h_low = min(h_min_q, h_max_q)
            if h_target > h_high:
                return 0.0
            if h_target < h_low:
                return None
            qs = np.linspace(fit["xMin"], fit["xMax"], 121)
            hs = [evaluate_polynomial_scalar(fit["coefficients"], float(qv)) for qv in qs]
            best_idx = int(np.argmin(np.abs(np.array(hs) - h_target)))
            return float(qs[best_idx])

        h_a0 = evaluate_polynomial_scalar(fit_a["coefficients"], fit_a["xMin"])
        h_a1 = evaluate_polynomial_scalar(fit_a["coefficients"], fit_a["xMax"])
        h_b0 = evaluate_polynomial_scalar(fit_b["coefficients"], fit_b["xMin"])
        h_b1 = evaluate_polynomial_scalar(fit_b["coefficients"], fit_b["xMax"])
        h_min = max(min(h_a0, h_a1), min(h_b0, h_b1))
        h_max = max(h_a0, h_a1, h_b0, h_b1)
        if h_max <= h_min:
            parallel_warnings.append("Impossible d’établir une plage de hauteur commune valide pour les deux pompes.")
        else:
            for h_t in np.linspace(h_min, h_max, n_samples):
                q1 = _sample_inverse(fit_a, float(h_t))
                q2 = _sample_inverse(fit_b, float(h_t))
                if q1 is not None and q2 is not None:
                    parallel_points.append({"q": q1 + q2, "h": float(h_t)})
            parallel_points.sort(key=lambda item: item["q"])
            if abs(h_a0 - h_b0) > 0.05 * max(h_a0, h_b0):
                parallel_warnings.append(
                    "Hauteurs à débit minimal différentes entre les deux pompes : au-dessus de la hauteur maximale de la plus faible pompe, son clapet anti-retour se ferme (Q = 0)."
                )

    ref_pts = parallel_points if parallel_points else [{"q": p["q"], "h": p["h"]} for p in pump_a["sampledPumpCurve"]]
    network_points = []
    for pt in ref_pts:
        hn = _compute_network_head_m(pt["q"], study_a.qUnit, study_a.network, study_a.fluidDensityKgM3, study_a.fluidViscosityPaS, gravity)
        if hn is not None:
            network_points.append({"x": pt["q"], "y": hn})

    return sanitize_nested(
        {
            "x": [p["q"] for p in parallel_points],
            "y": [p["h"] for p in parallel_points],
            "pumpA": pump_a,
            "pumpB": pump_b,
            "series": {"points": series_points, "warnings": series_warnings},
            "parallel": {"points": parallel_points, "warnings": parallel_warnings},
            "networkPoints": network_points,
        }
    )
