import math
from pathlib import Path
import sys

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.engines.interpolation_engine import (  # noqa: E402
    compute_pump_affinity_curves,
    compute_pump_combine_curves,
    compute_regression_endpoint,
    simulate_centrifugal_live,
)
from app.engines.numerical_engine import (  # noqa: E402
    compute_hydraulic_profile,
    compute_moody_diagram,
    compute_pipe_sweep,
    compute_venturi_sweep,
    evaluate_axial_pump,
    evaluate_centrifugal_compressor,
    evaluate_francis_turbine,
    evaluate_gear_pump,
    evaluate_kaplan_turbine,
    evaluate_pelton_turbine,
    evaluate_piston_compressor,
    evaluate_piston_pump,
    evaluate_screw_compressor,
    solve_colebrook_scalar,
)
from app.schemas.curve import (  # noqa: E402
    HydraulicProfileRequest,
    MoodyRequest,
    PipeSweepRequest,
    PumpCurvePointIn,
    PumpStudyIn,
    RegressionRequest,
    VenturiSweepRequest,
)


def _sample_pump_study() -> PumpStudyIn:
    return PumpStudyIn(
        id="ksb-test",
        name="KSB Etanorm",
        qUnit="m3/h",
        pUnit="kW",
        fluidDensityKgM3=998.2,
        fluidViscosityPaS=1.002e-3,
        ratedSpeedRpm=1450.0,
        impellerDiameterMm=220.0,
        points=[
            PumpCurvePointIn(id="p1", q=0.0, h=42.0, pAbs=3.2, npshr=1.2),
            PumpCurvePointIn(id="p2", q=25.0, h=39.8, pAbs=4.8, npshr=1.4),
            PumpCurvePointIn(id="p3", q=50.0, h=34.5, pAbs=6.4, npshr=2.0),
            PumpCurvePointIn(id="p4", q=75.0, h=26.0, pAbs=7.5, npshr=3.1),
            PumpCurvePointIn(id="p5", q=100.0, h=14.0, pAbs=8.2, npshr=4.8),
        ],
    )


def test_colebrook_poiseuille_and_turbulent():
    f_lam = solve_colebrook_scalar(1000.0, 0.001)
    assert math.isclose(f_lam, 0.064, rel_tol=1e-9)

    f_turb = solve_colebrook_scalar(1e5, 0.0005)
    assert 0.018 < f_turb < 0.022

    moody = compute_moody_diagram(MoodyRequest(relative_roughness=0.001, n_points=32))
    assert len(moody["bands"]) == 11
    assert len(moody["laminar"]["re"]) == 18
    assert moody["active_f"] is not None and len(moody["active_f"]) == 32


def test_regression_exact_quadratic():
    reg = compute_regression_endpoint(
        RegressionRequest(
            x_data=[0.0, 1.0, 2.0, 3.0, 4.0],
            y_data=[1.0, 3.0, 7.0, 13.0, 21.0],
            degree=2,
            n_points=21,
        )
    )
    assert reg["valid"] is True
    assert reg["fit"]["r2"] > 0.999999
    assert reg["fit"]["rmse"] < 1e-8
    assert len(reg["points"]) == 21


def test_hydraulic_profile_pipe_sweep_and_venturi():
    prof = compute_hydraulic_profile(HydraulicProfileRequest(geometry="venturi", n_points=41))
    assert len(prof["points"]) == 41
    assert prof["throatVelocityMs"] > prof["points"][0]["velocityMs"]

    pipe = compute_pipe_sweep(PipeSweepRequest(q_min_ls=5.0, q_max_ls=50.0, n_points=20))
    assert len(pipe["points"]) == 20
    assert pipe["points"][-1]["y"] > pipe["points"][0]["y"]

    vent = compute_venturi_sweep(VenturiSweepRequest(d1_mm=100.0, d2_mm=50.0, n_points=25))
    assert len(vent["points"]) == 25
    assert vent["points"][-1]["y"] > vent["points"][0]["y"]


def test_centrifugal_pump_study_affinity_and_combine():
    study = _sample_pump_study()
    live = simulate_centrifugal_live(study, n_samples=51, include_hill_grid=True)
    eff = live["effective"]
    assert eff["canAnalyze"] is True
    assert eff["operatingPoint"]["found"] is True
    assert 20.0 < eff["operatingPoint"]["qUser"] < 100.0
    assert len(eff["sampledPumpCurve"]) == 51
    assert live["efficiencyHillGrid"] is not None
    assert len(live["efficiencyHillGrid"]["etaGrid"]) == 16

    aff = compute_pump_affinity_curves(study, target_speed_rpm=1750.0, target_diameter_mm=220.0)
    assert aff["valid"] is True
    assert aff["transformedPoints"][0]["h"] > study.points[0].h

    comb = compute_pump_combine_curves(study, study)
    assert len(comb["series"]["points"]) > 10
    assert len(comb["parallel"]["points"]) > 10
    assert comb["series"]["points"][0]["h"] > study.points[0].h * 1.8


def test_positive_displacement_axial_turbines_and_compressors():
    gear = evaluate_gear_pump({"displacementCm3PerRev": 25.0, "speedRpm": 1450.0, "deltaPressureBar": 80.0})
    assert len(gear["pressureSweepCurve"]) == 25
    assert gear["qNetLMin"] > 0

    piston_p = evaluate_piston_pump({"cylinderCount": 3, "actingMode": "single", "speedRpm": 320.0})
    assert len(piston_p["kinematicWaveform"]) == 73
    assert piston_p["pulsationIndexPercent"] > 0

    axial = evaluate_axial_pump({"tipDiameterMm": 360.0, "speedRpm": 980.0, "bladePitchDeg": 22.0})
    assert len(axial["curvePoints"]) == 30
    assert axial["operatingPoint"]["found"] is True

    for fn in (evaluate_pelton_turbine, evaluate_francis_turbine, evaluate_kaplan_turbine):
        res = fn({})
        assert res["shaftPowerKw"] > 0
        assert len(res["efficiencyCurve"]) >= 18
        assert len(res["hillGrid"]["zGrid"]) == 11

    piston_c = evaluate_piston_compressor({"p1Bar": 1.0, "p2Bar": 6.0})
    assert len(piston_c["diagrams"]["pvCurve"]) == 73
    assert len(piston_c["diagrams"]["tsReal"]) >= 2

    screw_c = evaluate_screw_compressor({"p1Bar": 1.0, "p2Bar": 7.5})
    assert len(screw_c["diagrams"]["pvCurve"]) >= 18

    cent_c = evaluate_centrifugal_compressor({"p1Bar": 1.013, "speedRpm": 14500.0})
    assert len(cent_c["centrifugalMap"]["activeCurve"]) == 28
    assert len(cent_c["centrifugalMap"]["surgeLine"]) == 6
