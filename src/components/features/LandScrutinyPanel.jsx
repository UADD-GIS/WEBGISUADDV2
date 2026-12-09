import { useEffect, useRef, useState } from "react";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { LAND_SCRUTINY_SERVICES } from "../../constants/gisServices";
import { useMapContext } from "../../hooks/useMapContext";
import { apiClient, arcgisQuery } from "../../services/api";
import { requireArcGis } from "../../utils/arcgisLoader";
import { SkeletonCards, SkeletonLine } from "../common/Skeleton";

export default function LandScrutinyPanel() {
  const { map, view } = useMapContext();

  const [mode, setMode] = useState("latlong"); // latlong | polygon | kml
  const [lat, setLat] = useState("23.259900");
  const [lon, setLon] = useState("77.412600");
  const [coordPts, setCoordPts] = useState([
    { lat: "", lon: "" },
    { lat: "", lon: "" },
    { lat: "", lon: "" },
    { lat: "", lon: "" }
  ]);
  const [showCoordPoly, setShowCoordPoly] = useState(false);
  const [kmlUrl, setKmlUrl] = useState("");
  const [status, setStatus] = useState("Ready for building land scrutiny.");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [summary, setSummary] = useState({
    affected: 0,
    groundElev: "-",
    topElev: "-",
    buildingHeight: "-"
  });

  const refs = useRef({ buildingLayer: null, sketch: null, activeGeometry: null });

  useEffect(() => {
    if (!map || !view) return;
    let buildingLayer = null;
    let sketch = null;

    requireArcGis(["esri/layers/GraphicsLayer", "esri/widgets/Sketch/SketchViewModel"]).then(
      ([GraphicsLayer, SketchViewModel]) => {
        buildingLayer = new GraphicsLayer({ title: "Land Scrutiny Input", listMode: "hide" });
        map.add(buildingLayer);
        sketch = new SketchViewModel({
          view,
          layer: buildingLayer,
          polygonSymbol: {
            type: "simple-fill",
            color: [37, 99, 235, 0.18],
            outline: { color: "#1d4ed8", width: 2.5 }
          }
        });
        sketch.on("create", (ev) => {
          if (ev.state === "complete") {
            refs.current.activeGeometry = ev.graphic.geometry;
            setStatus("Polygon captured on map. Click Run Land Scrutiny.");
          }
        });
        refs.current = { buildingLayer, sketch, activeGeometry: null };
      }
    );

    return () => {
      if (buildingLayer && map) map.remove(buildingLayer);
      refs.current = { buildingLayer: null, sketch: null, activeGeometry: null };
    };
  }, [map, view]);

  async function locatePoint() {
    const la = Number(lat);
    const lo = Number(lon);
    if (!Number.isFinite(la) || !Number.isFinite(lo)) {
      setStatus("Enter valid Latitude and Longitude.");
      return;
    }
    const [Point, Graphic] = await requireArcGis(["esri/geometry/Point", "esri/Graphic"]);
    const pt = new Point({ latitude: la, longitude: lo, spatialReference: { wkid: 4326 } });
    refs.current.activeGeometry = pt;
    refs.current.buildingLayer?.removeAll();
    refs.current.buildingLayer?.add(
      new Graphic({
        geometry: pt,
        symbol: {
          type: "simple-marker",
          color: "#ef4444",
          size: 11,
          outline: { color: "#fff", width: 2 }
        }
      })
    );
    view?.goTo({ target: pt, zoom: 16 }).catch(() => {});
    setStatus("Point placed on map. Click Run Land Scrutiny.");
  }

  async function createCoordPolygon() {
    const rings = coordPts
      .map((p) => [Number(p.lon), Number(p.lat)])
      .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
    if (rings.length < 3) {
      setStatus("Enter at least 3 valid coordinate pairs.");
      return;
    }
    rings.push(rings[0]);
    const [Polygon, Graphic] = await requireArcGis(["esri/geometry/Polygon", "esri/Graphic"]);
    const poly = new Polygon({ rings: [rings], spatialReference: { wkid: 4326 } });
    refs.current.activeGeometry = poly;
    refs.current.buildingLayer?.removeAll();
    refs.current.buildingLayer?.add(
      new Graphic({
        geometry: poly,
        symbol: {
          type: "simple-fill",
          color: [37, 99, 235, 0.2],
          outline: { color: "#1d4ed8", width: 2.5 }
        }
      })
    );
    view?.goTo(poly.extent.expand(1.4)).catch(() => {});
    setStatus("Coordinate polygon created. Click Run Land Scrutiny.");
  }

  function handleKmlUpload(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const xml = new DOMParser().parseFromString(String(reader.result || ""), "application/xml");
        const coordNode = xml.querySelector("Polygon coordinates, LinearRing coordinates, Point coordinates");
        if (!coordNode) throw new Error("No coordinates found in KML.");
        const coords = coordNode.textContent
          .trim()
          .split(/\s+/)
          .map((p) => p.split(",").map(Number))
          .filter((c) => Number.isFinite(c[0]) && Number.isFinite(c[1]))
          .map((c) => [c[0], c[1]]);

        const [Polygon, Point, Graphic] = await requireArcGis([
          "esri/geometry/Polygon",
          "esri/geometry/Point",
          "esri/Graphic"
        ]);
        const geom =
          coords.length >= 3
            ? new Polygon({ rings: [coords], spatialReference: { wkid: 4326 } })
            : new Point({ longitude: coords[0][0], latitude: coords[0][1], spatialReference: { wkid: 4326 } });
        refs.current.activeGeometry = geom;
        refs.current.buildingLayer?.removeAll();
        refs.current.buildingLayer?.add(new Graphic({ geometry: geom }));
        view?.goTo(geom.extent || geom).catch(() => {});
        setStatus("KML loaded. Click Run Land Scrutiny.");
      } catch (err) {
        setStatus(err?.message || "Failed to parse KML.");
      }
    };
    reader.readAsText(file);
  }

  async function runScrutiny() {
    let geom = refs.current.activeGeometry;
    if (!geom && mode === "latlong") {
      await locatePoint();
      geom = refs.current.activeGeometry;
    }
    if (!geom) {
      setStatus("Provide a building location (Lat/Long, Polygon, or KML) first.");
      return;
    }

    setLoading(true);
    setStatus("Running ABPAS land scrutiny checks...");

    try {
      const geomJson = geom.toJSON();
      const geometryType =
        geom.type === "polygon" ? "esriGeometryPolygon" : "esriGeometryPoint";
      const inSR = String(geom.spatialReference?.wkid || 4326);

      const checkKeys = ["aai", "housingBoard", "asi", "development", "simhasth", "smartcity", "green"];
      const tableRows = [];
      let topElevVal = null;

      await Promise.all(
        checkKeys.map(async (key) => {
          const svc = LAND_SCRUTINY_SERVICES[key];
          try {
            const res = await arcgisQuery(svc.url, svc.id, {
              geometry: JSON.stringify(geomJson),
              geometryType,
              inSR,
              spatialRel: "esriSpatialRelIntersects",
              outFields: "*",
              returnGeometry: "false"
            });
            const feats = res.features || [];
            const affected = feats.length > 0;
            const attr = feats[0]?.attributes || {};
            if (key === "aai" && affected) {
              const elevKey = Object.keys(attr).find((k) => /elev|top|height|amsl/i.test(k));
              if (elevKey && Number.isFinite(Number(attr[elevKey]))) {
                topElevVal = Number(attr[elevKey]);
              }
            }
            tableRows.push({
              layer: svc.title,
              affected: affected ? "Yes" : "No",
              feature: attr.name || attr.colony_name || attr.monument_name || attr.zone || (affected ? `${feats.length} feature(s)` : "Clear"),
              remarks: affected ? "Falls inside scrutiny zone" : "No restriction"
            });
          } catch {
            tableRows.push({
              layer: svc.title,
              affected: "Error",
              feature: "—",
              remarks: "Service unreachable"
            });
          }
        })
      );

      // Query DEM elevation
      let groundElevVal = null;
      try {
        const pt = geom.extent ? geom.extent.center : geom;
        const { data } = await apiClient.get(`${LAND_SCRUTINY_SERVICES.dem.url}/identify`, {
          params: {
            f: "json",
            geometry: JSON.stringify({ x: pt.x ?? pt.longitude, y: pt.y ?? pt.latitude }),
            geometryType: "esriGeometryPoint",
            sr: inSR
          }
        });
        const v = Number(data?.value);
        if (Number.isFinite(v)) groundElevVal = v;
      } catch {
        // DEM optional
      }

      const affectedCount = tableRows.filter((r) => r.affected === "Yes").length;
      const permHeight =
        topElevVal !== null && groundElevVal !== null ? (topElevVal - groundElevVal).toFixed(2) : "-";

      setResults(tableRows);
      setSummary({
        affected: affectedCount,
        groundElev: groundElevVal !== null ? `${groundElevVal.toFixed(2)} m` : "-",
        topElev: topElevVal !== null ? `${topElevVal.toFixed(2)} m` : "-",
        buildingHeight: permHeight !== "-" ? `${permHeight} m` : "-"
      });
      setStatus(`Scrutiny complete: ${affectedCount} intersecting restriction layer(s).`);
    } catch (err) {
      setStatus(err?.message || "Land scrutiny failed.");
    } finally {
      setLoading(false);
    }
  }

  function downloadReport() {
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    doc.setFontSize(14);
    doc.text("GARUD MP — ABPAS Land Scrutiny Report", 14, 16);
    doc.setFontSize(9);
    doc.text(`Generated: ${new Date().toLocaleString("en-IN")}`, 14, 22);
    doc.text(
      `Ground Elevation: ${summary.groundElev} | Permissible Top: ${summary.topElev} | Max Height: ${summary.buildingHeight}`,
      14,
      28
    );

    autoTable(doc, {
      startY: 34,
      head: [["Layer", "Affected", "Feature / Zone", "Remarks"]],
      body: results.map((r) => [r.layer, r.affected, r.feature, r.remarks])
    });
    doc.save("land-scrutiny-report.pdf");
  }

  return (
    <div id="landScrutinyHost">
      <div id="landScrutinyPanel">
        <div id="status" style={{ marginBottom: "11px" }}>
          {loading ? "Running scrutiny analysis..." : status}
        </div>

        <div className="panelCard">
          <div className="panelCardHeader">📍 Building Location</div>
          <div className="panelCardBody">
            <div className="modeGrid">
              <button
                type="button"
                className={`modeButton ${mode === "latlong" ? "active" : ""}`}
                onClick={() => setMode("latlong")}
              >
                Lat / Long
              </button>
              <button
                type="button"
                className={`modeButton ${mode === "polygon" ? "active" : ""}`}
                onClick={() => setMode("polygon")}
              >
                Polygon
              </button>
              <button
                type="button"
                className={`modeButton ${mode === "kml" ? "active" : ""}`}
                onClick={() => setMode("kml")}
              >
                KML
              </button>
            </div>

            {mode === "latlong" && (
              <div style={{ marginTop: "12px" }}>
                <div className="coordinateGrid">
                  <div className="inputGroup">
                    <label>Latitude</label>
                    <input type="number" step="any" value={lat} onChange={(e) => setLat(e.target.value)} />
                  </div>
                  <div className="inputGroup">
                    <label>Longitude</label>
                    <input type="number" step="any" value={lon} onChange={(e) => setLon(e.target.value)} />
                  </div>
                </div>
                <button
                  type="button"
                  className="actionButton btnPrimary"
                  style={{ width: "100%" }}
                  onClick={locatePoint}
                >
                  📍 Show Building Location
                </button>
              </div>
            )}

            {mode === "polygon" && (
              <div style={{ marginTop: "12px" }}>
                <button
                  type="button"
                  className="actionButton btnPrimary"
                  style={{ width: "100%" }}
                  onClick={() => refs.current.sketch?.create("polygon")}
                >
                  ⬡ Draw on Map
                </button>
                <button
                  type="button"
                  className="actionButton btnSecondary"
                  style={{ width: "100%", marginTop: "7px" }}
                  onClick={() => setShowCoordPoly((v) => !v)}
                >
                  ＋ Use 4 Coordinates
                </button>
                {showCoordPoly && (
                  <div style={{ marginTop: "9px" }}>
                    <div className="coordinateGrid">
                      {coordPts.map((pt, i) => (
                        <div key={i} className="col-span-2 grid grid-cols-2 gap-2">
                          <input
                            type="number"
                            step="any"
                            placeholder={`P${i + 1} Lat`}
                            value={pt.lat}
                            onChange={(e) =>
                              setCoordPts((prev) =>
                                prev.map((x, idx) => (idx === i ? { ...x, lat: e.target.value } : x))
                              )
                            }
                          />
                          <input
                            type="number"
                            step="any"
                            placeholder={`P${i + 1} Lon`}
                            value={pt.lon}
                            onChange={(e) =>
                              setCoordPts((prev) =>
                                prev.map((x, idx) => (idx === i ? { ...x, lon: e.target.value } : x))
                              )
                            }
                          />
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      className="actionButton btnPrimary"
                      style={{ width: "100%", marginTop: "8px" }}
                      onClick={createCoordPolygon}
                    >
                      Create Polygon from Coordinates
                    </button>
                  </div>
                )}
              </div>
            )}

            {mode === "kml" && (
              <div style={{ marginTop: "12px" }}>
                <div className="inputGroup">
                  <label>Upload KML File</label>
                  <input type="file" accept=".kml" onChange={(e) => handleKmlUpload(e.target.files?.[0])} />
                </div>
                <div className="inputGroup mt-2">
                  <label>KML URL</label>
                  <input
                    type="url"
                    placeholder="https://example.com/building.kml"
                    value={kmlUrl}
                    onChange={(e) => setKmlUrl(e.target.value)}
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="panelCard">
          <div className="panelCardHeader">⚙️ Analysis Control</div>
          <div className="panelCardBody">
            <div className="actionGrid">
              <button type="button" className="actionButton btnSuccess" onClick={runScrutiny} disabled={loading}>
                ▶ Run Land Scrutiny
              </button>
              <button
                type="button"
                className="actionButton btnSecondary"
                onClick={() => {
                  refs.current.buildingLayer?.removeAll();
                  refs.current.activeGeometry = null;
                  setResults([]);
                  setSummary({ affected: 0, groundElev: "-", topElev: "-", buildingHeight: "-" });
                  setStatus("Ready for building land scrutiny.");
                }}
              >
                ✕ Clear
              </button>
            </div>

            <button
              type="button"
              className="actionButton btnDanger"
              style={{ width: "100%", marginTop: "8px" }}
              disabled={!results.length}
              onClick={downloadReport}
            >
              📄 Download PDF Report
            </button>
          </div>
        </div>

        <div className="panelCard">
          <div className="panelCardHeader">📊 Analysis Summary</div>
          <div className="panelCardBody">
            {loading ? (
              <SkeletonCards count={2} />
            ) : (
              <div className="summaryGrid">
                <div className="summaryItem">
                  <div className="summaryLabel">Affected Layers</div>
                  <div className="summaryValue">{summary.affected}</div>
                </div>
                <div className="summaryItem">
                  <div className="summaryLabel">Ground Elevation</div>
                  <div className="summaryValue">{summary.groundElev}</div>
                </div>
                <div className="summaryItem">
                  <div className="summaryLabel">Permissible Top Elevation</div>
                  <div className="summaryValue">{summary.topElev}</div>
                </div>
                <div className="summaryItem">
                  <div className="summaryLabel">Permissible Building Height</div>
                  <div className="summaryValue">{summary.buildingHeight}</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {loading && (
          <div className="panelCard">
            <div className="panelCardHeader">📋 Scrutiny Results</div>
            <div className="panelCardBody">
              <SkeletonLine width="100%" height="14px" />
              <SkeletonLine width="85%" height="12px" style={{ marginTop: "8px" }} />
              <SkeletonLine width="70%" height="12px" style={{ marginTop: "8px" }} />
            </div>
          </div>
        )}

        {results.length > 0 && (
          <div className="panelCard">
            <div className="panelCardHeader">📋 Scrutiny Results</div>
            <div className="panelCardBody overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-left">
                    <th className="p-1.5">Layer</th>
                    <th className="p-1.5">Affected</th>
                    <th className="p-1.5">Remarks</th>
                  </tr>
                </thead>
                <tbody>
                  {results.map((r) => (
                    <tr key={r.layer} className="border-t">
                      <td className="p-1.5 font-medium">{r.layer}</td>
                      <td className={`p-1.5 font-bold ${r.affected === "Yes" ? "text-red-600" : "text-emerald-600"}`}>
                        {r.affected}
                      </td>
                      <td className="p-1.5">{r.remarks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
