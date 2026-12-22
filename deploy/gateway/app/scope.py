"""Server-owned graph query + per-tenant scope enforcement.

The dashboard never sends SPARQL for scoped data — it calls /graph and the
gateway builds the query here. That is what makes scoping bypass-proof: a user
cannot craft a query that reads outside their scope, because they don't supply
the query at all.

Scoping is driven by settings (see config.py):
  - scope_mode = none    -> no restriction (single-tenant).
  - scope_mode = biller  -> restrict to receipts whose biller matches the user's
                            assigned value (the KRA PIN stored in app_users.tenant_id).
  - scope_mode = tenant  -> same machinery, different ontology path; flip the two
                            scope_* settings once a tenant/org field exists.

Admins (role == "admin") always bypass scoping and see everything.
"""
from .config import settings
from .db import AppUser

PREFIX = "PREFIX : <http://example.org/ontology/malipo-insights#>"

# SELECT clause + the three OPTIONALs that decorate each line item. Shared by the
# scoped and unscoped builds so the two stay in lockstep with the dashboard's
# expectations (item, name, price, date, cluster, receipt, party, vehicle).
_SELECT = (
    "SELECT ?item ?itemName ?price ?date ?cluster ?clusterCode ?receipt\n"
    "       ?party ?partyName ?vehicle ?vehicleReg WHERE {\n"
    "  ?item a :LineItem ;\n"
    "        :hasItemName ?itemName ;\n"
    "        :hasUnitPrice ?price ;\n"
    "        :assignedToCluster ?cluster .\n"
    "  ?cluster :hasClusterCode ?clusterCode .\n"
)
_OPTIONALS_UNSCOPED = (
    "  OPTIONAL { ?item :hasCheckoutDate ?date . }\n"
    "  OPTIONAL {\n"
    "    ?receipt :hasLineItem ?item .\n"
    "    OPTIONAL { ?receipt :hasBiller ?party . ?party :hasPartyName ?partyName . }\n"
    "    OPTIONAL { ?receipt :concernsVehicle ?vehicle . ?vehicle :hasRegistrationNumber ?vehicleReg . }\n"
    "  }\n"
)
# When scoping, the receipt + the scope entity are MANDATORY (so non-matching
# rows drop), and the scope value is filtered. Everything else stays optional.
# NB: SPARQL uses { } braces, so we substitute with str.replace, not str.format.
_OPTIONALS_SCOPED = (
    "  ?receipt :hasLineItem ?item .\n"
    "  ?receipt __SUBJECT__ ?__scopeNode .\n"
    "  ?__scopeNode __PREDICATE__ ?__scope .\n"
    '  FILTER(STR(?__scope) = "__VALUE__")\n'
    "  OPTIONAL { ?item :hasCheckoutDate ?date . }\n"
    "  OPTIONAL { ?receipt :hasBiller ?party . ?party :hasPartyName ?partyName . }\n"
    "  OPTIONAL { ?receipt :concernsVehicle ?vehicle . ?vehicle :hasRegistrationNumber ?vehicleReg . }\n"
)
_TAIL = "}\nORDER BY ?clusterCode ?itemName"


def _escape_literal(value: str) -> str:
    """Escape a value for safe inclusion inside a double-quoted SPARQL literal."""
    return (
        value.replace("\\", "\\\\")
        .replace('"', '\\"')
        .replace("\n", "\\n")
        .replace("\r", "\\r")
        .replace("\t", "\\t")
    )


class NoScopeAssigned(Exception):
    """Raised when scoping is on but the user has no scope value (and isn't admin)."""


def build_graph_query(user: AppUser) -> str:
    """Return the SPARQL the gateway runs for this user.

    - Admins and scope_mode="none": the full, unrestricted query.
    - Otherwise: the query restricted to the user's assigned scope value. Raises
      NoScopeAssigned if the user has none (fail closed — never leak all data).
    """
    unscoped = settings.scope_mode == "none" or user.role == "admin"
    if unscoped:
        return f"{PREFIX}\n{_SELECT}{_OPTIONALS_UNSCOPED}{_TAIL}"

    if not user.tenant_id:
        raise NoScopeAssigned()

    body = (
        _OPTIONALS_SCOPED.replace("__SUBJECT__", settings.scope_subject)
        .replace("__PREDICATE__", settings.scope_predicate)
        .replace("__VALUE__", _escape_literal(user.tenant_id))
    )
    return f"{PREFIX}\n{_SELECT}{body}{_TAIL}"
