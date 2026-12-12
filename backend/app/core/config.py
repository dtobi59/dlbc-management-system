import os
from dotenv import load_dotenv

load_dotenv()


def database_url():
    return os.environ["DATABASE_URL"]


def cors_origins():
    return [
        origin.strip()
        for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173").split(",")
        if origin.strip()
    ]
