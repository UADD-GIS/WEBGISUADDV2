import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "../../lib/redux/hooks";
import { setDataGridOpen, toggleDataGridMaximized } from "../../lib/redux/slices/uiSlice";
import { fetchLayerFeatures } from "../../services/arcgis.service";
import { downloadCsv } from "../../utils/csvExport";
import { SkeletonTable } from "../common/Skeleton";

export default function DataGridPanel() {
  const dispatch = useAppDispatch();
  const { dataGridOpen, dataGridMaximized } = useAppSelector((s) => s.ui);
  const { activeTableLayerKey, layerCounts } = useAppSelector((s) => s.layers);
  const filters = useAppSelector((s) => s.filters);

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const activeLayer = activeTableLayerKey ? layerCounts[activeTableLayerKey] : null;

  useEffect(() => {
    if (!dataGridOpen || !activeLayer) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    fetchLayerFeatures(activeLayer.url, activeLayer.id, filters, 200)
      .then((features) => {
        if (!cancelled) setRows(features.map((f) => f.attributes || {}));
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || "Failed to load attribute records");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [dataGridOpen, activeLayer, filters]);

  if (!dataGridOpen) return null;

  const headers = rows.length ? Object.keys(rows[0]) : [];

  const handleDownload = () => {
    if (!rows.length) return;
    downloadCsv(
      `${(activeLayer?.title || "layer-records").replace(/\s+/g, "_")}.csv`,
      headers,
      rows.map((r) => headers.map((h) => r[h]))
    );
  };

  return (
    <div id="dataGridPanel" className={`data-grid-panel show ${dataGridMaximized ? "maximized" : ""}`}>
      <div className="grid-header">
        <span id="gridTitle">
          {activeLayer ? `${activeLayer.title} — Layer Records (${rows.length})` : "Layer Records"}
        </span>

        <div className="grid-actions">
          <button
            type="button"
            title="Maximize / Restore"
            onClick={() => dispatch(toggleDataGridMaximized())}
          >
            <i className={`fa-solid fa-${dataGridMaximized ? "compress" : "expand"}`} />
          </button>
          <button type="button" title="Download CSV" onClick={handleDownload}>
            <i className="fa-solid fa-download" />
          </button>
          <button type="button" title="Close" onClick={() => dispatch(setDataGridOpen(false))}>
            <i className="fa-solid fa-xmark" />
          </button>
        </div>
      </div>

      <div className="grid-body">
        {loading && <SkeletonTable rows={6} cols={5} />}
        {error && <div className="p-4 text-xs text-red-600">{error}</div>}
        {!loading && !error && rows.length === 0 && (
          <div className="p-4 text-xs text-slate-500">No attribute records found for current filter.</div>
        )}
        {!loading && rows.length > 0 && (
          <table id="attributeTable">
            <thead>
              <tr>
                {headers.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  {headers.map((h) => (
                    <td key={h}>{r[h] ?? ""}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
