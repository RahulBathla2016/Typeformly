import os
from dataclasses import dataclass, field


@dataclass(frozen=True)
class Settings:
    database_url: str = field(default_factory=lambda: os.getenv("DATABASE_URL", "sqlite:///./formly.db"))
    cors_origins: list[str] = field(
        default_factory=lambda: os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
    )
    ip_salt: str = field(default_factory=lambda: os.getenv("IP_SALT", "formly-dev-salt"))
    default_user_email: str = "creator@formly.app"
    rate_limit_enabled: bool = field(default_factory=lambda: os.getenv("RATE_LIMIT", "1") == "1")


settings = Settings()
