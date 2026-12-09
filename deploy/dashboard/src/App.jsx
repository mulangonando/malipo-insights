import { useEffect, useMemo, useState } from 'react';
import { postSparql, getEndpoint } from './sparql.js';
import { GRAPH_QUERY } from './queries.js';
import { buildGraph, spendByCluster, priceBands, spendTrend } from './graph.js';
import Toolbar from './components/Toolbar.jsx';
import Explorer from './components/Explorer.jsx';
import Legend from './components/Legend.jsx';
import DetailPanel from './components/DetailPanel.jsx';
import Charts from './components/Charts.jsx';

export default function App() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [weightMin, setWeightMin] = useState(0);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [resetKey, setResetKey] = useState(0); // bump to re-run layout

  useEffect(() => {
    let alive = true;
    postSparql(GRAPH_QUERY)
      .then((r) => alive && (setRows(r), setLoading(false)))
      .catch((e) => alive && (setError(e.message), setLoading(false)));
    return () => {
      alive = false;
    };
  }, []);

  const { elements, counts } = useMemo(() => buildGraph(rows), [rows]);
  const maxPrice = useMemo(
    () => rows.reduce((m, r) => Math.max(m, parseFloat(r.price) || 0), 0),
    [rows],
  );

  const charts = useMemo(
    () => ({
      spend: spendByCluster(rows),
      bands: priceBands(rows),
      trend: spendTrend(rows),
    }),
    [rows],
  );

  const selectedNode = elements.find((e) => e.data.id === selectedId)?.data ?? null;

  return (
    <div className="app">
      <Toolbar
        weightMin={weightMin}
        maxWeight={Math.ceil(maxPrice)}
        onWeight={setWeightMin}
        search={search}
        onSearch={setSearch}
        onExpandAll={() => setResetKey((k) => k + 1)}
        onReset={() => {
          setWeightMin(0);
          setSearch('');
          setSelectedId(null);
          setResetKey((k) => k + 1);
        }}
      />

      <div className="main">
        <div className="graph-wrap">
          {!loading && !error && (
            <Explorer
              elements={elements}
              weightMin={weightMin}
              search={search}
              selectedId={selectedId}
              onSelect={setSelectedId}
              resetKey={resetKey}
            />
          )}
          <Legend counts={counts} />
        </div>
        <DetailPanel node={selectedNode} elements={elements} onSelect={setSelectedId} />
      </div>

      <Charts data={charts} />

      <div className={`status${error ? ' error' : ''}`}>
        {loading && `Querying ${getEndpoint()} …`}
        {error && `Could not reach the SPARQL endpoint (${getEndpoint()}): ${error}`}
        {!loading && !error &&
          `${counts.Receipt} receipts · ${counts.LineItem} line items · ${counts.Cluster} clusters — from ${getEndpoint()}`}
      </div>
    </div>
  );
}
