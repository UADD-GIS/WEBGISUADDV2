import { useEffect, useRef, useState } from "react";
import { useMapContext } from "../../hooks/useMapContext";
import { useDebounce } from "../../hooks/useDebounce";
import { useAppDispatch, useAppSelector } from "../../lib/redux/hooks";
import { setActiveRightTool } from "../../lib/redux/slices/uiSlice";
import {
  exportPropertyPdf,
  fetchPropertyDetails,
  getPropertyPhotoUrl,
  PROPERTY_SECTIONS,
  searchProperties,
  suggestProperties
} from "../../services/property.service";
import { requireArcGis } from "../../utils/arcgisLoader";
import { formatValue } from "../../utils/formatters";
import { SkeletonTable } from "../common/Skeleton";

export default function PropertyExplorerPanel() {
  const dispatch = useAppDispatch();
  const filters = useAppSelector((s) => s.filters);
  const { map, view } = useMapContext();

  const [searchBy, setSearchBy] = useState("ownername");
  const [queryText, setQueryText] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [results, setResults] = useState([]);
  const [details, setDetails] = useState(null);
  const [openSection, setOpenSection] = useState(0);
  const [message, setMessage] = useState("Search a property or click a parcel on the map.");
  const [loading, setLoading] = useState(false);
  const [suggestLoading, setSuggestLoading] = useState(false);

  const highlightLayerRef = useRef(null);
  const skipNextSuggestRef = useRef(false);
  const debouncedQuery = useDebounce(queryText, 180);

  useEffect(() => {
    if (!map) return;
    let layer = null;
    requireArcGis(["esri/layers/GraphicsLayer"]).then(([GraphicsLayer]) => {
      layer = new GraphicsLayer({ title: "Property Explorer Highlight", listMode: "hide" });
      map.add(layer);
      highlightLayerRef.current = layer;
    });
    return () => {
      if (layer && map) map.remove(layer);
      highlightLayerRef.current = null;
    };
  }, [map]);

  useEffect(() => {
    if (skipNextSuggestRef.current) {
      skipNextSuggestRef.current = false;
      return;
    }
    if (!debouncedQuery || debouncedQuery.trim().length < 2) {
      setSuggestions([]);
      setSuggestLoading(false);
      return;
    }
    const controller = new AbortController();
    setSuggestLoading(true);
    suggestProperties(
      {
        field: searchBy,
        query: debouncedQuery,
        filters: { district: filters.district, ulb: filters.ulb, ward: filters.ward }
      },
      { signal: controller.signal }
    )
      .then((list) => {
        if (!controller.signal.aborted) {
          setSuggestions(list);
          setSuggestLoading(false);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setSuggestions([]);
          setSuggestLoading(false);
        }
      });
    return () => {
      controller.abort();
    };
  }, [debouncedQuery, searchBy, filters.district, filters.ulb, filters.ward]);

  async function highlightGeometry(geometry) {
    if (!geometry || !view || !highlightLayerRef.current) return;
    const [Graphic, Polygon, Polyline, Point] = await requireArcGis([
      "esri/Graphic",
      "esri/geometry/Polygon",
      "esri/geometry/Polyline",
      "esri/geometry/Point"
    ]);
    const sr = geometry.spatialReference || { wkid: 4326 };
    const geom = geometry.rings
      ? new Polygon({ rings: geometry.rings, spatialReference: sr })
      : geometry.paths
        ? new Polyline({ paths: geometry.paths, spatialReference: sr })
        : new Point({ x: geometry.x, y: geometry.y, spatialReference: sr });

    const symbol =
      geom.type === "polyline"
        ? { type: "simple-line", color: [0, 255, 0, 0.95], width: 4 }
        : geom.type === "point"
          ? { type: "simple-marker", size: 11, color: [0, 255, 0, 0.8] }
          : {
              type: "simple-fill",
              color: [0, 255, 0, 0.12],
              outline: { color: [0, 255, 0, 0.95], width: 3 }
            };

    highlightLayerRef.current.removeAll();
    highlightLayerRef.current.add(new Graphic({ geometry: geom, symbol }));
    view.goTo(geom.extent ? geom.extent.expand(1.25) : { target: geom, zoom: 18 }).catch(() => {});
  }

  async function handleSearch(overrideText) {
    const q = (overrideText ?? queryText).trim();
    if (!q) {
      setMessage("Enter a search value first.");
      return;
    }
    setSuggestions([]);
    setSuggestLoading(false);
    setLoading(true);
    setMessage("Searching properties...");
    try {
      const features = await searchProperties({ field: searchBy, query: q, filters });
      setResults(features);
      setMessage(
        features.length
          ? `Found ${features.length} property(s). Select one to zoom and view details.`
          : "No properties found."
      );
    } catch (err) {
      setMessage(err?.message || "Property search failed.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSelectFeature(feature) {
    const relationId = feature?.attributes?.relation_id;
    setLoading(true);
    setMessage("Loading full property details...");
    try {
      if (feature.geometry) await highlightGeometry(feature.geometry);
      const res = await fetchPropertyDetails(relationId, feature.geometry);
      if (res.geometry && !feature.geometry) await highlightGeometry(res.geometry);
      setDetails(res.attributes);
      setOpenSection(0);
      setMessage(`Loaded details for Relation ID: ${relationId}`);
    } catch (err) {
      setMessage(err?.message || "Could not load property details.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div id="searchPropertyPanel" style={{ display: "block", position: "static", width: "100%", height: "100%" }}>
      <div className="property-search-wrapper property-explorer">
        <div className="property-header">
          <span>Property Explorer</span>
          <div className="property-header-actions">
            <button
              type="button"
              className="hide-property-panel property-print-btn"
              onClick={() => details && exportPropertyPdf(details)}
              disabled={!details}
            >
              <i className="fa-solid fa-print" /> Print PDF
            </button>
            <button
              type="button"
              className="hide-property-panel"
              onClick={() => dispatch(setActiveRightTool("statistics"))}
            >
              <i className="fa-solid fa-xmark" /> Close
            </button>
          </div>
        </div>

        <div className="property-filter-note">
          Search follows the selected District, ULB and Ward filters.
        </div>

        <div className="property-search-box property-explorer-search">
          <label>Search By</label>
          <select
            value={searchBy}
            onChange={(e) => {
              setSearchBy(e.target.value);
              setSuggestions([]);
              setSuggestLoading(false);
            }}
          >
            <option value="ownername">Owner Name</option>
            <option value="e_nagarpalikaid">E-Nagarpalika ID</option>
            <option value="mobileno">Mobile No.</option>
          </select>

          <div className="property-suggestions-wrap">
            <input
              type="text"
              placeholder="Type to see suggestions"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSearch();
                if (e.key === "Escape") setSuggestions([]);
              }}
            />
            {(suggestLoading || suggestions.length > 0) && (
              <div className="property-suggestions" style={{ display: "block" }}>
                {suggestLoading && suggestions.length === 0 ? (
                  <div style={{ padding: "8px 10px", fontSize: "12px", color: "#53657d" }}>
                    Loading suggestions...
                  </div>
                ) : (
                  suggestions.map((s) => (
                    <button
                      type="button"
                      key={s}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        skipNextSuggestRef.current = true;
                        setQueryText(s);
                        setSuggestions([]);
                        setSuggestLoading(false);
                        handleSearch(s);
                      }}
                    >
                      {s}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <button type="button" onClick={() => handleSearch()} disabled={loading}>
            {loading ? "Searching..." : "Search"}
          </button>
        </div>

        <div className="property-search-message">{message}</div>

        {loading && results.length === 0 && (
          <div className="property-results">
            <SkeletonTable rows={4} cols={3} />
          </div>
        )}

        {results.length > 0 && (
          <div className="property-results">
            <table className="property-result-table">
              <thead>
                <tr>
                  <th>Owner Name</th>
                  <th>E-Nagarpalika ID</th>
                  <th>Mobile No.</th>
                </tr>
              </thead>
              <tbody>
                {results.map((feat, idx) => {
                  const a = feat.attributes || {};
                  return (
                    <tr key={`${a.relation_id || idx}`} onClick={() => handleSelectFeature(feat)}>
                      <td>{formatValue(a.ownername)}</td>
                      <td>{formatValue(a.e_nagarpalikaid)}</td>
                      <td>{formatValue(a.mobileno)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="property-detail-title">Property Details</div>
        <div className="property-accordion">
          {PROPERTY_SECTIONS.map(([title, fields], idx) => {
            const isOpen = openSection === idx;
            return (
              <div key={title} className={`accordion-item ${isOpen ? "open" : ""}`}>
                <div
                  className="accordion-header"
                  onClick={() => setOpenSection(isOpen ? -1 : idx)}
                >
                  <span>{title}</span>
                  <i className={`fa-solid fa-angle-${isOpen ? "down" : "right"}`} />
                </div>
                {isOpen && (
                  <div className="accordion-body">
                    {loading && !details ? (
                      <SkeletonTable rows={4} cols={2} />
                    ) : !details ? (
                      <div className="property-no-data">No data loaded.</div>
                    ) : (
                      <table className="property-info-table">
                        <tbody>
                          {Object.entries(fields).map(([field, label]) => {
                            if (field === "photo") {
                              const photoUrl = getPropertyPhotoUrl(details.relation_id);
                              return (
                                <tr key={field}>
                                  <th>{label}</th>
                                  <td>
                                    {photoUrl ? (
                                      <img
                                        className="property-photo"
                                        src={photoUrl}
                                        alt="Property"
                                        onError={(e) => {
                                          e.currentTarget.style.display = "none";
                                        }}
                                      />
                                    ) : (
                                      "—"
                                    )}
                                  </td>
                                </tr>
                              );
                            }
                            return (
                              <tr key={field}>
                                <th>{label}</th>
                                <td>{formatValue(details[field])}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
