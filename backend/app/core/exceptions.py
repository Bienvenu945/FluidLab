from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


class CurveDomainError(Exception):
    def __init__(self, message: str, code: str = "DOMAIN_ERROR", status_code: int = 422):
        self.message = message
        self.code = code
        self.status_code = status_code
        super().__init__(message)


class ScientificComputationError(Exception):
    def __init__(self, message: str, code: str = "COMPUTATION_ERROR", status_code: int = 400):
        self.message = message
        self.code = code
        self.status_code = status_code
        super().__init__(message)


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(CurveDomainError)
    async def handle_domain_error(_request: Request, exc: CurveDomainError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={"error": exc.code, "detail": exc.message},
        )

    @app.exception_handler(ScientificComputationError)
    async def handle_computation_error(
        _request: Request, exc: ScientificComputationError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={"error": exc.code, "detail": exc.message},
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        _request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        return JSONResponse(
            status_code=422,
            content={
                "error": "VALIDATION_ERROR",
                "detail": "Paramètres d'entrée invalides pour le calcul scientifique.",
                "fields": exc.errors(),
            },
        )
