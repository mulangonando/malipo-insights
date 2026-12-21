export default function Toolbar({
  weightMin,
  maxWeight,
  onWeight,
  search,
  onSearch,
  onExpandAll,
  onReset,
  merchants = [],
  merchant,
  onMerchant,
  user,
  onLogout,
}) {
  return (
    <div className="toolbar">
      <h1>Malipo KG Explorer</h1>

      <div className="control">
        <label htmlFor="weight">weight (price) ≥</label>
        <input
          id="weight"
          type="range"
          min="0"
          max={maxWeight || 100}
          step="1"
          value={weightMin}
          onChange={(e) => onWeight(Number(e.target.value))}
        />
        <span className="weight-val">{weightMin}</span>
      </div>

      {merchants.length > 0 && (
        <div className="control">
          <label htmlFor="merchant">merchant</label>
          <select id="merchant" value={merchant} onChange={(e) => onMerchant(e.target.value)}>
            <option value="">All merchants</option>
            {merchants.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      )}

      <button onClick={onExpandAll}>Expand All</button>
      <button className="ghost" onClick={onReset}>
        Reset
      </button>

      <input
        type="search"
        placeholder="Search items or clusters…"
        value={search}
        onChange={(e) => onSearch(e.target.value)}
      />

      {user && (
        <div className="toolbar-user">
          <span className="who">{user.email}</span>
          <button className="ghost" onClick={onLogout}>
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
