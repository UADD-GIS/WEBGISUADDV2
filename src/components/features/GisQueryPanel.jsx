import { useEffect, useMemo, useRef, useState } from "react";
import { GIS_LAYERS } from "../../constants/gisServices";
import { useMapContext } from "../../hooks/useMapContext";
import { useAppSelector } from "../../lib/redux/hooks";
import { arcgisQuery, fetchLayerMetadata } from "../../services/api";
import { requireArcGis } from "../../utils/arcgisLoader";
import { downloadCsv } from "../../utils/csvExport";
import { buildAdminWhere, escapeSqlString, formatValue } from "../../utils/formatters";
import { SkeletonTable } from "../common/Skeleton";

const COLORS = ["#dc2626", "#2563eb", "#7c3aed", "#d97706", "#0891b2", "#16a34a"];

function makeKey(layer) {
  return `${layer.url}|${layer.id}`;
}

function geometryTypeName(type) {
  if (type?.includes("Polygon")) return "polygon";
  if (type?.includes("Polyline")) return "polyline";
  if (type?.includes("Multipoint")) return "multipoint";
  return "point";
}

function literalValue(field, value) {
  if (
    [
      "esriFieldTypeInteger",
      "esriFieldTypeSmallInteger",
      "esriFieldTypeDouble",
      "esriFieldTypeSingle",
      "esriFieldTypeOID"
    ].includes(field?.type)
  ) {
    if (!Number.isFinite(Number(value))) {
      throw new Error(`Enter a numeric value for ${field.alias || field.name}.`);
    }
    return String(Number(value));
  }
  if (field?.type === "esriFieldTypeDate") return `DATE '${escapeSqlString(value)}'`;
  return `'${escapeSqlString(value)}'`;
}

export default function GisQueryPanel() {
  const { map, view } = useMapContext();
  const filters = useAppSelector((s) => s.filters);

  const allLayers = useMemo(
    () =>
      GIS_LAYERS.flatMap((group) =>
        (group.layers || []).map((l) => ({
          url: String(group.url || "").replace(/\/$/, ""),
          id: Number(l.id),
          title: l.title,
          group: group.title
        }))
      ),
    []
  );

  const [targets, setTargets] = useState([{ id: 1, layerKey: "", fields: [], conditions: [] }]);
  const [sourceLayerKey, setSourceLayerKey] = useState("");
  const [sourceMode, setSourceMode] = useState("layer");
  const [relation, setRelation] = useState("");
  const [bufferMeters, setBufferMeters] = useState("");
  const [lat, setLat] = useState("");
  const [lon, setLon] = useState("");
  const [drawState, setDrawState] = useState("No geometry selected");
  const [status, setStatus] = useState({ text: "Ready to build a query.", type: "" });
  const [results, setResults] = useState([]);
  const [sourceCount, setSourceCount] = useState(0);

  const layersRef = useRef({ sourcesLayer: null, resultsLayer: null, sketch: null, sourceGeom: null });

  useEffect(() => {
    if (!map || !view) return;
    let sourcesLayer = null;
    let resultsLayer = null;
    let sketch = null;

    requireArcGis(["esri/layers/GraphicsLayer", "esri/widgets/Sketch/SketchViewModel"]).then(
      ([GraphicsLayer, SketchViewModel]) => {
        sourcesLayer = new GraphicsLayer({ title: "GIS Query Source", listMode: "hide" });
        resultsLayer = new GraphicsLayer({ title: "GIS Query Results", listMode: "hide" });
        map.addMany([sourcesLayer, resultsLayer]);

        sketch = new SketchViewModel({
          view,
          layer: sourcesLayer,
          pointSymbol: {
            type: "simple-marker",
            color: "#16a34a",
            size: 12,
            outline: { color: "#fff", width: 2 }
          },
          polylineSymbol: { type: "simple-line", color: "#16a34a", width: 4 },
          polygonSymbol: {
            type: "simple-fill",
            color: [22, 163, 74, 0.16],
            outline: { color: "#16a34a", width: 3 }
          }
        });
        sketch.on("create", (event) => {
          if (event.state === "complete") {
            layersRef.current.sourceGeom = event.graphic.geometry;
            setDrawState("Source geometry ready");
          }
        });
        layersRef.current = { sourcesLayer, resultsLayer, sketch, sourceGeom: null };
      }
    );

    return () => {
      if (sourcesLayer && map) map.remove(sourcesLayer);
      if (resultsLayer && map) map.remove(resultsLayer);
      layersRef.current = { sourcesLayer: null, resultsLayer: null, sketch: null, sourceGeom: null };
    };
  }, [map, view]);

  async function loadFieldsForTarget(targetId, layerKey) {
    const layer = allLayers.find((l) => makeKey(l) === layerKey);
    if (!layer) {
      setTargets((prev) =>
        prev.map((t) => (t.id === targetId ? { ...t, layerKey, fields: [], conditions: [] } : t))
      );
      return;
    }
    try {
      const info = await fetchLayerMetadata(layer.url, layer.id);
      const usable = (info.fields || []).filter(
        (f) =>
          ![
            "esriFieldTypeOID",
            "esriFieldTypeGeometry",
            "esriFieldTypeBlob",
            "esriFieldTypeRaster"
          ].includes(f.type)
      );
      setTargets((prev) =>
        prev.map((t) =>
          t.id === targetId
            ? {
                ...t,
                layerKey,
                fields: usable,
                conditions: usable.length
                  ? [{ id: Date.now(), field: usable[0].name, op: "=", val: "", val2: "" }]
                  : []
              }
            : t
        )
      );
    } catch (err) {
      setStatus({ text: err?.message || "Failed to load layer fields", type: "error" });
    }
  }

  function handleKmlFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const xml = new DOMParser().parseFromString(String(reader.result || ""), "application/xml");
        if (xml.querySelector("parsererror")) throw new Error("Could not read KML file.");
        const polyNode = xml.querySelector("Polygon coordinates, Polygon LinearRing coordinates");
        const lineNode = xml.querySelector("LineString coordinates");
        const coordNode = polyNode || lineNode || xml.querySelector("Point coordinates");
        if (!coordNode) throw new Error("No supported geometry found in KML.");

        const coords = coordNode.textContent
          .trim()
          .split(/\s+/)
          .map((p) => p.split(",").map(Number))
          .filter((c) => Number.isFinite(c[0]) && Number.isFinite(c[1]))
          .map((c) => [c[0], c[1]]);

        const [Polygon, Polyline, Point, Graphic] = await requireArcGis([
          "esri/geometry/Polygon",
          "esri/geometry/Polyline",
          "esri/geometry/Point",
          "esri/Graphic"
        ]);
        const sr = { wkid: 4326 };
        const geom =
          polyNode && coords.length >= 4
            ? new Polygon({ rings: [coords], spatialReference: sr })
            : lineNode && coords.length >= 2
              ? new Polyline({ paths: [coords], spatialReference: sr })
              : new Point({ x: coords[0][0], y: coords[0][1], spatialReference: sr });

        layersRef.current.sourceGeom = geom;
        layersRef.current.sourcesLayer?.removeAll();
        layersRef.current.sourcesLayer?.add(new Graphic({ geometry: geom }));
        setDrawState(`KML geometry ready (${coords.length} points)`);
        view?.goTo(geom.extent || geom).catch(() => {});
      } catch (err) {
        setStatus({ text: err?.message || "Invalid KML", type: "error" });
      }
    };
    reader.readAsText(file);
  }

  async function handleRunQuery() {
    const { sourcesLayer, resultsLayer, sourceGeom } = layersRef.current;
    if (!view || !resultsLayer) {
      setStatus({ text: "Map is still initializing.", type: "error" });
      return;
    }

    const activeTargets = targets
      .map((t) => ({ ...t, layer: allLayers.find((l) => makeKey(l) === t.layerKey) }))
      .filter((t) => t.layer);
    if (!activeTargets.length) {
      setStatus({ text: "Select at least one target layer.", type: "error" });
      return;
    }

    try {
      setStatus({ text: "Preparing query...", type: "loading" });
      sourcesLayer?.removeAll();
      resultsLayer?.removeAll();
      setResults([]);

      const [Graphic, Point, Polyline, Polygon, geometryEngine] = await requireArcGis([
        "esri/Graphic",
        "esri/geometry/Point",
        "esri/geometry/Polyline",
        "esri/geometry/Polygon",
        "esri/geometry/geometryEngine"
      ]);

      let queryGeom = null;
      let srcCount = 0;

      if (sourceMode === "point") {
        if (sourceGeom?.type === "point") {
          queryGeom = sourceGeom;
        } else if (lat && lon) {
          queryGeom = new Point({
            latitude: Number(lat),
            longitude: Number(lon),
            spatialReference: { wkid: 4326 }
          });
        }
        if (queryGeom) srcCount = 1;
      } else if (["polygon", "polyline", "kml"].includes(sourceMode)) {
        if (!sourceGeom) throw new Error("Draw or upload a source geometry first.");
        queryGeom = sourceGeom;
        srcCount = 1;
      } else if (sourceLayerKey) {
        const srcLayer = allLayers.find((l) => makeKey(l) === sourceLayerKey);
        if (srcLayer) {
          const res = await arcgisQuery(srcLayer.url, srcLayer.id, {
            where: buildAdminWhere(filters),
            outFields: "*",
            returnGeometry: "true",
            outSR: "4326",
            resultRecordCount: "500"
          });
          const srcInfo = await fetchLayerMetadata(srcLayer.url, srcLayer.id);
          const gType = geometryTypeName(srcInfo.geometryType);
          const geoms = (res.features || [])
            .filter((f) => f.geometry)
            .map((f) =>
              gType === "polygon"
                ? new Polygon({ ...f.geometry, spatialReference: { wkid: 4326 } })
                : gType === "polyline"
                  ? new Polyline({ ...f.geometry, spatialReference: { wkid: 4326 } })
                  : new Point({ ...f.geometry, spatialReference: { wkid: 4326 } })
            );
          srcCount = geoms.length;
          if (geoms.length === 1) queryGeom = geoms[0];
          else if (geoms.length > 1) queryGeom = geometryEngine.union(geoms);
        }
      }

      if (queryGeom && relation === "buffer") {
        const dist = Number(bufferMeters);
        if (!(dist > 0)) throw new Error("Enter buffer distance > 0.");
        queryGeom = geometryEngine.geodesicBuffer(queryGeom, dist, "meters");
      }

      const out = [];
      for (let i = 0; i < activeTargets.length; i++) {
        const t = activeTargets[i];
        setStatus({ text: `Querying ${t.layer.title}...`, type: "loading" });
        const info = await fetchLayerMetadata(t.layer.url, t.layer.id);
        const condParts = t.conditions
          .map((c) => {
            const fieldObj = t.fields.find((f) => f.name === c.field);
            if (!fieldObj) return "";
            if (c.op === "IS NULL" || c.op === "IS NOT NULL") return `${c.field} ${c.op}`;
            if (c.op === "BETWEEN" && c.val && c.val2) {
              return `${c.field} BETWEEN ${literalValue(fieldObj, c.val)} AND ${literalValue(fieldObj, c.val2)}`;
            }
            if (c.val) {
              return c.op === "LIKE"
                ? `${c.field} LIKE '%${escapeSqlString(c.val)}%'`
                : `${c.field} ${c.op} ${literalValue(fieldObj, c.val)}`;
            }
            return "";
          })
          .filter(Boolean);

        const adminW = buildAdminWhere(filters);
        const where =
          [adminW !== "1=1" ? adminW : "", ...condParts].filter(Boolean).join(" AND ") || "1=1";

        const params = {
          where,
          outFields: "*",
          returnGeometry: "true",
          outSR: "4326",
          resultRecordCount: "500"
        };

        if (queryGeom) {
          const geomJson = queryGeom.toJSON();
          const gType =
            queryGeom.type === "point"
              ? "esriGeometryPoint"
              : queryGeom.type === "polyline"
                ? "esriGeometryPolyline"
                : "esriGeometryPolygon";
          params.geometry = JSON.stringify(geomJson);
          params.geometryType = gType;
          params.inSR = String(queryGeom.spatialReference?.wkid || 4326);
          params.spatialRel =
            relation === "within"
              ? "esriSpatialRelWithin"
              : relation === "contains"
                ? "esriSpatialRelContains"
                : "esriSpatialRelIntersects";
        }

        const data = await arcgisQuery(t.layer.url, t.layer.id, params);
        const color = COLORS[i % COLORS.length];
        const tGeomType = geometryTypeName(info.geometryType);

        (data.features || []).forEach((feat) => {
          out.push({
            layerTitle: t.layer.title,
            color,
            attributes: feat.attributes || {},
            geometry: feat.geometry,
            geometryType: tGeomType
          });
          if (feat.geometry) {
            const g =
              tGeomType === "polygon"
                ? new Polygon({ ...feat.geometry, spatialReference: { wkid: 4326 } })
                : tGeomType === "polyline"
                  ? new Polyline({ ...feat.geometry, spatialReference: { wkid: 4326 } })
                  : new Point({ ...feat.geometry, spatialReference: { wkid: 4326 } });
            const sym =
              tGeomType === "polygon"
                ? { type: "simple-fill", color: `${color}26`, outline: { color, width: 2 } }
                : tGeomType === "polyline"
                  ? { type: "simple-line", color, width: 3 }
                  : {
                      type: "simple-marker",
                      color,
                      size: 9,
                      outline: { color: "#fff", width: 1.5 }
                    };
            resultsLayer.add(new Graphic({ geometry: g, symbol: sym }));
          }
        });
      }

      setSourceCount(srcCount);
      setResults(out);
      setStatus({ text: `${out.length.toLocaleString()} feature(s) found.`, type: "success" });
    } catch (err) {
      setStatus({ text: err?.message || "Query failed.", type: "error" });
    }
  }

  function handleReset() {
    layersRef.current.sourcesLayer?.removeAll();
    layersRef.current.resultsLayer?.removeAll();
    layersRef.current.sourceGeom = null;
    setTargets([{ id: 1, layerKey: "", fields: [], conditions: [] }]);
    setSourceLayerKey("");
    setSourceMode("layer");
    setRelation("");
    setBufferMeters("");
    setLat("");
    setLon("");
    setDrawState("No geometry selected");
    setResults([]);
    setSourceCount(0);
    setStatus({ text: "Ready to build a query.", type: "" });
  }

  const fields = results.length ? Object.keys(results[0].attributes).slice(0, 10) : [];

  return (
    <div id="gisQueryHost">
      <div id="gisQueryPanel">
        <div className="gq-content">
          <div id="gqStatus" className={`gq-status ${status.type}`}>
            {status.text}
          </div>

          <section className="gq-section">
            <header>Target Layers</header>
            <div className="gq-body">
              {targets.map((t, idx) => (
                <article key={t.id} className="gq-target-card">
                  <div className="gq-target-head">
                    <strong>Target Layer {idx + 1}</strong>
                    {targets.length > 1 && (
                      <button
                        type="button"
                        className="gq-remove-target"
                        onClick={() => setTargets((prev) => prev.filter((x) => x.id !== t.id))}
                      >
                        Remove Layer
                      </button>
                    )}
                  </div>
                  <div className="gq-target-body">
                    <label className="gq-label">Target Layer</label>
                    <select
                      className="gq-target-select"
                      value={t.layerKey}
                      onChange={(e) => loadFieldsForTarget(t.id, e.target.value)}
                    >
                      <option value="">-- Select Target Layer --</option>
                      {allLayers.map((l) => (
                        <option key={makeKey(l)} value={makeKey(l)}>
                          {l.group} · {l.title}
                        </option>
                      ))}
                    </select>

                    {t.conditions.map((c) => (
                      <div key={c.id} className="gq-condition-row mt-2">
                        <select
                          className="gq-field"
                          value={c.field}
                          onChange={(e) =>
                            setTargets((prev) =>
                              prev.map((x) =>
                                x.id === t.id
                                  ? {
                                      ...x,
                                      conditions: x.conditions.map((cc) =>
                                        cc.id === c.id ? { ...cc, field: e.target.value } : cc
                                      )
                                    }
                                  : x
                              )
                            )
                          }
                        >
                          {t.fields.map((f) => (
                            <option key={f.name} value={f.name}>
                              {f.alias || f.name}
                            </option>
                          ))}
                        </select>

                        <select
                          className="gq-operator"
                          value={c.op}
                          onChange={(e) =>
                            setTargets((prev) =>
                              prev.map((x) =>
                                x.id === t.id
                                  ? {
                                      ...x,
                                      conditions: x.conditions.map((cc) =>
                                        cc.id === c.id ? { ...cc, op: e.target.value } : cc
                                      )
                                    }
                                  : x
                              )
                            )
                          }
                        >
                          {["=", "!=", ">", ">=", "<", "<=", "LIKE", "BETWEEN", "IS NULL", "IS NOT NULL"].map(
                            (op) => (
                              <option key={op} value={op}>
                                {op}
                              </option>
                            )
                          )}
                        </select>

                        {!["IS NULL", "IS NOT NULL"].includes(c.op) && (
                          <input
                            className="gq-value"
                            type="text"
                            placeholder="Value"
                            value={c.val}
                            onChange={(e) =>
                              setTargets((prev) =>
                                prev.map((x) =>
                                  x.id === t.id
                                    ? {
                                        ...x,
                                        conditions: x.conditions.map((cc) =>
                                          cc.id === c.id ? { ...cc, val: e.target.value } : cc
                                        )
                                      }
                                    : x
                                )
                              )
                            }
                          />
                        )}
                      </div>
                    ))}

                    {t.fields.length > 0 && (
                      <button
                        type="button"
                        className="gq-btn gq-light mt-2"
                        onClick={() =>
                          setTargets((prev) =>
                            prev.map((x) =>
                              x.id === t.id
                                ? {
                                    ...x,
                                    conditions: [
                                      ...x.conditions,
                                      { id: Date.now(), field: t.fields[0].name, op: "=", val: "" }
                                    ]
                                  }
                                : x
                            )
                          )
                        }
                      >
                        ＋ Add Attribute Condition
                      </button>
                    )}
                  </div>
                </article>
              ))}

              <button
                type="button"
                className="gq-btn gq-blue"
                onClick={() =>
                  setTargets((prev) => [
                    ...prev,
                    { id: Date.now(), layerKey: "", fields: [], conditions: [] }
                  ])
                }
              >
                ＋ Add More Target Layer
              </button>
            </div>
          </section>

          <section className="gq-section">
            <header>Select by Location</header>
            <div className="gq-body">
              <label className="gq-label">Spatial Source Layer</label>
              <select
                value={sourceLayerKey}
                onChange={(e) => setSourceLayerKey(e.target.value)}
              >
                <option value="">-- Source Layer --</option>
                {allLayers.map((l) => (
                  <option key={makeKey(l)} value={makeKey(l)}>
                    {l.group} · {l.title}
                  </option>
                ))}
              </select>

              <label className="gq-label mt-2">Geometry input</label>
              <select value={sourceMode} onChange={(e) => setSourceMode(e.target.value)}>
                <option value="layer">Selected source layer features</option>
                <option value="point">Draw point / coordinates</option>
                <option value="polyline">Draw line</option>
                <option value="polygon">Draw polygon</option>
                <option value="kml">Upload KML</option>
              </select>

              {sourceMode === "point" && (
                <div className="gq-point-controls mt-2">
                  <button
                    type="button"
                    className="gq-btn gq-light"
                    onClick={() => layersRef.current.sketch?.create("point")}
                  >
                    Pick point on map
                  </button>
                  <div className="gq-coordinate-grid">
                    <label>
                      Latitude
                      <input
                        type="number"
                        step="any"
                        placeholder="23.2599"
                        value={lat}
                        onChange={(e) => setLat(e.target.value)}
                      />
                    </label>
                    <label>
                      Longitude
                      <input
                        type="number"
                        step="any"
                        placeholder="77.4126"
                        value={lon}
                        onChange={(e) => setLon(e.target.value)}
                      />
                    </label>
                  </div>
                </div>
              )}

              {(sourceMode === "polygon" || sourceMode === "polyline") && (
                <div className="mt-2">
                  <button
                    type="button"
                    className="gq-btn gq-light"
                    onClick={() => layersRef.current.sketch?.create(sourceMode)}
                  >
                    Start drawing on map
                  </button>
                  <span className="ml-2 text-xs text-slate-600">{drawState}</span>
                </div>
              )}

              {sourceMode === "kml" && (
                <div className="mt-2">
                  <input
                    type="file"
                    accept=".kml,application/vnd.google-earth.kml+xml"
                    onChange={(e) => handleKmlFile(e.target.files?.[0])}
                  />
                </div>
              )}

              <div className="gq-rel-grid mt-2">
                <label className="gq-label">
                  Spatial Relation
                  <select value={relation} onChange={(e) => setRelation(e.target.value)}>
                    <option value="">-- Relation --</option>
                    <option value="intersects">INTERSECTS</option>
                    <option value="within">WITHIN</option>
                    <option value="contains">CONTAINS</option>
                    <option value="buffer">BUFFER</option>
                  </select>
                </label>

                <label className="gq-label">
                  Buffer Distance (meters)
                  <input
                    type="number"
                    min="1"
                    placeholder="Example: 100"
                    disabled={relation !== "buffer"}
                    value={bufferMeters}
                    onChange={(e) => setBufferMeters(e.target.value)}
                  />
                </label>
              </div>
            </div>
          </section>

          <section className="gq-section">
            <div className="gq-body gq-action-row">
              <button type="button" className="gq-btn gq-green" onClick={handleRunQuery}>
                ▶ Run Query
              </button>
              <button type="button" className="gq-btn gq-light" onClick={handleReset}>
                Clear
              </button>
              <button
                type="button"
                className="gq-btn gq-orange"
                onClick={() => {
                  if (!results.length) return;
                  const allCols = [...new Set(results.flatMap((r) => Object.keys(r.attributes)))];
                  downloadCsv(
                    "gis-query-results.csv",
                    ["Layer", ...allCols],
                    results.map((r) => [r.layerTitle, ...allCols.map((c) => r.attributes[c])])
                  );
                }}
              >
                Export CSV
              </button>
            </div>
          </section>

          <div id="gqSummary">
            <div>
              <b>{results.length.toLocaleString()}</b>
              <span>Total Results</span>
            </div>
            <div>
              <b>{new Set(results.map((r) => r.layerTitle)).size}</b>
              <span>Layers</span>
            </div>
            <div>
              <b>{sourceCount}</b>
              <span>Source Features</span>
            </div>
          </div>

          <div id="gqTable">
            {status.type === "loading" ? (
              <SkeletonTable rows={5} cols={4} />
            ) : results.length === 0 ? (
              <div className="gq-empty">Run a query to display results.</div>
            ) : (
              <div className="gq-table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Layer</th>
                      {fields.map((f) => (
                        <th key={f}>{f}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {results.slice(0, 200).map((r, i) => (
                      <tr key={i}>
                        <td>
                          <i className="gq-table-dot" style={{ background: r.color }} />
                          {r.layerTitle}
                        </td>
                        {fields.map((f) => (
                          <td key={f}>{formatValue(r.attributes[f])}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
