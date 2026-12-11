from typing import Any, Literal
from pydantic import BaseModel, Field, model_validator


GenericCurveType = Literal[
    "sine",
    "cosine",
    "polynomial",
    "exponential",
    "logarithmic",
    "rational",
    "gaussian",
    "damped_oscillation",
]


class NamedCurveSeries(BaseModel):
    id: str
    name: str
    x: list[float | None]
    y: list[float | None]
    color: str | None = None
    mode: Literal["line", "scatter", "line+markers"] = "line"
    dashed: bool = False
    stroke_width: float | None = None
    labels: list[str | None] | None = None


class CurveMarkerOut(BaseModel):
    x: float
    y: float
    label: str
    color: str = "#059669"


class StandardCurveResponse(BaseModel):
    x: list[float | None]
    y: list[float | None]
    series: list[NamedCurveSeries] = Field(default_factory=list)
    markers: list[CurveMarkerOut] = Field(default_factory=list)
    meta: dict[str, Any] = Field(default_factory=dict)


class GenericCurveRequest(BaseModel):
    type: GenericCurveType = "sine"
    xmin: float = 0.0
    xmax: float = 10.0
    points: int = Field(default=200, ge=2, le=10000)
    amplitude: float = Field(default=1.0, ge=-1e6, le=1e6)
    frequency: float = Field(default=1.0, ge=-1e4, le=1e4)
    phase: float = Field(default=0.0, ge=-1e4, le=1e4)
    offset: float = Field(default=0.0, ge=-1e6, le=1e6)
    damping: float = Field(default=0.2, ge=0.0, le=1e3)
    degree: int = Field(default=2, ge=0, le=8)
    coefficients: list[float] | None = None
    pole: float = Field(default=0.0, ge=-1e6, le=1e6)

    @model_validator(mode="after")
    def check_bounds(self) -> "GenericCurveRequest":
        if self.xmin >= self.xmax:
            raise ValueError("xmin doit être strictement inférieur à xmax.")
        return self


class RegressionRequest(BaseModel):
    x_data: list[float | None] = Field(min_length=2, max_length=10000)
    y_data: list[float | None] = Field(min_length=2, max_length=10000)
    degree: int = Field(default=2, ge=1, le=4)
    n_points: int = Field(default=51, ge=2, le=2000)
    xmin: float | None = None
    xmax: float | None = None

    @model_validator(mode="after")
    def check_lengths(self) -> "RegressionRequest":
        if len(self.x_data) != len(self.y_data):
            raise ValueError("x_data et y_data doivent avoir la même longueur.")
        return self


class MoodyRequest(BaseModel):
    relative_roughness: float | None = Field(default=None, ge=0.0, le=0.5)
    re_min: float = Field(default=500.0, ge=1.0, le=1e7)
    re_max: float = Field(default=1e8, ge=100.0, le=1e10)
    n_points: int = Field(default=48, ge=8, le=500)
    roughness_bands: list[float] | None = None


class HydraulicProfileRequest(BaseModel):
    geometry: Literal["straight", "venturi", "elbow90", "sudden_expansion", "sphere_obstacle"] = "straight"
    density_kg_m3: float = Field(default=998.2, gt=0.0, le=30000.0)
    viscosity_pa_s: float = Field(default=1.002e-3, gt=0.0, le=10000.0)
    diameter_m: float = Field(default=0.1, gt=0.0, le=50.0)
    secondary_diameter_m: float | None = Field(default=None, gt=0.0, le=50.0)
    length_m: float = Field(default=20.0, ge=0.01, le=100000.0)
    roughness_m: float = Field(default=0.000045, ge=0.0, le=1.0)
    flow_rate_m3_s: float = Field(default=0.012, ge=0.0, le=1000.0)
    p_inlet_kpa: float = Field(default=200.0, ge=-1000.0, le=1e6)
    z_inlet_m: float = Field(default=0.0, ge=-10000.0, le=10000.0)
    z_outlet_m: float = Field(default=0.0, ge=-10000.0, le=10000.0)
    k_singular: float = Field(default=0.0, ge=0.0, le=10000.0)
    gravity: float = Field(default=9.80665, gt=0.0, le=100.0)
    n_points: int = Field(default=41, ge=5, le=1000)


class PipeSweepRequest(BaseModel):
    density_kg_m3: float = Field(default=998.2, gt=0.0, le=30000.0)
    viscosity_pa_s: float = Field(default=1.002e-3, gt=0.0, le=10000.0)
    diameter_mm: float = Field(default=80.0, gt=0.0, le=20000.0)
    length_m: float = Field(default=40.0, ge=0.01, le=100000.0)
    roughness_mm: float = Field(default=0.045, ge=0.0, le=500.0)
    k_singular: float = Field(default=1.5, ge=0.0, le=10000.0)
    gravity: float = Field(default=9.80665, gt=0.0, le=100.0)
    q_min_ls: float = Field(default=3.0, ge=0.0, le=1e6)
    q_max_ls: float = Field(default=60.0, gt=0.0, le=1e6)
    n_points: int = Field(default=20, ge=2, le=1000)


class VenturiSweepRequest(BaseModel):
    d1_mm: float = Field(default=100.0, gt=0.0, le=20000.0)
    d2_mm: float = Field(default=50.0, gt=0.0, le=20000.0)
    density_kg_m3: float = Field(default=998.2, gt=0.0, le=30000.0)
    cd: float = Field(default=0.98, gt=0.05, le=1.2)
    q_min_ls: float = Field(default=2.0, ge=0.0, le=1e6)
    q_max_ls: float = Field(default=20.0, gt=0.0, le=1e6)
    n_points: int = Field(default=25, ge=2, le=1000)


class PumpCurvePointIn(BaseModel):
    id: str = "pt"
    q: float | None = None
    h: float | None = None
    pAbs: float | None = None
    etaPercent: float | None = None
    npshr: float | None = None
    provenance: str = "manual_entry"
    note: str | None = None


class NetworkCustomPointIn(BaseModel):
    q: float
    h: float


class NetworkSpecIn(BaseModel):
    mode: Literal["physical_pipe", "quadratic_k", "tabulated"] = "physical_pipe"
    staticHeadM: float = 12.0
    deltaPressureKpa: float = 0.0
    pipeDiameterMm: float = 100.0
    pipeLengthM: float = 80.0
    roughnessMm: float = 0.045
    kSingular: float = 4.0
    quadCoeffK: float = 0.0025
    customPoints: list[NetworkCustomPointIn] = Field(default_factory=list)


class SuctionSpecIn(BaseModel):
    pAtmKpa: float = 101.325
    pTankRelKpa: float = 0.0
    vaporPressureKpa: float = 2.34
    zSuctionM: float = 2.0
    hfSuctionM: float = 0.8
    useDynamicSuctionLoss: bool = False
    suctionPipeDiameterMm: float | None = None
    suctionPipeLengthM: float | None = None
    suctionRoughnessMm: float | None = None
    suctionKSingular: float | None = None


class PumpFaultSpecIn(BaseModel):
    wearRingWearPercent: float = Field(default=0.0, ge=0.0, le=100.0)
    airIngressPercent: float = Field(default=0.0, ge=0.0, le=100.0)


class PumpStudyIn(BaseModel):
    id: str = "pump"
    name: str = "Pompe"
    qUnit: Literal["m3/h", "L/s", "L/min", "m3/s"] = "m3/h"
    pUnit: Literal["kW", "W"] = "kW"
    fluidDensityKgM3: float = Field(default=998.2, gt=0.0, le=30000.0)
    fluidViscosityPaS: float = Field(default=1.002e-3, gt=0.0, le=10000.0)
    ratedSpeedRpm: float | None = 1450.0
    impellerDiameterMm: float | None = 220.0
    liveSpeedRpm: float | None = None
    liveImpellerDiameterMm: float | None = None
    motorEfficiencyPercent: float | None = None
    transmissionEfficiencyPercent: float | None = None
    faults: PumpFaultSpecIn | None = None
    points: list[PumpCurvePointIn] = Field(default_factory=list)
    network: NetworkSpecIn = Field(default_factory=NetworkSpecIn)
    suction: SuctionSpecIn = Field(default_factory=SuctionSpecIn)


class PumpStudyRequest(BaseModel):
    study: PumpStudyIn
    gravity: float = Field(default=9.80665, gt=0.0, le=100.0)
    n_samples: int = Field(default=61, ge=10, le=500)
    include_hill_grid: bool = True


class PumpAffinityRequest(BaseModel):
    study: PumpStudyIn
    target_speed_rpm: float = Field(gt=0.0, le=50000.0)
    target_diameter_mm: float = Field(gt=0.0, le=20000.0)
    trimming_model: Literal["constant_width_trim", "full_geometric_3d"] = "constant_width_trim"
    gravity: float = Field(default=9.80665, gt=0.0, le=100.0)
    n_samples: int = Field(default=51, ge=10, le=500)


class PumpCombineRequest(BaseModel):
    study_a: PumpStudyIn
    study_b: PumpStudyIn
    gravity: float = Field(default=9.80665, gt=0.0, le=100.0)
    n_samples: int = Field(default=41, ge=10, le=500)


class PumpFamilyRequest(BaseModel):
    family: Literal["gear", "piston", "axial"]
    spec: dict[str, Any]
    gravity: float = Field(default=9.80665, gt=0.0, le=100.0)
    n_points: int | None = Field(default=None, ge=10, le=500)


class TurbineRequest(BaseModel):
    type: Literal["pelton", "francis", "kaplan"]
    spec: dict[str, Any]
    gravity: float = Field(default=9.80665, gt=0.0, le=100.0)


class CompressorRequest(BaseModel):
    type: Literal["piston", "screw", "centrifugal"]
    spec: dict[str, Any]
