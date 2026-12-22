"""
Konfigurasi RuangKu Backend (Twelve-Factor: III. Config)

Semua nilai yang berbeda antar environment (development / production)
dibaca dari environment variable, BUKAN ditulis langsung di kode.
Saat development, nilai diambil dari file .env (lihat .env.example).
Saat production (mis. VM / PaaS), cukup set environment variable di server.
"""
import os

from dotenv import load_dotenv

# Baca file .env jika ada (hanya untuk development lokal; .env tidak di-commit)
load_dotenv()


def _bool(value, default=False):
    if value is None:
        return default
    return value.strip().lower() in ("1", "true", "yes", "on")


class Config:
    APP_ENV = os.getenv("APP_ENV", "development")          # development | production
    HOST = os.getenv("HOST", "127.0.0.1")
    PORT = int(os.getenv("PORT", "5000"))
    DEBUG = _bool(os.getenv("DEBUG"), default=APP_ENV == "development")
    # Daftar origin frontend yang boleh memanggil API, dipisah koma. "*" = semua.
    CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip()]
    SECRET_KEY = os.getenv("SECRET_KEY", "dev-only-secret-ganti-di-production")


config = Config()
