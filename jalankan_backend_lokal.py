"""Jalankan backend demo JelajahLokal di port 8080 tanpa Docker."""
import os
from pathlib import Path
import secrets
import subprocess
import sys
from tempfile import TemporaryDirectory

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, Response
import httpx
import uvicorn

HOST = "127.0.0.1"
CORE_PORT = 8091
AUTH_PORT = 8092
ROOT = Path(__file__).parent.resolve()
app = FastAPI()


@app.api_route("/api/{path:path}", methods=["GET", "POST", "PATCH", "DELETE"])
async def gateway(request: Request, path: str):
    port = CORE_PORT
    if path.startswith("auth/"):
        port = AUTH_PORT
        path = path.removeprefix("auth/")
        if path == "internal" or path.startswith("internal/"):
            return JSONResponse({"error": {"message": "Endpoint tidak tersedia."}}, status_code=404)
    headers = {name: request.headers[name] for name in ("authorization", "content-type", "x-api-key")
               if name in request.headers}
    try:
        async with httpx.AsyncClient(trust_env=False, timeout=10) as client:
            upstream = await client.request(request.method, f"http://{HOST}:{port}/{path}",
                                            params=request.query_params, content=await request.body(),
                                            headers=headers)
    except httpx.RequestError:
        return JSONResponse({"error": {"message": "Backend lokal belum siap."}}, status_code=503)
    return Response(upstream.content, upstream.status_code, media_type=upstream.headers.get("content-type"))


def main():
    services = (("auth-service", AUTH_PORT), ("core-service", CORE_PORT))
    for directory, _ in services:
        if not (ROOT / directory / "app" / "main.py").is_file():
            sys.exit("Letakkan file Python ini di folder utama yang berisi core-service dan auth-service.")
    with TemporaryDirectory(prefix="jelajahlokal-demo-") as data:
        env = {
            **os.environ,
            "CORE_DB_PATH": str(Path(data) / "core.db"),
            "AUTH_DB_PATH": str(Path(data) / "auth.db"),
            "AUTH_INTERNAL_URL": f"http://{HOST}:{AUTH_PORT}",
            "JWT_SECRET": secrets.token_hex(32),
            "INTERNAL_TOKEN": secrets.token_hex(32),
            "SEED_DEMO": "true",
            "DEMO_PASSWORD": "demo123",
            "MOCK_MODE": "true",
            "MOCK_TICK_SECONDS": "60",
            "MOCK_SEED": "123",
            "SMARTCITY_API_URL": "",
            "SMARTCITY_API_KEY": "",
            "RISK_API_URL": "",
            "RISK_API_KEY": "",
        }
        children = []
        try:
            for directory, port in services:
                process = subprocess.Popen(
                    [sys.executable, "-m", "uvicorn", "app.main:app", "--host", HOST, "--port", str(port)],
                    cwd=ROOT / directory, env=env,
                )
                children.append(process)
            uvicorn.run(app, host=HOST, port=8080)
        finally:
            for child in children:
                if child.poll() is None:
                    child.terminate()
            for child in children:
                child.wait()


if __name__ == "__main__":
    main()
