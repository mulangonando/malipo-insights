import { useEffect, useRef } from 'react';
import cytoscape from 'cytoscape';
import fcose from 'cytoscape-fcose';
import { NODE_TYPES, INK } from '../theme.js';

cytoscape.use(fcose);

const typeStyles = Object.entries(NODE_TYPES).map(([type, t]) => ({
  selector: `node[type="${type}"]`,
  style: { 'background-color': t.light, width: t.size, height: t.size, shape: t.shape },
}));

const LAYOUT = {
  name: 'fcose',
  quality: 'proof',
  animate: true,
  animationDuration: 600,
  nodeRepulsion: 9000,
  idealEdgeLength: 110,
  nodeSeparation: 90,
  padding: 40,
};

export default function Explorer({ elements, weightMin, search, selectedId, onSelect, resetKey }) {
  const containerRef = useRef(null);
  const cyRef = useRef(null);

  // Init once when elements are first available.
  useEffect(() => {
    if (cyRef.current || !containerRef.current) return;
    const cy = cytoscape({
      container: containerRef.current,
      elements,
      minZoom: 0.2,
      maxZoom: 2.5,
      style: [
        {
          selector: 'node',
          style: {
            label: 'data(label)',
            'text-valign': 'bottom',
            'text-halign': 'center',
            'text-margin-y': 4,
            'font-size': 10,
            'font-weight': 600,
            color: INK.textPrimary,
            'text-wrap': 'wrap',
            'text-max-width': 90,
            'border-width': 2,
            'border-color': '#ffffff',
          },
        },
        ...typeStyles,
        {
          selector: 'edge',
          style: {
            width: 1.5,
            'line-color': INK.edge,
            'curve-style': 'bezier',
            'target-arrow-shape': 'triangle',
            'target-arrow-color': INK.edge,
            'arrow-scale': 0.8,
          },
        },
        {
          // price-bearing edges carry the weight as width + label
          selector: 'edge[rel="hasLineItem"], edge[rel="assignedToCluster"]',
          style: {
            width: 'mapData(weight, 0, 600, 1.5, 7)',
            label: 'data(weight)',
            'font-size': 8,
            color: INK.textSecondary,
            'text-background-color': '#ffffff',
            'text-background-opacity': 0.85,
            'text-background-padding': 1,
          },
        },
        {
          // structural edges (merchant / vehicle) — dashed, recessive, no label
          selector: 'edge[rel="hasBiller"], edge[rel="concernsVehicle"]',
          style: { 'line-style': 'dashed', 'line-color': '#c4ccd6', 'target-arrow-color': '#c4ccd6' },
        },
        { selector: '.hidden', style: { display: 'none' } },
        { selector: '.dim', style: { opacity: 0.18 } },
        {
          selector: 'node.sel',
          style: { 'border-width': 4, 'border-color': INK.edgeHi },
        },
        {
          selector: 'edge.hl',
          style: { 'line-color': INK.edgeHi, 'target-arrow-color': INK.edgeHi, width: 4 },
        },
        {
          selector: 'node.match',
          style: { 'border-width': 4, 'border-color': '#f2a600' },
        },
      ],
      layout: LAYOUT,
    });

    cy.on('tap', 'node', (evt) => onSelect(evt.target.id()));
    cy.on('tap', (evt) => {
      if (evt.target === cy) onSelect(null); // tap background clears
    });

    cyRef.current = cy;
    return () => {
      cy.destroy();
      cyRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elements]);

  // Re-run layout on Expand All / Reset.
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy || resetKey === 0) return;
    cy.layout(LAYOUT).run();
  }, [resetKey]);

  // Apply weight filter + search highlight + selection whenever they change.
  useEffect(() => {
    const cy = cyRef.current;
    if (!cy) return;

    cy.batch(() => {
      cy.elements().removeClass('hidden dim sel hl match');

      // weight (price) threshold — hide line items below it, then any receipt /
      // merchant / vehicle left with nothing visible, then dangling edges.
      const hidden = cy.collection();
      cy.nodes('[type="LineItem"]').forEach((n) => {
        if ((n.data('price') ?? 0) < weightMin) hidden.merge(n);
      });
      // receipts left with no visible line item
      cy.nodes('[type="Receipt"]').forEach((r) => {
        const visibleItems = r
          .connectedEdges()
          .connectedNodes('[type="LineItem"]')
          .filter((n) => !hidden.contains(n));
        if (visibleItems.length === 0) hidden.merge(r);
      });
      // merchants / vehicles left with no visible receipt
      cy.nodes('[type="Merchant"], [type="Vehicle"]').forEach((p) => {
        const visibleReceipts = p
          .connectedEdges()
          .connectedNodes('[type="Receipt"]')
          .filter((n) => !hidden.contains(n));
        if (visibleReceipts.length === 0) hidden.merge(p);
      });
      // any edge touching a hidden node
      hidden.connectedEdges().forEach((e) => hidden.merge(e));
      hidden.addClass('hidden');

      // search — mark matches, dim the rest
      const q = search.trim().toLowerCase();
      if (q) {
        const matches = cy
          .nodes()
          .filter((n) => (n.data('label') || '').toLowerCase().includes(q));
        cy.nodes().not(matches).addClass('dim');
        matches.addClass('match');
      }

      // selection — highlight node + its neighbourhood
      if (selectedId) {
        const sel = cy.getElementById(selectedId);
        if (sel.nonempty()) {
          sel.addClass('sel');
          sel.connectedEdges().addClass('hl');
        }
      }
    });
  }, [weightMin, search, selectedId]);

  return <div id="cy" ref={containerRef} />;
}
