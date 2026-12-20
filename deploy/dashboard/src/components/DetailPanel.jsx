import { NODE_TYPES } from '../theme.js';

const money = (n) => (n == null ? '—' : `KES ${Number(n).toFixed(2)}`);

export default function DetailPanel({ node, elements, onSelect }) {
  if (!node) {
    return (
      <aside className="detail">
        <div className="kicker">Detail</div>
        <h2>Nothing selected</h2>
        <p className="empty">Click a node in the graph to inspect it.</p>
      </aside>
    );
  }

  const nodes = elements.filter((e) => e.data.source == null).map((e) => e.data);
  const edges = elements.filter((e) => e.data.source != null).map((e) => e.data);
  const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const typeColor = NODE_TYPES[node.type]?.light ?? '#666';
  const typeLabel = NODE_TYPES[node.type]?.label ?? node.type;

  let stats = [];
  let listTitle = '';
  let list = [];

  if (node.type === 'Cluster') {
    const members = nodes.filter((n) => n.type === 'LineItem' && n.clusterCode === node.clusterCode);
    const prices = members.map((m) => m.price).filter((p) => p != null);
    const avg = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : null;
    stats = [
      { num: members.length, lbl: 'items' },
      { num: prices.length ? money(Math.min(...prices)).replace('KES ', '') : '—', lbl: 'min' },
      { num: avg != null ? avg.toFixed(2) : '—', lbl: 'avg' },
      { num: prices.length ? Math.max(...prices).toFixed(2) : '—', lbl: 'max' },
    ];
    listTitle = 'Member line items';
    list = members
      .sort((a, b) => (b.price ?? 0) - (a.price ?? 0))
      .map((m) => ({ id: m.id, label: m.label, price: m.price }));
  } else if (node.type === 'LineItem') {
    const cluster = nodes.find((n) => n.type === 'Cluster' && n.clusterCode === node.clusterCode);
    const receipt = node.receipt ? nodeById[node.receipt] : null;
    stats = [
      { num: node.price != null ? node.price.toFixed(2) : '—', lbl: 'unit price (KES)' },
      { num: node.clusterCode ?? '—', lbl: 'cluster' },
    ];
    listTitle = 'Links';
    list = [
      cluster && { id: cluster.id, label: `in ${cluster.label}`, price: null },
      receipt && { id: receipt.id, label: `on ${receipt.label}`, price: null },
      node.date && { id: null, label: `checkout ${node.date.slice(0, 10)}`, price: null },
    ].filter(Boolean);
  } else if (node.type === 'Receipt') {
    const itemIds = edges
      .filter((e) => e.source === node.id && e.rel === 'hasLineItem')
      .map((e) => e.target);
    const items = itemIds.map((id) => nodeById[id]).filter(Boolean);
    const total = items.reduce((a, m) => a + (m.price ?? 0), 0);
    stats = [
      { num: items.length, lbl: 'line items' },
      { num: total.toFixed(2), lbl: 'total (KES)' },
    ];
    listTitle = 'Line items';
    list = items
      .sort((a, b) => (b.price ?? 0) - (a.price ?? 0))
      .map((m) => ({ id: m.id, label: m.label, price: m.price }));
  } else if (node.type === 'Merchant' || node.type === 'Vehicle') {
    const rel = node.type === 'Merchant' ? 'hasBiller' : 'concernsVehicle';
    const receiptIds = edges.filter((e) => e.target === node.id && e.rel === rel).map((e) => e.source);
    const receipts = receiptIds.map((id) => nodeById[id]).filter(Boolean);
    const itemIds = edges
      .filter((e) => e.rel === 'hasLineItem' && receiptIds.includes(e.source))
      .map((e) => e.target);
    const items = itemIds.map((id) => nodeById[id]).filter(Boolean);
    const total = items.reduce((a, m) => a + (m.price ?? 0), 0);
    stats = [
      { num: receipts.length, lbl: 'receipts' },
      { num: items.length, lbl: 'line items' },
      { num: total.toFixed(2), lbl: 'spend (KES)' },
    ];
    listTitle = 'Line items';
    list = items
      .sort((a, b) => (b.price ?? 0) - (a.price ?? 0))
      .map((m) => ({ id: m.id, label: m.label, price: m.price }));
  }

  return (
    <aside className="detail">
      <div className="kicker">{node.id}</div>
      <h2>{node.label}</h2>
      <span className="type-pill" style={{ background: typeColor }}>
        {typeLabel}
      </span>

      <div className="stat-row">
        {stats.map((s, i) => (
          <div className="stat" key={i}>
            <div className="num">{s.num}</div>
            <div className="lbl">{s.lbl}</div>
          </div>
        ))}
      </div>

      <div className="section-head">{listTitle}</div>
      {list.length === 0 ? (
        <p className="empty">None.</p>
      ) : (
        <ul>
          {list.map((row, i) => (
            <li
              key={i}
              style={{ cursor: row.id ? 'pointer' : 'default' }}
              onClick={() => row.id && onSelect(row.id)}
            >
              <span>{row.label}</span>
              {row.price != null && <span className="price">{money(row.price)}</span>}
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}
