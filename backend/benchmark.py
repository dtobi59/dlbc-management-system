"""Start an isolated server and run a short local Locust benchmark."""

import os
import subprocess
import sys
import tempfile
import time
from pathlib import Path
import httpx


def benchmark():
    with tempfile.TemporaryDirectory() as directory:
        url = "http://127.0.0.1:18587"
        os.environ["REQUESTS_PER_MINUTE"] = "10000"
        import threading
        import uvicorn
        from app import create_app

        app = create_app("sqlite:///" + str(Path(directory) / "bench.db"))
        server = uvicorn.Server(
            uvicorn.Config(app, host="127.0.0.1", port=18587, log_level="warning")
        )
        worker = threading.Thread(target=server.run)
        worker.start()
        try:
            for _ in range(90):
                if not worker.is_alive():
                    raise RuntimeError("Server startup failed")
                try:
                    if (
                        server.started
                        and httpx.get(
                            url + "/ready", timeout=1, trust_env=False
                        ).is_success
                    ):
                        break
                except httpx.RequestError:
                    pass
                time.sleep(0.5)
            else:
                raise RuntimeError("Readiness timeout")
            subprocess.run(
                [
                    sys.executable,
                    "-m",
                    "locust",
                    "--headless",
                    "--only-summary",
                    "-u",
                    "4",
                    "-r",
                    "2",
                    "-t",
                    "20s",
                    "--host",
                    url,
                ],
                check=True,
            )
        finally:
            server.should_exit = True
            worker.join()
            app.state.engine.dispose()


if __name__ == "__main__":
    benchmark()
