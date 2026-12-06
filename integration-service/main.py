"""Jadwal donor sekitar destinasi. Jalankan di luar STB."""
from collections import OrderedDict
from datetime import datetime, timedelta, timezone
import logging
import os
from threading import Lock
from time import monotonic

from fastapi import FastAPI, Path, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
import httpx
from pydantic import BaseModel, FiniteFloat, ValidationError

app = FastAPI(title="Layanan Integrasi JelajahLokal")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["GET"])
log = logging.getLogger("uvicorn.error")
cache = OrderedDict()
cache_lock = Lock()
RADIUS_M = 3000
CACHE_TTL_SECONDS = 60
STALE_LIMIT_SECONDS = 900


class Event(BaseModel):
    id: str
    name: str
    address: str | None = None
    opens_at: datetime | None = None
    closes_at: datetime | None = None
    slots_free: int | None = None
    distance_m: FiniteFloat | None = None
    status: str | None = None


class Destination(BaseModel):
    lat: FiniteFloat
    lon: FiniteFloat


class UpstreamFailure(Exception):
    def __init__(self, message, status=503):
        super().__init__(message)
        self.status = status


@app.exception_handler(UpstreamFailure)
async def handle_upstream(_request: Request, error: UpstreamFailure):
    return JSONResponse(status_code=error.status, content={"error": {"message": str(error)}})


@app.get("/health")
def health():
    return {"status": "ok", "service": "jelajahlokal-integration"}


def fetch(client, source, base, path, *, params=None, key=None):
    headers = {"Accept": "application/json", "User-Agent": "JelajahLokal-Integration/1.0"}
    if key:
        headers["X-API-Key"] = key
    observation = "timeout_or_network"
    started = monotonic()
    try:
        response = client.get(f"{base.rstrip('/')}{path}", params=params, headers=headers)
        observation = response.status_code
        response.raise_for_status()
        payload = response.json()
        if not isinstance(payload, dict) or "data" not in payload:
            raise ValueError("Envelope tidak valid")
        return payload
    except httpx.HTTPStatusError as error:
        if source == "jelajahlokal" and error.response.status_code == 404:
            raise UpstreamFailure("Destinasi tidak ditemukan.", 404) from error
        raise UpstreamFailure(f"Layanan {source} belum dapat diakses.") from error
    except (httpx.RequestError, ValueError) as error:
        raise UpstreamFailure(f"Layanan {source} belum dapat diakses.") from error
    finally:
        log.info("xcall service=%s path=%s status=%s ms=%d", source, path, observation, (monotonic() - started) * 1000)


def mock_events():
    now = datetime.now(timezone.utc)
    return {
        "data": [{
            "id": "evt_demo", "name": "Kegiatan donor (contoh)", "address": "Lokasi simulasi",
            "opens_at": (now + timedelta(days=1)).isoformat(),
            "closes_at": (now + timedelta(days=1, hours=3)).isoformat(),
            "slots_free": 12, "distance_m": 800, "status": "scheduled",
        }],
        "meta": {"source": "mock", "stale": False, "total": 1},
    }


@app.get("/api/nearby/{destination_id}")
def nearby(destination_id: int = Path(ge=1, le=2_147_483_647)):
    core = os.getenv("JELAJAHLOKAL_API_URL", "https://chitatomigoreng.stei.site/api")
    donor = os.getenv("DONORKITA_API_URL", "https://donorkita.stei.site/api")
    key = os.getenv("DONORKITA_API_KEY")
    mock = os.getenv("DONORKITA_MOCK", "").lower() == "true"
    with cache_lock:
        previous = cache.get(destination_id)
    if previous and monotonic() - previous[0] < CACHE_TTL_SECONDS:
        return previous[1]
    try:
        with httpx.Client(timeout=3.5, follow_redirects=False, trust_env=False) as client:
            info = fetch(client, "jelajahlokal", core, f"/destinations/{destination_id}")
            point = Destination.model_validate(info["data"])
            if mock:
                payload = mock_events()
            else:
                if not key:
                    raise UpstreamFailure("Akses server ke DonorKita belum dikonfigurasi.")
                if not donor.startswith("https://"):
                    raise UpstreamFailure("Layanan DonorKita harus menggunakan HTTPS.")
                payload = fetch(client, "donorkita", donor, "/donation-events",
                                params={"lat": point.lat, "lon": point.lon, "radius_m": RADIUS_M, "limit": 20},
                                key=key)
        if not isinstance(payload["data"], list):
            raise ValueError("Daftar kegiatan tidak valid")
        events = [Event.model_validate(row).model_dump(mode="json") for row in payload["data"]]
        meta = payload.get("meta") if isinstance(payload.get("meta"), dict) else {}
        result = {"data": events, "meta": {
            "source": meta.get("source", "unknown"), "stale": meta.get("stale") is True,
            "updated_at": meta.get("updated_at"), "total": meta.get("total", len(events)),
        }}
    except (ValueError, ValidationError, UpstreamFailure) as error:
        if isinstance(error, UpstreamFailure) and error.status == 404:
            with cache_lock:
                cache.pop(destination_id, None)
            raise
        if previous and monotonic() - previous[0] <= STALE_LIMIT_SECONDS:
            return {**previous[1], "meta": {**previous[1]["meta"], "stale": True}}
        if isinstance(error, UpstreamFailure):
            raise
        raise UpstreamFailure("Format jadwal DonorKita belum dapat dibaca.") from error

    if not result["meta"]["stale"]:
        with cache_lock:
            cache[destination_id] = (monotonic(), result)
            cache.move_to_end(destination_id)
            if len(cache) > 256:
                cache.popitem(last=False)
    return result
