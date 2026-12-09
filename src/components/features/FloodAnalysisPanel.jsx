import { useEffect, useRef, useState } from "react";
import { API_ENDPOINTS } from "../../constants/gisServices";
import { useMapContext } from "../../hooks/useMapContext";
import { useAppSelector } from "../../lib/redux/hooks";
import { arcgisQuery } from "../../services/api";
import { requireArcGis } from "../../utils/arcgisLoader";
import { escapeSqlString, formatIndianNumber, formatValue } from "../../utils/formatters";
import { SkeletonLine, SkeletonTable } from "../common/Skeleton";

export default function FloodAnalysisPanel() {
  const { map, view } = useMapContext();
  const { ulb, ulbsList } = useAppSelector((s) => s.filters);

  const selectedUlbName =
    ulbsList.find((u) => String(u.ulb_cd) === String(ulb))?.ulbname || "All ULBs";

  const [levels, setLevels] = useState([]);
  const [selectedLevelIdx, setSelectedLevelIdx] = useState(-1);
  const [playing, setPlaying] = useState(false);
  const [affectedCount, setAffectedCount] = useState(0);
  const [affectedRows, setAffectedRows] = useState([]);
  const [status, setStatus] = useState("Select a ULB and water level to begin.");
  const [busy, setBusy] = useState(false);

  const refs = useRef({ floodLayer: null, impactLayer: null, timer: null });

  useEffect(() => {
    if (!map) return;
    let floodLayer = null;
    let impactLayer = null;

    requireArcGis(["esri/layers/MapImageLayer", "esri/layers/GraphicsLayer"]).then(
      ([MapImageLayer, GraphicsLayer]) => {
        floodLayer = new MapImageLayer({
          url: API_ENDPOINTS.FLOOD_WATER_LEVEL,
          sublayers: [{ id: 1, visible: false }]
        });
        impactLayer = new GraphicsLayer({ title: "Flood Impact", listMode: "hide" });
        map.addMany([floodLayer, impactLayer]);
        refs.current.floodLayer = floodLayer;
        refs.current.impactLayer = impactLayer;
      }
    );

    return () => {
      if (refs.current.timer) clearInterval(refs.current.timer);
      if (floodLayer && map) map.remove(floodLayer);
      if (impactLayer && map) map.remove(impactLayer);
      refs.current = { floodLayer: null, impactLayer: null, timer: null };
    };
  }, [map]);

  useEffect(() => {
    let cancelled = false;
    setLevels([]);
    setSelectedLevelIdx(-1);
    setAffectedCount(0);
    setAffectedRows([]);

    if (!ulb) {
      setStatus("Select a ULB from Administrative Filters to load flood levels.");
      return;
    }

    setStatus("Loading flood water levels...");
    arcgisQuery(API_ENDPOINTS.FLOOD_WATER_LEVEL, 1, {
      where: `ulb_cd='${escapeSqlString(ulb)}'`,
      outFields: "ulb_cd,maxwaterlevel",
      returnDistinctValues: "true",
      returnGeometry: "false"
    })
      .then((res) => {
        if (cancelled) return;
        const vals = [
          ...new Set(
            (res.features || [])
              .map((f) => Number(f.attributes?.maxwaterlevel))
              .filter((n) => Number.isFinite(n))
          )
        ].sort((a, b) => a - b);
        setLevels(vals);
        setStatus(
          vals.length
            ? `Loaded ${vals.length} flood level(s) for ${selectedUlbName}.`
            : `No flood water levels found for ${selectedUlbName}.`
        );
      })
      .catch((err) => {
        if (!cancelled) setStatus(err?.message || "Failed to load flood levels.");
      });

    return () => {
      cancelled = true;
    };
  }, [ulb, selectedUlbName]);

  useEffect(() => {
    const fl = refs.current.floodLayer;
    if (!fl) return;
    const sub = fl.findSublayerById(1);
    if (!sub) return;
    const levelVal = selectedLevelIdx >= 0 ? levels[selectedLevelIdx] : null;
    if (levelVal == null || !ulb) {
      sub.visible = false;
      return;
    }
    sub.visible = true;
    sub.definitionExpression = `ulb_cd='${escapeSqlString(ulb)}' AND maxwaterlevel=${levelVal}`;
  }, [selectedLevelIdx, levels, ulb]);

  useEffect(() => {
    if (!playing || levels.length === 0) return;
    const id = setInterval(() => {
      setSelectedLevelIdx((prev) => (prev + 1 >= levels.length ? 0 : prev + 1));
    }, 1500);
    refs.current.timer = id;
    return () => clearInterval(id);
  }, [playing, levels]);

  async function runImpactAnalysis() {
    const levelVal = selectedLevelIdx >= 0 ? levels[selectedLevelIdx] : null;
    if (!ulb || levelVal == null) {
      setStatus("Select a ULB and water level first.");
      return;
    }

    setBusy(true);
    setStatus("Running flood impact intersection...");
    try {
      const floodRes = await arcgisQuery(API_ENDPOINTS.FLOOD_WATER_LEVEL, 1, {
        where: `ulb_cd='${escapeSqlString(ulb)}' AND maxwaterlevel=${levelVal}`,
        outFields: "maxwaterlevel,ulb_cd",
        returnGeometry: "true",
        outSR: "4326"
      });
      const floodGeom = floodRes.features?.[0]?.geometry;
      if (!floodGeom) {
        setStatus("No flood polygon geometry returned for this level.");
        setBusy(false);
        return;
      }

      const bldgRes = await arcgisQuery(
        API_ENDPOINTS.FLOOD_BUILDING_DATA.replace(/\/1$/, ""),
        1,
        {
          where: `ulb_cd='${escapeSqlString(ulb)}'`,
          geometry: JSON.stringify(floodGeom),
          geometryType: "esriGeometryPolygon",
          inSR: "4326",
          spatialRel: "esriSpatialRelIntersects",
          outFields: "relation_id,e_nagarpalikaid,ownername,nooffloor,landusetype,building_hgt_m",
          returnGeometry: "true",
          outSR: "4326",
          resultRecordCount: "500"
        }
      );

      const feats = bldgRes.features || [];
      setAffectedCount(feats.length);
      setAffectedRows(feats.map((f) => f.attributes || {}));

      if (refs.current.impactLayer && feats.length) {
        const [Graphic, Polygon] = await requireArcGis([
          "esri/Graphic",
          "esri/geometry/Polygon"
        ]);
        refs.current.impactLayer.removeAll();
        feats.slice(0, 250).forEach((f) => {
          if (!f.geometry?.rings) return;
          refs.current.impactLayer.add(
            new Graphic({
              geometry: new Polygon({
                rings: f.geometry.rings,
                spatialReference: { wkid: 4326 }
              }),
              symbol: {
                type: "simple-fill",
                color: [220, 38, 38, 0.35],
                outline: { color: "#b91c1c", width: 1.5 }
              }
            })
          );
        });
      }

      setStatus(`Impact analysis complete: ${feats.length} affected building(s) at ${levelVal}m.`);
    } catch (err) {
      setStatus(err?.message || "Impact analysis failed.");
    } finally {
      setBusy(false);
    }
  }

  function handleReset() {
    setPlaying(false);
    setSelectedLevelIdx(-1);
    setAffectedCount(0);
    setAffectedRows([]);
    refs.current.impactLayer?.removeAll();
    const sub = refs.current.floodLayer?.findSublayerById(1);
    if (sub) sub.visible = false;
    setStatus("Flood analysis reset.");
  }

  const currentLevel = selectedLevelIdx >= 0 ? levels[selectedLevelIdx] : null;

  return (
    <div id="floodAnalysisHost">
      <div className="flood-control-panel">
        <div className="flood-card">
          <h3>
            <i className="fa-solid fa-water" /> Flood parameters
          </h3>
          <p className="flood-help">
            Use the administrative filters above the map. Select a ULB to load its available flood
            levels.
          </p>
          <div className="flood-current-admin">Active ULB: {selectedUlbName}</div>

          <label htmlFor="floodLevelSelect">Water level</label>
          <select
            id="floodLevelSelect"
            value={selectedLevelIdx}
            onChange={(e) => setSelectedLevelIdx(Number(e.target.value))}
          >
            <option value={-1}>Select water level</option>
            {levels.map((lvl, idx) => (
              <option key={lvl} value={idx}>
                {lvl} m
              </option>
            ))}
          </select>

          <label htmlFor="floodLevelSlider">Water level rise</label>
          <input
            id="floodLevelSlider"
            type="range"
            min={0}
            max={Math.max(0, levels.length - 1)}
            value={Math.max(0, selectedLevelIdx)}
            disabled={levels.length === 0}
            onChange={(e) => setSelectedLevelIdx(Number(e.target.value))}
          />
          <div className="flood-level-value">
            {currentLevel !== null ? `Water Level: ${currentLevel} m` : "Select a water level"}
          </div>

          <div className="flood-actions">
            <button
              type="button"
              onClick={() => {
                if (levels.length) setPlaying(true);
              }}
              disabled={!levels.length || playing}
            >
              ▶ Run simulation
            </button>
            <button type="button" onClick={() => setPlaying(false)} disabled={!playing}>
              Ⅱ Pause
            </button>
          </div>

          <button
            type="button"
            className="flood-impact-button"
            onClick={runImpactAnalysis}
            disabled={busy}
          >
            {busy ? "Analyzing..." : "View Impact Analysis"}
          </button>

          <button type="button" className="flood-reset-button" onClick={handleReset}>
            Clear / Reset Analysis
          </button>

          <div id="floodStatus" role="status">
            {status}
          </div>
        </div>

        <div className="flood-count-card">
          <span>Flood affected buildings</span>
          <strong>
            {busy ? (
              <SkeletonLine width="64px" height="20px" />
            ) : (
              formatIndianNumber(affectedCount)
            )}
          </strong>
        </div>

        {busy && (
          <div className="flood-card">
            <SkeletonTable rows={4} cols={3} />
          </div>
        )}

        {!busy && affectedRows.length > 0 && (
          <div className="flood-card overflow-x-auto">
            <h4 className="text-xs font-bold mb-2">Affected Properties (top {Math.min(50, affectedRows.length)})</h4>
            <table className="w-full text-[11px] border-collapse">
              <thead>
                <tr className="bg-slate-100 text-left">
                  <th className="p-1">Owner</th>
                  <th className="p-1">Floors</th>
                  <th className="p-1">Land Use</th>
                </tr>
              </thead>
              <tbody>
                {affectedRows.slice(0, 50).map((r, i) => (
                  <tr key={i} className="border-t">
                    <td className="p-1">{formatValue(r.ownername)}</td>
                    <td className="p-1">{formatValue(r.nooffloor)}</td>
                    <td className="p-1">{formatValue(r.landusetype)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
