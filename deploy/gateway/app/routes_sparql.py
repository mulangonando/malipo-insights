"""SPARQL proxy — JWT-protected passthrough to the internal Ontop endpoint.

Every request requires a valid login. Ontop itself is not publicly reachable
(bound to localhost + the compose network), so this is the only way in.

NOTE: per-tenant authorization is deferred. When a tenant-ownership field exists,
scope the query here BEFORE forwarding — e.g. inject `?doc :hasBiller <tenantIRI>`
derived from `user.tenant_id` — so a tenant can only read its own rows.
"""
import httpx
from fastapi import APIRouter, Depends, Form, HTTPException, Response, status

from .auth import current_user
from .config import settings
from .db import AppUser

router = APIRouter(tags=["sparql"])


@router.post("/sparql")
async def sparql(query: str = Form(...), user: AppUser = Depends(current_user)):
    try:
        async with httpx.AsyncClient(timeout=30) as client:
            upstream = await client.post(
                settings.ontop_url,
                data={"query": query},
                headers={"Accept": "application/sparql-results+json"},
            )
    except httpx.HTTPError as exc:
        raise HTTPException(status.HTTP_502_BAD_GATEWAY, f"Ontop unreachable: {exc}")

    return Response(
        content=upstream.content,
        status_code=upstream.status_code,
        media_type=upstream.headers.get("content-type", "application/sparql-results+json"),
    )
