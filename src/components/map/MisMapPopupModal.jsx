import { useEffect, useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "../../lib/redux/hooks";
import { closeMisMapPopup } from "../../lib/redux/slices/uiSlice";
import { requireArcGis } from "../../utils/arcgisLoader";
import { getFallbackServiceUrl } from "../../services/api";
import { fetchAdminExtent, fetchLayerCount } from "../../services/arcgis.service";
import { buildAdminWhere, formatIndianNumber } from "../../utils/formatters";
import AdminFilterBar from "../layout/AdminFilterBar";
import { SkeletonLine } from "../common/Skeleton";

export default function MisMapPopupModal() {
  const dispatch = useAppDispatch();
  const popup = useAppSelector((s) => s.ui.misMapPopup);
  const filters = useAppSelector((s) => s.filters);
  const mapDivRef = useRef(null);
  const viewRef = useRef(null);
  const layerRef = useRef(null);
  const [featureCount, setFeatureCount] = useState(null);

  useEffect(() => {
    if (!popup.open || !mapDivRef.current) return;
    let destroyed = false;

    requireArcGis(["esri/Map", "esri/views/MapView", "esri/layers/MapImageLayer"]).then(
      ([Map, MapView, MapImageLayer]) => {
        if (destroyed || !mapDivRef.current) return;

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

        const imgLayer = new MapImageLayer({
          url: popup.url,
          sublayers: [{ id: Number(popup.layerId), title: popup.title, visible: true }]
        });
        m.add(imgLayer);
        imgLayer.when().catch(() => {
          if (destroyed) return;
          const fallbackUrl = getFallbackServiceUrl(popup.url);
          if (!fallbackUrl) return;
          m.remove(imgLayer);
          const fallbackLayer = new MapImageLayer({
            url: fallbackUrl,
            sublayers: [{ id: Number(popup.layerId), title: popup.title, visible: true }]
          });
          m.add(fallbackLayer);
          layerRef.current = fallbackLayer;
        });
        viewRef.current = v;
        layerRef.current = imgLayer;
      }
    );

    return () => {
      destroyed = true;
      if (viewRef.current) {
        viewRef.current.destroy();
        viewRef.current = null;
      }
      layerRef.current = null;
    };
  }, [popup.open, popup.url, popup.layerId, popup.title]);

  useEffect(() => {
    if (!popup.open) return;
    let cancelled = false;
    setFeatureCount(null);

    fetchLayerCount(popup.url, popup.layerId, filters)
      .then((c) => {
        if (!cancelled) setFeatureCount(c);
      })
      .catch(() => {
        if (!cancelled) setFeatureCount(0);
      });

    if (layerRef.current) {
      const sub = layerRef.current.findSublayerById(Number(popup.layerId));
      const where = buildAdminWhere(filters);
      if (sub) {
        try {
          sub.definitionExpression = where === "1=1" ? null : where;
        } catch {
          // ignore
        }
      }
    }

    if (viewRef.current && (filters.district || filters.ulb || filters.ward)) {
      Promise.all([fetchAdminExtent(filters), requireArcGis(["esri/geometry/Extent"])])
        .then(([ext, [Extent]]) => {
          if (!cancelled && ext && viewRef.current) {
            viewRef.current.goTo(new Extent(ext).expand(1.15), { duration: 500 }).catch(() => {});
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [popup.open, popup.url, popup.layerId, filters]);

  if (!popup.open) return null;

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
              <div className="feature-card">
                <div className="feature-title">{popup.title}</div>
                <div className="feature-count">
                  {featureCount === null ? (
                    <SkeletonLine width="64px" height="22px" style={{ margin: "4px auto" }} />
                  ) : (
                    formatIndianNumber(featureCount)
                  )}
                </div>
                <div className="feature-label">Total Features</div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
