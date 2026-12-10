import { useEffect, useMemo, useRef, useState } from "react";
import { GIS_LAYERS } from "../../constants/gisServices";
import { useAppDispatch, useAppSelector } from "../../lib/redux/hooks";
import { closeMisMapPopup } from "../../lib/redux/slices/uiSlice";
import { fetchAdminExtent, fetchLayerCount, makeLayerKey } from "../../services/arcgis.service";
import { requireArcGis } from "../../utils/arcgisLoader";
import { buildMergedServices, syncMergedServiceLayers } from "../../utils/arcgisMapLayers";
import { formatIndianNumber } from "../../utils/formatters";
import { SkeletonLine } from "../common/Skeleton";
import AdminFilterBar from "../layout/AdminFilterBar";
import LayerGroupTree from "../layout/LayerGroupTree";

function buildInitialCollapsedGroups(url, layerId) {
  const cleanUrl = String(url || "").replace(/\/$/, "");
  const matchingGroup = GIS_LAYERS.find(
    (g) =>
      String(g.url || "").replace(/\/$/, "") === cleanUrl &&
      (g.layers || []).some((l) => Number(l.id) === Number(layerId))
  );

  return Object.fromEntries(
    GIS_LAYERS.filter(
      (g) => g.title !== "Administrative Boundaries" && g.title !== matchingGroup?.title
    ).map((g) => [g.title, true])
  );
}

export default function MisMapPopupModal() {
  const dispatch = useAppDispatch();
  const popup = useAppSelector((s) => s.ui.misMapPopup);
  const filters = useAppSelector((s) => s.filters);

  const mapDivRef = useRef(null);
  const mapRef = useRef(null);
  const viewRef = useRef(null);
  const serviceCacheRef = useRef({});
  const metadataCacheRef = useRef(new Map());

  const [mapReady, setMapReady] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [checkedLayers, setCheckedLayers] = useState({});
  const [collapsedGroups, setCollapsedGroups] = useState({});
  const [layerCounts, setLayerCounts] = useState({});

  const popupServices = useMemo(() => {
    const base = buildMergedServices();
    if (!popup.url || popup.layerId === null || popup.layerId === undefined) return base;
    const cleanUrl = String(popup.url).replace(/\/$/, "");
    const existingSvc = base.find((s) => s.url === cleanUrl);
    if (existingSvc) {
      if (!existingSvc.layers.some((l) => Number(l.id) === Number(popup.layerId))) {
        existingSvc.layers.push({
          id: Number(popup.layerId),
          title: popup.title || "Selected Layer",
          groupTitle: existingSvc.title
        });
      }
      return base;
    }
    return [
      ...base,
      {
        url: cleanUrl,
        title: popup.title || "GIS Layer",
        layers: [
          {
            id: Number(popup.layerId),
            title: popup.title || "GIS Layer",
            groupTitle: popup.title || "GIS Layer"
          }
        ]
      }
    ];
  }, [popup.url, popup.layerId, popup.title]);

  // Reset popup layer selection & group expansion whenever a new MIS layer popup opens
  useEffect(() => {
    if (!popup.open) return;
    const initialKey =
      popup.url && popup.layerId !== null && popup.layerId !== undefined
        ? makeLayerKey(popup.url, popup.layerId)
        : null;

    setCheckedLayers(initialKey ? { [initialKey]: true } : {});
    setSearchQuery("");
    setCollapsedGroups(buildInitialCollapsedGroups(popup.url, popup.layerId));
    setLayerCounts({});
  }, [popup.open, popup.url, popup.layerId]);

  // Initialize popup ArcGIS Map & MapView when modal opens
  useEffect(() => {
    if (!popup.open || !mapDivRef.current) return;
    let destroyed = false;

    requireArcGis(["esri/Map", "esri/views/MapView"]).then(([Map, MapView]) => {
      if (destroyed || !mapDivRef.current) return;

      serviceCacheRef.current = {};

      const hostDiv = document.createElement("div");
      hostDiv.style.width = "100%";
      hostDiv.style.height = "100%";
      mapDivRef.current.replaceChildren(hostDiv);

      const m = new Map({ basemap: "satellite" });
      const v = new MapView({
        container: hostDiv,
        map: m,
        center: [78.289304, 23.538579],
        zoom: 7,
        popup: { enabled: true, dockEnabled: true, defaultPopupTemplateEnabled: true }
      });

      mapRef.current = m;
      viewRef.current = v;
      setMapReady(true);
    });

    return () => {
      destroyed = true;
      serviceCacheRef.current = {};
      if (viewRef.current) {
        viewRef.current.destroy();
        viewRef.current = null;
      }
      mapRef.current = null;
      setMapReady(false);
    };
  }, [popup.open]);

  // Sync checked layers & Statistics counts whenever checkedLayers or filters change
  useEffect(() => {
    if (!popup.open || !mapReady || !mapRef.current) return;
    let cancelled = false;

    requireArcGis(["esri/layers/MapImageLayer"]).then(([MapImageLayer]) => {
      if (cancelled || !mapRef.current) return;

      syncMergedServiceLayers({
        map: mapRef.current,
        MapImageLayer,
        mergedServices: popupServices,
        checkedLayers,
        filters,
        serviceCache: serviceCacheRef.current,
        metadataCache: metadataCacheRef.current,
        isCancelled: () => cancelled
      });
    });

    const activeLayers = [];
    popupServices.forEach((svc) => {
      svc.layers.forEach((l) => {
        const key = makeLayerKey(svc.url, l.id);
        if (checkedLayers[key]) {
          activeLayers.push({ key, url: svc.url, id: l.id, title: l.title });
        }
      });
    });

    setLayerCounts(
      Object.fromEntries(
        activeLayers.map((item) => [item.key, { count: null, loading: true }])
      )
    );

    activeLayers.forEach((item) => {
      fetchLayerCount(item.url, item.id, filters)
        .then((count) => {
          if (!cancelled) {
            setLayerCounts((prev) => ({
              ...prev,
              [item.key]: { count, loading: false }
            }));
          }
        })
        .catch(() => {
          if (!cancelled) {
            setLayerCounts((prev) => ({
              ...prev,
              [item.key]: { count: 0, loading: false }
            }));
          }
        });
    });

    return () => {
      cancelled = true;
    };
  }, [popup.open, mapReady, popupServices, checkedLayers, filters]);

  // Zoom popup map to selected admin filter extent
  useEffect(() => {
    if (!popup.open || !mapReady || !viewRef.current) return;
    if (!filters.district && !filters.ulb && !filters.ward) {
      viewRef.current
        .goTo({ center: [78.289304, 23.538579], zoom: 7 }, { duration: 500 })
        .catch(() => {});
      return;
    }

    let cancelled = false;
    Promise.all([fetchAdminExtent(filters), requireArcGis(["esri/geometry/Extent"])])
      .then(([ext, [Extent]]) => {
        if (!cancelled && ext && viewRef.current) {
          viewRef.current.goTo(new Extent(ext).expand(1.15), { duration: 500 }).catch(() => {});
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [popup.open, mapReady, filters.district, filters.ulb, filters.ward]);

  if (!popup.open) return null;

  const toggleGroup = (title) => {
    setCollapsedGroups((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const handleToggleLayer = (key, checked) => {
    setCheckedLayers((prev) => {
      const next = { ...prev };
      if (checked) {
        next[key] = true;
      } else {
        delete next[key];
      }
      return next;
    });
  };

  const handleClearLayers = () => {
    setCheckedLayers({});
    setLayerCounts({});
  };

  const checkedStatItems = [];
  popupServices.forEach((svc) => {
    svc.layers.forEach((l) => {
      const key = makeLayerKey(svc.url, l.id);
      if (checkedLayers[key]) {
        checkedStatItems.push({
          key,
          title: l.title,
          ...(layerCounts[key] || { count: null, loading: true })
        });
      }
    });
  });

  return (
    <div id="misMapPopup" className="show">
      <div className="mis-map-window">
        <div className="mis-map-header">
          <h3 id="misPopupTitle">{popup.title || "GIS Layer Viewer"}</h3>
          <button
            id="closeMisMap"
            type="button"
            onClick={() => dispatch(closeMisMapPopup())}
            aria-label="Close"
          >
            <i className="fa-solid fa-xmark" />
          </button>
        </div>

        <div className="popup-dashboard-layout">
          <aside id="popupLeftSidebar">
            <div className="panel-header">
              <div>
                <i className="fa-solid fa-layer-group" /> <span>GIS Layers</span>
              </div>
            </div>

            <div className="search-box">
              <input
                type="text"
                id="popupLayerSearch"
                placeholder="Search layers..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="button" aria-label="Filter layers">
                <i className="fa-solid fa-filter" />
              </button>
            </div>

            <div id="popupLayerPanel">
              <LayerGroupTree
                checkedLayers={checkedLayers}
                searchQuery={searchQuery}
                collapsedGroups={collapsedGroups}
                onToggleGroup={toggleGroup}
                onToggleLayer={handleToggleLayer}
              />
            </div>

            <button id="popupClearLayers" type="button" onClick={handleClearLayers}>
              <i className="fa-regular fa-trash-can" /> Clear All
            </button>
          </aside>

          <section className="popupMapWrapper" style={{ flex: 1 }}>
            <AdminFilterBar className="popup-admin-filter-bar" />
            <div
              id="popupViewDiv"
              ref={mapDivRef}
              style={{ flex: 1, width: "100%", height: "100%" }}
            />
          </section>

          <aside id="popupRightSidebar">
            <div className="legend-header">
              <span>Statistics</span>
              <i className="fa-solid fa-chart-column" />
            </div>
            <div id="popupFeatureCountPanel">
              {checkedStatItems.map((item) => (
                <div key={item.key} className="feature-card">
                  <div className="feature-title">{item.title}</div>
                  <div className="feature-count">
                    {item.loading || item.count === null ? (
                      <SkeletonLine width="64px" height="22px" style={{ margin: "4px auto" }} />
                    ) : (
                      formatIndianNumber(item.count)
                    )}
                  </div>
                  <div className="feature-label">Total Features</div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
