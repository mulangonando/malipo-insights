export default function Toolbar({
  weightMin,
  maxWeight,
  onWeight,
  search,
  onSearch,
  onExpandAll,
  onReset,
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
    </div>
  );
}
