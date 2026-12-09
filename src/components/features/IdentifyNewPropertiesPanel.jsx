import { useEffect, useState } from "react";
import { API_ENDPOINTS } from "../../constants/gisServices";
import { useAppDispatch, useAppSelector } from "../../lib/redux/hooks";
import { setActiveRightTool } from "../../lib/redux/slices/uiSlice";
import { setLayerChecked } from "../../lib/redux/slices/layerSlice";
import { arcgisQuery } from "../../services/api";
import { makeLayerKey } from "../../services/arcgis.service";
import { buildAdminWhere, formatIndianNumber, formatValue } from "../../utils/formatters";
import { downloadCsv } from "../../utils/csvExport";
import { SkeletonLine, SkeletonTable } from "../common/Skeleton";

const CHANGE_URL = API_ENDPOINTS.PROPERTY_CHANGE_DETECTION;
const LAYER_IDS = { total: 14, surveyed: 1401, new: 1402 };

export default function IdentifyNewPropertiesPanel() {
  const dispatch = useAppDispatch();
  const filters = useAppSelector((s) => s.filters);

  const [counts, setCounts] = useState({ total: null, surveyed: null, new: null });
  const [busy, setBusy] = useState("");
  const [showTable, setShowTable] = useState(false);
  const [activeTab, setActiveTab] = useState("total");
  const [rows, setRows] = useState([]);

  const where = buildAdminWhere(filters);

  async function refreshStats() {
    setBusy("Loading counts...");
    try {
      const fetchOne = async (id) => {
        try {
          const r = await arcgisQuery(CHANGE_URL, id, { where, returnCountOnly: "true" });
          return r.count ?? 0;
        } catch {
          const fallback = await arcgisQuery(CHANGE_URL, id, {
            where: "1=1",
            returnCountOnly: "true"
          });
          return fallback.count ?? 0;
        }
      };
      const [total, surveyed, nw] = await Promise.all([
        fetchOne(LAYER_IDS.total),
        fetchOne(LAYER_IDS.surveyed),
        fetchOne(LAYER_IDS.new)
      ]);
      setCounts({ total, surveyed, new: nw });
      setBusy("");
    } catch (err) {
      setBusy(err?.message || "Failed to load counts");
    }
  }

  useEffect(() => {
    refreshStats();
  }, [where]);

  async function loadTable(tab) {
    setActiveTab(tab);
    setShowTable(true);
    setBusy("Loading records...");
    try {
      const res = await arcgisQuery(CHANGE_URL, LAYER_IDS[tab], {
        where,
        outFields: "wardno,uniqueid,propertyid,gisid,parcelno,latitude,longitude,area",
        returnGeometry: "false",
        resultRecordCount: "100"
      });
      setRows((res.features || []).map((f) => f.attributes || {}));
      setBusy("");
    } catch (err) {
      setBusy(err?.message || "Failed to load table");
    }
  }

  const sharePct =
    counts.total && counts.new != null
      ? `${((counts.new / counts.total) * 100).toFixed(1)}%`
      : "—";

  const activateOnMap = (tab) => {
    dispatch(setLayerChecked({ key: makeLayerKey(CHANGE_URL, LAYER_IDS[tab]), checked: true }));
  };

  return (
    <div id="identifyNewPropertiesHost" className="np-root">
      {!showTable ? (
        <div className="np-main">
          <div className="np-head">
            <span className="np-heading">
              <strong>Identify New Properties</strong>
              <small>Property change overview</small>
            </span>
            <span className="np-head-actions">
              <span className="np-busy">{busy}</span>
              <button className="np-hbtn" type="button" onClick={refreshStats} title="Refresh">
                &#8635;
              </button>
              <button
                className="np-hbtn"
                type="button"
                onClick={() => dispatch(setActiveRightTool("statistics"))}
                title="Close"
              >
                &#10005;
              </button>
            </span>
          </div>

          <div className="np-scroll">
            <div className="np-sec">Property Statistics</div>
            <div className="np-kpis">
              <div className="np-k np-k1" onClick={() => activateOnMap("total")}>
                <b>{counts.total === null ? <SkeletonLine width="56px" height="20px" /> : formatIndianNumber(counts.total)}</b>Total Properties
              </div>
              <div className="np-k np-k2" onClick={() => activateOnMap("surveyed")}>
                <b>{counts.surveyed === null ? <SkeletonLine width="56px" height="20px" /> : formatIndianNumber(counts.surveyed)}</b>MPHS Surveyed
              </div>
              <div className="np-k np-k3" onClick={() => activateOnMap("new")}>
                <b>{counts.new === null ? <SkeletonLine width="56px" height="20px" /> : formatIndianNumber(counts.new)}</b>New Identified
              </div>
              <div className="np-k np-k4" onClick={() => activateOnMap("new")}>
                <b>{counts.total === null ? <SkeletonLine width="46px" height="20px" /> : sharePct}</b>New Property Share
              </div>
            </div>

            <button className="np-tblbtn" type="button" onClick={() => loadTable("total")}>
              &#9776; MIS Detail <span className="np-badge">{counts.total === null ? <SkeletonLine width="36px" height="12px" /> : formatIndianNumber(counts.total)}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="np-sheet" style={{ display: "flex", flexDirection: "column" }}>
          <div className="np-shead">
            <button className="np-ib" type="button" onClick={() => setShowTable(false)}>
              &#8592; Back
            </button>
            <b>MIS Detail</b>
            <button
              className="np-ib"
              type="button"
              onClick={() => {
                if (!rows.length) return;
                const cols = Object.keys(rows[0]);
                downloadCsv(
                  `identify-new-properties-${activeTab}.csv`,
                  cols,
                  rows.map((r) => cols.map((c) => r[c]))
                );
              }}
            >
              &#11015; CSV
            </button>
          </div>

          <div className="np-ttabs">
            {[
              ["total", "Total Property"],
              ["surveyed", "Surveyed"],
              ["new", "New Properties"]
            ].map(([tabKey, label]) => (
              <button
                key={tabKey}
                type="button"
                className={activeTab === tabKey ? "on" : ""}
                onClick={() => loadTable(tabKey)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="np-twrap">
            {rows.length === 0 ? (
              busy ? (
                <SkeletonTable rows={5} cols={4} />
              ) : (
                <div className="p-3 text-xs text-slate-500">No records found.</div>
              )
            ) : (
              <table>
                <thead>
                  <tr>
                    {Object.keys(rows[0]).map((col) => (
                      <th key={col}>{col}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => (
                    <tr key={idx}>
                      {Object.keys(rows[0]).map((col) => (
                        <td key={col}>{formatValue(row[col])}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
