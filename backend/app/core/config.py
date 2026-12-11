import os
from dataclasses import dataclass, field


def _parse_allowed_origins() -> list[str]:
    origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]
    raw_frontend = os.getenv("FRONTEND_URL", "")
    for item in raw_frontend.split(","):
        cleaned = item.strip().rstrip("/")
        if cleaned and cleaned != "*" and cleaned not in origins:
            origins.append(cleaned)

    raw_extra = os.getenv("ALLOWED_ORIGINS", "")
    for item in raw_extra.split(","):
        cleaned = item.strip().rstrip("/")
        if cleaned and cleaned != "*" and cleaned not in origins:
            origins.append(cleaned)

    return origins


@dataclass(frozen=True)
class Settings:
    app_title: str = "FLUIDLAB Scientific Curve Engine"
    app_version: str = "1.0.0"
    app_description: str = (
        "Moteur scientifique Python (FastAPI + NumPy + SciPy) pour la génération "
        "des courbes hydrauliques, turbomachines, diagramme de Moody et thermodynamique."
    )
    environment: str = os.getenv("APP_ENV", "production")
    default_gravity: float = 9.80665
    max_curve_points: int = 10000
    allowed_origins: list[str] = field(default_factory=_parse_allowed_origins)


settings = Settings()
