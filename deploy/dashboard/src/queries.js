// SPARQL query strings for the Malipo KG. Prefix and terms match
// ontology/mappings/malipo-r2rml.ttl and deploy/ontop/smoke-test.sh.

export const PREFIX = `PREFIX : <http://example.org/ontology/malipo-insights#>`;

// One fetch for the whole app: every line item with its cluster, price, name,
// checkout date, and (optionally) its parent receipt. The graph is small, so we
// derive the node-link graph AND the chart datasets from this single result.
export const GRAPH_QUERY = `${PREFIX}
SELECT ?item ?itemName ?price ?date ?cluster ?clusterCode ?receipt WHERE {
  ?item a :LineItem ;
        :hasItemName ?itemName ;
        :hasUnitPrice ?price ;
        :assignedToCluster ?cluster .
  ?cluster :hasClusterCode ?clusterCode .
  OPTIONAL { ?item :hasCheckoutDate ?date . }
  OPTIONAL { ?receipt :hasLineItem ?item . }
}
ORDER BY ?clusterCode ?itemName`;
