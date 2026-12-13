from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException


class AppError(Exception):
    def __init__(self, code: str, message: str, status: int = 400, fields: dict | None = None):
        self.code, self.message, self.status, self.fields = code, message, status, fields or {}


def not_found(what: str = "Resource") -> AppError:
    return AppError("not_found", f"{what} not found.", 404)


def validation_error(fields: dict[str, str], message: str = "Some answers need your attention.") -> AppError:
    return AppError("validation_error", message, 422, fields)


def envelope(code: str, message: str, fields: dict | None = None) -> dict:
    return {"error": {"code": code, "message": message, "fields": fields or {}}}


def register_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def _app(_: Request, e: AppError):
        return JSONResponse(envelope(e.code, e.message, e.fields), status_code=e.status)

    @app.exception_handler(RequestValidationError)
    async def _req(_: Request, e: RequestValidationError):
        fields = {".".join(str(p) for p in err["loc"][1:]) or "body": err["msg"] for err in e.errors()}
        return JSONResponse(envelope("validation_error", "Invalid request.", fields), status_code=422)

    @app.exception_handler(StarletteHTTPException)
    async def _http(_: Request, e: StarletteHTTPException):
        code = {404: "not_found", 405: "method_not_allowed"}.get(e.status_code, "http_error")
        return JSONResponse(envelope(code, str(e.detail)), status_code=e.status_code)
