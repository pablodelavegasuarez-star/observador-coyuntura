"""HTTP API entry point for the Spain business cycle monitor."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from typing import Literal

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from starlette.exceptions import HTTPException

from observatorio.api import errors, front_page, indicators, situation
from observatorio.api.settings import (
    create_engine_from_environment,
    read_allowed_origins,
)


class HealthResponse(BaseModel):
    """Body returned by the health check endpoint."""

    status: Literal["ok"]


async def health() -> HealthResponse:
    """Report that the API process is up and able to answer requests.

    async on purpose: the other endpoints share a limited pool of threads, and
    a database that hangs could use them all up. This one needs no thread.
    https://fastapi.tiangolo.com/async/#path-operation-functions
    """
    return HealthResponse(status="ok")


def create_app() -> FastAPI:
    """Build the API with the configuration of the environment variables."""
    engine = create_engine_from_environment()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        yield
        if engine is not None:
            engine.dispose()

    app = FastAPI(
        title="Observador de coyuntura API", version="0.1.0", lifespan=lifespan
    )
    app.state.engine = engine
    app.add_middleware(
        CORSMiddleware,
        allow_origins=read_allowed_origins(),
        allow_methods=["GET"],
        allow_credentials=False,
    )
    app.get("/health")(health)
    app.include_router(indicators.router)
    app.include_router(front_page.router)
    app.include_router(situation.router)
    app.add_exception_handler(HTTPException, errors.contract_errors)
    return app


app = create_app()
