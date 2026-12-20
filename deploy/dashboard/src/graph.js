// Transform SPARQL bindings (from GRAPH_QUERY) into Cytoscape elements and the
// chart datasets. Everything the UI needs is derived here from one fetch.

import { NODE_TYPES } from './theme.js';

const localName = (iri) => (iri ? iri.split('#').pop() : iri);

// bindings -> { elements, nodesByType } for Cytoscape, plus the raw item list.
export function buildGraph(rows) {
  const nodes = new Map(); // id -> element
  const edges = new Map(); // id -> element

  const addNode = (id, type, label, extra = {}) => {
    if (!id || nodes.has(id)) return;
    nodes.set(id, { data: { id, type, label, ...extra } });
  };
  const addEdge = (source, target, rel, weight) => {
    const id = `${source}__${rel}__${target}`;
    if (edges.has(id)) return;
    edges.set(id, { data: { id, source, target, rel, weight } });
  };

  for (const r of rows) {
    const itemId = localName(r.item);
    const clusterId = localName(r.cluster);
    const receiptId = r.receipt ? localName(r.receipt) : null;
    const partyId = r.party ? localName(r.party) : null;
    const vehicleId = r.vehicle ? localName(r.vehicle) : null;
    const price = r.price != null ? parseFloat(r.price) : null;

    addNode(clusterId, 'Cluster', `Cluster ${r.clusterCode}`, {
      clusterCode: r.clusterCode,
    });
    addNode(itemId, 'LineItem', r.itemName, {
      price,
      date: r.date ?? null,
      clusterCode: r.clusterCode,
      receipt: receiptId,
      merchant: r.partyName ?? null,
    });
    addEdge(itemId, clusterId, 'assignedToCluster', price ?? 0);

    if (receiptId) {
      addNode(receiptId, 'Receipt', `Receipt ${receiptId.replace(/^checkout-/, '').slice(0, 8)}`, {
        merchant: r.partyName ?? null,
      });
      addEdge(receiptId, itemId, 'hasLineItem', price ?? 0);

      if (partyId) {
        addNode(partyId, 'Merchant', r.partyName || partyId, { partyName: r.partyName ?? null });
        addEdge(receiptId, partyId, 'hasBiller', 0);
      }
      if (vehicleId) {
        addNode(vehicleId, 'Vehicle', r.vehicleReg || vehicleId, { reg: r.vehicleReg ?? null });
        addEdge(receiptId, vehicleId, 'concernsVehicle', 0);
      }
    }
  }

  return {
    elements: [...nodes.values(), ...edges.values()],
    counts: countByType([...nodes.values()]),
  };
}

function countByType(nodeEls) {
  const c = {};
  for (const t of Object.keys(NODE_TYPES)) c[t] = 0;
  for (const n of nodeEls) c[n.data.type] = (c[n.data.type] ?? 0) + 1;
  return c;
}

// ── Chart datasets ──────────────────────────────────────────────────────────

// Spend grouped by cluster: total, average, and item count.
export function spendByCluster(rows) {
  const byCode = new Map();
  for (const r of rows) {
    const code = r.clusterCode;
    const price = parseFloat(r.price);
    if (!byCode.has(code)) byCode.set(code, { prices: [] });
    byCode.get(code).prices.push(price);
  }
  return [...byCode.entries()]
    .map(([code, { prices }]) => ({
      cluster: `Cluster ${code}`,
      total: round2(sum(prices)),
      avg: round2(sum(prices) / prices.length),
      count: prices.length,
    }))
    .sort((a, b) => b.total - a.total);
}

// Price band per item: the min/avg/max of its cluster, with the item's own price.
// Rendered as a range (min→max) with the item price marked.
export function priceBands(rows) {
  const clusterPrices = new Map();
  for (const r of rows) {
    const code = r.clusterCode;
    if (!clusterPrices.has(code)) clusterPrices.set(code, []);
    clusterPrices.get(code).push(parseFloat(r.price));
  }
  const stats = new Map();
  for (const [code, prices] of clusterPrices) {
    stats.set(code, {
      min: Math.min(...prices),
      max: Math.max(...prices),
      avg: sum(prices) / prices.length,
    });
  }
  return rows.map((r) => {
    const s = stats.get(r.clusterCode);
    const price = parseFloat(r.price);
    return {
      item: r.itemName,
      cluster: `Cluster ${r.clusterCode}`,
      min: round2(s.min),
      max: round2(s.max),
      avg: round2(s.avg),
      price: round2(price),
      // Recharts stacked-range trick: offset (invisible) + span (visible band).
      offset: round2(s.min),
      span: round2(s.max - s.min),
    };
  });
}

// Avg unit price per merchant (Phase 2). Items without a merchant are skipped.
export function spendByMerchant(rows) {
  const byMerchant = new Map();
  for (const r of rows) {
    const m = r.partyName;
    if (!m) continue;
    if (!byMerchant.has(m)) byMerchant.set(m, []);
    byMerchant.get(m).push(parseFloat(r.price));
  }
  return [...byMerchant.entries()]
    .map(([merchant, prices]) => ({
      merchant,
      avg: round2(sum(prices) / prices.length),
      total: round2(sum(prices)),
      count: prices.length,
    }))
    .sort((a, b) => b.avg - a.avg);
}

// Spend trend: total unit price per day (from :hasCheckoutDate).
export function spendTrend(rows) {
  const byDay = new Map();
  for (const r of rows) {
    if (!r.date) continue;
    const day = r.date.slice(0, 10); // YYYY-MM-DD
    byDay.set(day, (byDay.get(day) ?? 0) + parseFloat(r.price));
  }
  return [...byDay.entries()]
    .map(([date, total]) => ({ date, total: round2(total) }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

const sum = (a) => a.reduce((x, y) => x + y, 0);
const round2 = (n) => Math.round(n * 100) / 100;
