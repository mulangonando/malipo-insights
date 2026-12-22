"""Environment-driven settings for the Malipo auth gateway."""
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Auth
    jwt_secret: str = "change-me-in-prod"
    jwt_algorithm: str = "HS256"
    jwt_ttl_min: int = 720  # 12h
    allow_open_registration: bool = True
    # When true, a user may claim their own data scope at registration. Insecure
    # (anyone could claim any merchant) — leave false so an admin assigns scopes.
    allow_self_scope: bool = False

    # ---- Per-tenant data scoping (server-side enforcement) ----
    # Mode decides how a non-admin user is restricted to their own rows:
    #   none   - no scoping; every logged-in user sees all data (single-tenant).
    #   biller - scope by the receipt's biller identity (default; works today).
    #   tenant - scope by a dedicated tenant/org id (flip to this once the
    #            checkout data carries that field — only the two scope_* paths
    #            below change, nothing else).
    scope_mode: str = "biller"
    # The ontology path from a receipt to the value we match the user against.
    #   scope_subject   : receipt -> scope entity   (biller: :hasBiller)
    #   scope_predicate : scope entity -> its id     (biller: :hasTaxId = KRA PIN)
    # For tenant mode, repoint these at the tenant entity/predicate.
    scope_subject: str = ":hasBiller"
    scope_predicate: str = ":hasTaxId"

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
