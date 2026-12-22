import { useEffect, useMemo, useState } from 'react';
import { fetchGraph, getEndpoint, AuthError } from './sparql.js';
import { me, logout as doLogout } from './auth.js';
import { buildGraph, spendByCluster, priceBands, spendTrend, spendByMerchant } from './graph.js';
import Login from './components/Login.jsx';
import Toolbar from './components/Toolbar.jsx';
import Explorer from './components/Explorer.jsx';
import Legend from './components/Legend.jsx';
import DetailPanel from './components/DetailPanel.jsx';
import Charts from './components/Charts.jsx';

export default function App() {
  const [authed, setAuthed] = useState(null); // null = checking, false = login, true = in
  const [user, setUser] = useState(null);

  useEffect(() => {
    me().then((u) => {
      setUser(u);
      setAuthed(!!u);
    });
  }, []);

  if (authed === null) {
    return <div className="status">Checking session…</div>;
  }
  if (!authed) {
    return (
      <Login
        onAuthed={async () => {
          setUser(await me());
          setAuthed(true);
        }}
      />
    );
  }

  return (
    <Dashboard
      user={user}
      onLogout={() => {
        doLogout();
        setUser(null);
        setAuthed(false);
      }}
    />
  );
}

function Dashboard({ user, onLogout }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [weightMin, setWeightMin] = useState(0);
  const [search, setSearch] = useState('');
  const [merchant, setMerchant] = useState(''); // '' = all merchants
  const [selectedId, setSelectedId] = useState(null);
  const [resetKey, setResetKey] = useState(0); // bump to re-run layout

  useEffect(() => {
    let alive = true;
    fetchGraph()
      .then((r) => alive && (setRows(r), setLoading(false)))
      .catch((e) => {
        if (!alive) return;
        if (e instanceof AuthError) return onLogout();
        setError(e.message);
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [onLogout]);

  // Within the server-scoped data, the merchant dropdown is a view convenience
  // (admins see several merchants; a scoped user sees only their own).
  const merchants = useMemo(
    () => [...new Set(rows.map((r) => r.partyName).filter(Boolean))].sort(),
    [rows],
  );
  const scopedRows = useMemo(
    () => (merchant ? rows.filter((r) => r.partyName === merchant) : rows),
    [rows, merchant],
  );

  const { elements, counts } = useMemo(() => buildGraph(scopedRows), [scopedRows]);
  const maxPrice = useMemo(
    () => scopedRows.reduce((m, r) => Math.max(m, parseFloat(r.price) || 0), 0),
    [scopedRows],
  );

  const charts = useMemo(
    () => ({
      spend: spendByCluster(scopedRows),
      bands: priceBands(scopedRows),
      trend: spendTrend(scopedRows),
      merchants: spendByMerchant(scopedRows),
    }),
    [scopedRows],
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
        merchants={merchants}
        merchant={merchant}
        onMerchant={(m) => {
          setMerchant(m);
          setSelectedId(null);
          setResetKey((k) => k + 1);
        }}
        onExpandAll={() => setResetKey((k) => k + 1)}
        onReset={() => {
          setWeightMin(0);
          setSearch('');
          setMerchant('');
          setSelectedId(null);
          setResetKey((k) => k + 1);
        }}
        user={user}
        onLogout={onLogout}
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
        {error && `Could not reach the gateway (${getEndpoint()}): ${error}`}
        {!loading && !error &&
          `${counts.Receipt} receipts · ${counts.LineItem} line items · ${counts.Cluster} clusters · ${counts.Merchant} merchants · ${counts.Vehicle} vehicles — from ${getEndpoint()}`}
      </div>
    </div>
  );
}
