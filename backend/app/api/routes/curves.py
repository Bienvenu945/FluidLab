from typing import Any

from fastapi import APIRouter, Query
from pydantic import ValidationError

from app.core.exceptions import CurveDomainError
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
    StandardCurveResponse,
    TurbineRequest,
    VenturiSweepRequest,
)
from app.services.curve_service import curve_service

router = APIRouter(tags=["Scientific Curves"])


@router.get("/api/courbe", response_model=StandardCurveResponse)
def get_courbe(
    type: str = Query(
        default="sine",
        description="Type de courbe (sine, cosine, polynomial, exponential, logarithmic, rational, gaussian, damped_oscillation, moody, hydraulic_profile, pipe_head_loss, venturi_calibration).",
    ),
    xmin: float = Query(default=0.0, description="Borne inférieure du domaine."),
    xmax: float = Query(default=10.0, description="Borne supérieure du domaine."),
    points: int = Query(default=200, ge=2, le=10000, description="Nombre d'échantillons."),
    amplitude: float = Query(default=1.0, ge=-1e6, le=1e6),
    frequency: float = Query(default=1.0, ge=-1e4, le=1e4),
    phase: float = Query(default=0.0, ge=-1e4, le=1e4),
    offset: float = Query(default=0.0, ge=-1e6, le=1e6),
    damping: float = Query(default=0.2, ge=0.0, le=1e3),
    degree: int = Query(default=2, ge=0, le=8),
    pole: float = Query(default=0.0, ge=-1e6, le=1e6),
    relative_roughness: float | None = Query(default=None, ge=0.0, le=0.5),
) -> dict[str, Any]:
    if type not in curve_service.SUPPORTED_COURBE_TYPES:
        raise CurveDomainError(
            f"Type de courbe inconnu '{type}'. Types supportés : {', '.join(curve_service.SUPPORTED_COURBE_TYPES)}."
        )
    if xmin >= xmax:
        raise CurveDomainError("xmin doit être strictement inférieur à xmax.")
    try:
        return curve_service.generate_courbe(
            curve_type=type,
            xmin=xmin,
            xmax=xmax,
            points=points,
            amplitude=amplitude,
            frequency=frequency,
            phase=phase,
            offset=offset,
            damping=damping,
            degree=degree,
            pole=pole,
            relative_roughness=relative_roughness,
        )
    except ValidationError as exc:
        raise CurveDomainError(str(exc)) from exc


@router.post("/api/courbe", response_model=StandardCurveResponse)
def post_courbe(req: GenericCurveRequest) -> dict[str, Any]:
    return curve_service.generate_courbe(
        curve_type=req.type,
        xmin=req.xmin,
        xmax=req.xmax,
        points=req.points,
        amplitude=req.amplitude,
        frequency=req.frequency,
        phase=req.phase,
        offset=req.offset,
        damping=req.damping,
        degree=req.degree,
        coefficients=req.coefficients,
        pole=req.pole,
    )


@router.post("/api/curves/regression")
def post_regression(req: RegressionRequest) -> dict[str, Any]:
    return curve_service.compute_regression(req)


@router.post("/api/curves/moody")
def post_moody(req: MoodyRequest) -> dict[str, Any]:
    return curve_service.compute_moody(req)


@router.post("/api/curves/hydraulic-profile")
def post_hydraulic_profile(req: HydraulicProfileRequest) -> dict[str, Any]:
    return curve_service.compute_hydraulic_profile(req)


@router.post("/api/curves/pipe-sweep")
def post_pipe_sweep(req: PipeSweepRequest) -> dict[str, Any]:
    return curve_service.compute_pipe_sweep(req)


@router.post("/api/curves/venturi-sweep")
def post_venturi_sweep(req: VenturiSweepRequest) -> dict[str, Any]:
    return curve_service.compute_venturi_sweep(req)


@router.post("/api/curves/pump-study")
def post_pump_study(req: PumpStudyRequest) -> dict[str, Any]:
    return curve_service.compute_pump_study(req)


@router.post("/api/curves/pump-affinity")
def post_pump_affinity(req: PumpAffinityRequest) -> dict[str, Any]:
    return curve_service.compute_pump_affinity(req)


@router.post("/api/curves/pump-combine")
def post_pump_combine(req: PumpCombineRequest) -> dict[str, Any]:
    return curve_service.compute_pump_combine(req)


@router.post("/api/curves/pump-family")
def post_pump_family(req: PumpFamilyRequest) -> dict[str, Any]:
    return curve_service.compute_pump_family(req)


@router.post("/api/curves/turbine")
def post_turbine(req: TurbineRequest) -> dict[str, Any]:
    return curve_service.compute_turbine(req)


@router.post("/api/curves/compressor")
def post_compressor(req: CompressorRequest) -> dict[str, Any]:
    return curve_service.compute_compressor(req)
