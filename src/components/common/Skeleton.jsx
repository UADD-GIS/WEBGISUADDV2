export function SkeletonLine({
  width = "100%",
  height = "12px",
  radius = "6px",
  className = "",
  style = {}
}) {
  return (
    <span
      className={`garud-skeleton ${className}`.trim()}
      style={{ width, height, borderRadius: radius, ...style }}
      aria-hidden="true"
    />
  );
}

export function SkeletonTable({ rows = 5, cols = 4 }) {
  const rowList = Array.from({ length: rows });
  const colList = Array.from({ length: cols });
  return (
    <div className="garud-skeleton-table" role="status" aria-label="Loading records">
      <div className="garud-skeleton-table-head">
        {colList.map((_, c) => (
          <SkeletonLine key={c} height="13px" width={`${65 + ((c * 13) % 30)}%`} />
        ))}
      </div>
      {rowList.map((_, r) => (
        <div key={r} className="garud-skeleton-table-row">
          {colList.map((_, c) => (
            <SkeletonLine key={c} height="11px" width={`${55 + (((r + c) * 17) % 40)}%`} />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SkeletonCards({ count = 3 }) {
  return (
    <div className="garud-skeleton-cards" role="status" aria-label="Loading cards">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="garud-skeleton-card">
          <SkeletonLine width="55%" height="11px" />
          <SkeletonLine width="40%" height="20px" style={{ marginTop: "8px" }} />
          <SkeletonLine width="35%" height="10px" style={{ marginTop: "6px" }} />
        </div>
      ))}
    </div>
  );
}

export function MapSkeleton({ label = "Loading GIS map & services..." }) {
  return (
    <div className="garud-map-skeleton" role="status" aria-live="polite">
      <div className="garud-map-skeleton-card">
        <SkeletonLine width="160px" height="14px" />
        <SkeletonLine width="220px" height="10px" style={{ marginTop: "8px" }} />
        <span className="garud-map-skeleton-text">{label}</span>
      </div>
    </div>
  );
}
