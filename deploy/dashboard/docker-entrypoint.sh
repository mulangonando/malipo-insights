#!/bin/sh
# Generate the runtime endpoint config, then start nginx.
#
# If SPARQL_ENDPOINT is set, it is used verbatim. If it is NOT set, config.js is
# written with an empty endpoint, which makes the app auto-detect it as
# http://<the-host-that-served-this-page>:8080/sparql (see src/sparql.js). So on a
# server, opening http://<public-ip>:8088 just works with no env needed — only set
# SPARQL_ENDPOINT when Ontop lives on a different host/port than the dashboard.
set -eu

ENDPOINT="${SPARQL_ENDPOINT:-}"

cat > /usr/share/nginx/html/config.js <<EOF
window.MALIPO = { sparqlEndpoint: "${ENDPOINT}" };
EOF

if [ -n "${ENDPOINT}" ]; then
  echo "malipo-dashboard: SPARQL endpoint -> ${ENDPOINT}"
else
  echo "malipo-dashboard: SPARQL endpoint -> auto-detect (same host as page, :8080)"
fi

exec nginx -g 'daemon off;'
