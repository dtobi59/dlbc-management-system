"""Run from the repo root with backend/.venv and authenticated Vercel CLI."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import time
from urllib.request import Request, urlopen

from dotenv import dotenv_values


def run(tool, *args, **kwargs):
    return subprocess.run([shutil.which(tool) or tool, *args], check=True, **kwargs)


def output(*args):
    return run(*args, stdout=subprocess.PIPE, text=True).stdout.strip()


def deploy(stage, origin):
    branch = {"development": "develop", "production": "main"}[stage]
    if output("git", "branch", "--show-current") != branch or output("git", "status", "--porcelain"):
        raise SystemExit(f"Use a clean checkout of {branch}")
    project = f"dlbc-dtobi59-{stage}"
    if origin != f"https://{project}.vercel.app":
        raise SystemExit("Verify the dedicated Vercel domain before deploying")
    config = dotenv_values("backend/.env" if stage == "development" else "backend/.env.production")
    settings = {key: config[key] for key in ("DATABASE_URL", "SUPABASE_URL", "SUPABASE_ANON_KEY")}
    if not all(settings.values()) or not settings["SUPABASE_URL"].startswith("https://"):
        raise SystemExit("Incomplete Supabase settings")
    if stage == "production":
        dev = dotenv_values("backend/.env")
        if any(settings[k].rstrip("/") == dev[k].rstrip("/") for k in settings):
            raise SystemExit("Production requires separate Supabase settings")
    default_api = ("https://dlbc-management-system.onrender.com" if stage == "development"
                   else f"https://{project}.onrender.com")
    api = os.getenv("RENDER_API_URL", default_api)
    import re
    if api != default_api and not re.fullmatch(r"https://" + project + r"(-[a-z0-9]+)?[.]onrender[.]com", api):
        raise SystemExit("Check the Render service hostname for this stage")
    with tempfile.TemporaryDirectory() as tmp:
        for attempt in range(12):
            try:
                with urlopen(Request(api + "/ready", headers={"Origin": origin}), timeout=20) as response:
                    if (response.headers.get("Access-Control-Allow-Origin") == origin
                            and json.load(response)["status"] == "ready"):
                        break
            except OSError:
                pass
            time.sleep(5)
        else:
            raise SystemExit("Render API unavailable or CORS mismatch. Frontend deployment stopped.")
        env = dict(os.environ, VITE_API_URL=api, VITE_SUPABASE_URL=settings["SUPABASE_URL"],
                   VITE_SUPABASE_ANON_KEY=settings["SUPABASE_ANON_KEY"])
        run("npm", "run", "build", cwd="frontend", env=env)
        site = Path(tmp) / "site"
        shutil.copytree("frontend/dist", site, ignore=shutil.ignore_patterns(".vercel"))
        vercel = ("npx", "--yes", "vercel@latest")
        run(*vercel, "link", "--yes", "--project", project, "--scope", "dtobi59s-projects", cwd=site)
        run(*vercel, "deploy", "--prod", "--yes", cwd=site)
        print(origin, api)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("stage", choices=["development", "production"])
    parser.add_argument("origin", help="Exact Vercel HTTPS origin without a trailing slash")
    args = parser.parse_args()
    deploy(args.stage, args.origin)
