import os

from dotenv import load_dotenv

load_dotenv()


def database_url():
    return os.environ["DATABASE_URL"]


def cors_origins():
    origins = [
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
        if origin.strip()
    ]

    from urllib.parse import urlsplit

    for origin in origins:
        url = urlsplit(origin)
        if (
            not url.hostname
            or "*" in origin
            or url.username
            or url.path
            or url.query
            or url.fragment
            or not (
                url.scheme == "https"
                or (url.scheme == "http" and url.hostname in ("localhost", "127.0.0.1"))
            )
        ):
            raise ValueError("Specify exact HTTPS origins or local development hosts")
    return origins
