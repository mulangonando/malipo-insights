// Minimal SPARQL-over-HTTP client for the Ontop endpoint.
// Mirrors deploy/ontop/smoke-test.sh: POST form-urlencoded `query`, ask for JSON.

// Default: the SPARQL endpoint is assumed to live on the SAME host that served this
// page, on port 8080. So opening http://<server-ip>:8088 queries http://<server-ip>:8080
// with no config needed. config.js (window.MALIPO.sparqlEndpoint) overrides this when
// Ontop lives elsewhere.
export function defaultEndpoint() {
  if (typeof window === 'undefined' || !window.location?.hostname) {
    return 'http://localhost:8080/sparql';
  }
  return `${window.location.protocol}//${window.location.hostname}:8080/sparql`;
}

export function getEndpoint() {
  const cfg = typeof window !== 'undefined' ? window.MALIPO : undefined;
  return (cfg && cfg.sparqlEndpoint) || defaultEndpoint();
}

// Runs a SELECT and returns an array of plain objects: one per binding row,
// each key mapped to the binding's string value (type info dropped — callers cast).
export async function postSparql(query, endpoint = getEndpoint()) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/sparql-results+json',
    },
    body: new URLSearchParams({ query }).toString(),
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`SPARQL ${res.status} ${res.statusText}: ${text.slice(0, 300)}`);
  }
  const json = await res.json();
  const bindings = json?.results?.bindings ?? [];
  return bindings.map((b) =>
    Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v.value])),
  );
}
