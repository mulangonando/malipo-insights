"""Environment-driven settings for the Malipo auth gateway."""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Auth
    jwt_secret: str = "change-me-in-prod"
    jwt_algorithm: str = "HS256"
    jwt_ttl_min: int = 720  # 12h
    allow_open_registration: bool = True

    # Database (reuses the bundled MariaDB; app_users is a Python-owned table)
    db_host: str = "db"
    db_port: int = 3306
    db_name: str = "malipo"
    db_user: str = "ontop"
    db_password: str = "ontoppass"

    # Upstream Ontop SPARQL endpoint (internal compose network address)
    ontop_url: str = "http://ontop:8080/sparql"

    # CORS — comma-separated origins the dashboard is served from ("*" for any)
    cors_origins: str = "*"

    @property
    def db_url(self) -> str:
        return (
            f"mysql+pymysql://{self.db_user}:{self.db_password}"
            f"@{self.db_host}:{self.db_port}/{self.db_name}?charset=utf8mb4"
        )

    @property
    def cors_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
