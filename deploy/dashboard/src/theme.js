// Palette — values copied from the dataviz skill reference instance
// (references/palette.md). Categorical slots 1–3 (blue/orange/aqua) were
// validated all-pairs in both modes via scripts/validate_palette.js.
//
// Node-type identity (categorical slots + a SHAPE as CVD secondary encoding, so
// the 5 types stay distinguishable beyond colour on a node-link canvas):
//   Receipt  -> slot 1 blue    ellipse  (the source document / "core")
//   LineItem -> slot 2 orange   ellipse  (the bridge observation)
//   Cluster  -> slot 3 aqua     hexagon  (the grouping hub)
//   Merchant -> slot 4 yellow   diamond  (Phase 2: biller/merchant party)
//   Vehicle  -> slot 5 magenta  round-rectangle (Phase 2: the vehicle)
// Headroom for later: Anomaly -> status "critical".

export const NODE_TYPES = {
  Receipt: { label: 'Receipt', light: '#257de0', dark: '#338ced', size: 40, shape: 'ellipse' },
  LineItem: { label: 'Line item', light: '#f47230', dark: '#e76624', size: 28, shape: 'ellipse' },
  Cluster: { label: 'Cluster', light: '#00b894', dark: '#00a888', size: 52, shape: 'hexagon' },
  Merchant: { label: 'Merchant', light: '#f2a600', dark: '#d28e05', size: 46, shape: 'diamond' },
  Vehicle: { label: 'Vehicle', light: '#ee7fac', dark: '#e24d8b', size: 36, shape: 'round-rectangle' },
};

// Chart series roles. Spend-by-cluster + trend use the sequential blue;
// price band uses blue for the range with an orange accent for the item price.
export const CHART = {
  primary: '#257de0', // sequential blue 450
  primaryLight: '#9dc8f7', // blue 200 — range band fill
  accent: '#f47230', // orange — the item's own price marker
};

// Chrome / ink (light surface — the graph canvas is white, matching the samples).
export const INK = {
  surface: '#ffffff',
  page: '#f9f9f9',
  textPrimary: '#191919',
  textSecondary: '#666666',
  grid: '#e7e7e7',
  baseline: '#c2c2c2',
  border: 'rgba(11,11,11,0.10)',
  edge: '#9aa4b2', // node-link edge color (recessive)
  edgeHi: '#257de0', // highlighted edge
};
