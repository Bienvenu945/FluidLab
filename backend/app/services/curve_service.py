from typing import Any

from app.core.exceptions import CurveDomainError, ScientificComputationError
from app.engines.interpolation_engine import (
    compute_pump_affinity_curves,
    compute_pump_combine_curves,
    compute_regression_endpoint,
    simulate_centrifugal_live,
)
from app.engines.numerical_engine import (
    compute_generic_math_curve,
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
)
from app.schemas.curve import (
    CompressorRequest,
    GenericCurveRequest,
    HydraulicProfileRequest,
    MoodyRequest,
    PipeSweepRequest,
    PumpAffinityRequest,
    PumpCombineRequest,
    PumpFamilyRequest,
    PumpStudyRequest,
    RegressionRequest,
    TurbineRequest,
    VenturiSweepRequest,
)


class CurveService:
    """Orchestrates scientific curve requests across numerical and interpolation engines."""

    SUPPORTED_COURBE_TYPES = (
        "sine",
        "cosine",
        "polynomial",
        "exponential",
        "logarithmic",
        "rational",
        "gaussian",
        "damped_oscillation",
        "moody",
        "hydraulic_profile",
        "pipe_head_loss",
        "venturi_calibration",
    )

    def generate_courbe(
        self,
        curve_type: str,
        xmin: float = 0.0,
        xmax: float = 10.0,
        points: int = 200,
        amplitude: float = 1.0,
        frequency: float = 1.0,
        phase: float = 0.0,
        offset: float = 0.0,
        damping: float = 0.2,
        degree: int = 2,
        coefficients: list[float] | None = None,
        pole: float = 0.0,
        relative_roughness: float | None = None,
    ) -> dict[str, Any]:
        if curve_type in (
            "sine",
            "cosine",
            "polynomial",
            "exponential",
            "logarithmic",
            "rational",
            "gaussian",
            "damped_oscillation",
        ):
            req = GenericCurveRequest(
                type=curve_type,  # type: ignore[arg-type]
                xmin=xmin,
                xmax=xmax,
                points=points,
                amplitude=amplitude,
                frequency=frequency,
                phase=phase,
                offset=offset,
                damping=damping,
                degree=degree,
                coefficients=coefficients,
                pole=pole,
            )
            return compute_generic_math_curve(req)

        if curve_type == "moody":
            re_min = max(100.0, xmin) if xmin > 0 else 500.0
            re_max = max(re_min * 10.0, xmax) if xmax > 1000.0 else 1e8
            return compute_moody_diagram(
                MoodyRequest(
                    relative_roughness=relative_roughness if relative_roughness is not None else 0.0005,
                    re_min=re_min,
                    re_max=re_max,
                    n_points=max(12, min(points, 500)),
                )
            )

        if curve_type == "hydraulic_profile":
            return compute_hydraulic_profile(
                HydraulicProfileRequest(
                    length_m=max(0.5, xmax - xmin if xmax > xmin else 20.0),
                    n_points=max(5, min(points, 1000)),
                )
            )

        if curve_type == "pipe_head_loss":
            q_min = max(0.0, xmin)
            q_max = max(q_min + 1.0, xmax)
            return compute_pipe_sweep(
                PipeSweepRequest(q_min_ls=q_min, q_max_ls=q_max, n_points=max(2, min(points, 1000)))
            )

        if curve_type == "venturi_calibration":
            q_min = max(0.0, xmin)
            q_max = max(q_min + 1.0, xmax)
            return compute_venturi_sweep(
                VenturiSweepRequest(q_min_ls=q_min, q_max_ls=q_max, n_points=max(2, min(points, 1000)))
            )

        raise CurveDomainError(
            f"Type de courbe inconnu '{curve_type}'. Types supportés : {', '.join(self.SUPPORTED_COURBE_TYPES)}."
        )

    def compute_regression(self, req: RegressionRequest) -> dict[str, Any]:
        return compute_regression_endpoint(req)

    def compute_moody(self, req: MoodyRequest) -> dict[str, Any]:
        return compute_moody_diagram(req)

    def compute_hydraulic_profile(self, req: HydraulicProfileRequest) -> dict[str, Any]:
        return compute_hydraulic_profile(req)

    def compute_pipe_sweep(self, req: PipeSweepRequest) -> dict[str, Any]:
        return compute_pipe_sweep(req)

    def compute_venturi_sweep(self, req: VenturiSweepRequest) -> dict[str, Any]:
        return compute_venturi_sweep(req)

    def compute_pump_study(self, req: PumpStudyRequest) -> dict[str, Any]:
        return simulate_centrifugal_live(
            req.study,
            gravity=req.gravity,
            n_samples=req.n_samples,
            include_hill_grid=req.include_hill_grid,
        )

    def compute_pump_affinity(self, req: PumpAffinityRequest) -> dict[str, Any]:
        return compute_pump_affinity_curves(
            req.study,
            target_speed_rpm=req.target_speed_rpm,
            target_diameter_mm=req.target_diameter_mm,
            trimming_model=req.trimming_model,
            gravity=req.gravity,
            n_samples=req.n_samples,
        )

    def compute_pump_combine(self, req: PumpCombineRequest) -> dict[str, Any]:
        return compute_pump_combine_curves(
            req.study_a,
            req.study_b,
            gravity=req.gravity,
            n_samples=req.n_samples,
        )

    def compute_pump_family(self, req: PumpFamilyRequest) -> dict[str, Any]:
        if req.family == "gear":
            return evaluate_gear_pump(req.spec, gravity=req.gravity, n_points=req.n_points or 25)
        if req.family == "piston":
            return evaluate_piston_pump(req.spec, gravity=req.gravity, n_points=req.n_points or 73)
        if req.family == "axial":
            return evaluate_axial_pump(req.spec, gravity=req.gravity, n_points=req.n_points or 30)
        raise ScientificComputationError(f"Famille de pompe non gérée : {req.family}")

    def compute_turbine(self, req: TurbineRequest) -> dict[str, Any]:
        if req.type == "pelton":
            return evaluate_pelton_turbine(req.spec, gravity=req.gravity)
        if req.type == "francis":
            return evaluate_francis_turbine(req.spec, gravity=req.gravity)
        if req.type == "kaplan":
            return evaluate_kaplan_turbine(req.spec, gravity=req.gravity)
        raise ScientificComputationError(f"Type de turbine non géré : {req.type}")

    def compute_compressor(self, req: CompressorRequest) -> dict[str, Any]:
        if req.type == "piston":
            return evaluate_piston_compressor(req.spec)
        if req.type == "screw":
            return evaluate_screw_compressor(req.spec)
        if req.type == "centrifugal":
            return evaluate_centrifugal_compressor(req.spec)
        raise ScientificComputationError(f"Type de compresseur non géré : {req.type}")


curve_service = CurveService()
