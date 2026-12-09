import { useEffect, useMemo, useRef } from "react";
import { GIS_LAYERS } from "../../constants/gisServices";
import { useMapContext } from "../../hooks/useMapContext";
import { useAppDispatch, useAppSelector } from "../../lib/redux/hooks";
import { setLayerCountEntry } from "../../lib/redux/slices/layerSlice";
import { fetchLayerMetadata, getFallbackServiceUrl } from "../../services/api";
import { fetchAdminExtent, fetchLayerCount, makeLayerKey } from "../../services/arcgis.service";
import { requireArcGis } from "../../utils/arcgisLoader";
import { escapeSqlString } from "../../utils/formatters";

/**
 * Merges GIS_LAYERS groups that share the same MapServer URL so each unique
 * service URL gets a single MapImageLayer containing all of its sublayers.
 */
export function buildMergedServices(groups = GIS_LAYERS) {
  const byUrl = new Map();
  groups.forEach((group) => {
    const cleanUrl = String(group.url || "").replace(/\/$/, "");
    if (!cleanUrl) return;
    if (!byUrl.has(cleanUrl)) {
      byUrl.set(cleanUrl, { url: cleanUrl, title: group.title, layers: [] });
    }
    const entry = byUrl.get(cleanUrl);
    (group.layers || []).forEach((layer) => {
      if (!entry.layers.some((l) => Number(l.id) === Number(layer.id))) {
        entry.layers.push({ ...layer, groupTitle: group.title });
      }
    });
  });
  return [...byUrl.values()];
}

export default function ArcGisMapView({ children }) {
  const containerRef = useRef(null);
  const metadataCacheRef = useRef(new Map());
  const { map, view, setMapState, serviceCacheRef } = useMapContext();
  const dispatch = useAppDispatch();
  const checkedLayers = useAppSelector((s) => s.layers.checkedLayers);
  const filters = useAppSelector((s) => s.filters);

  const mergedServices = useMemo(() => buildMergedServices(), []);

  async function getSafeLayerWhere(serviceUrl, layerId, currentFilters) {
    if (!currentFilters.district && !currentFilters.ulb && !currentFilters.ward) {
      return null;
    }
    const metaKey = `${serviceUrl}/${layerId}`;
    let metadata = metadataCacheRef.current.get(metaKey);
    if (!metadata) {
      try {
        metadata = await fetchLayerMetadata(serviceUrl, layerId);
        metadataCacheRef.current.set(metaKey, metadata);
      } catch {
        return null;
      }
    }
    const fieldMap = {};
    (metadata?.fields || []).forEach((f) => {
      fieldMap[String(f.name || "").toLowerCase()] = f.name;
    });

    const clauses = [];
    if (currentFilters.district && fieldMap.dist_cd) {
      clauses.push(`${fieldMap.dist_cd}='${escapeSqlString(currentFilters.district)}'`);
    }
    if (currentFilters.ulb && fieldMap.ulb_cd) {
      clauses.push(`${fieldMap.ulb_cd}='${escapeSqlString(currentFilters.ulb)}'`);
    }
    if (currentFilters.ward && fieldMap.wardno) {
      clauses.push(`${fieldMap.wardno}='${escapeSqlString(currentFilters.ward)}'`);
    }
    return clauses.length ? clauses.join(" AND ") : null;
  }

  // Initialize ArcGIS Map & MapView
  useEffect(() => {
    let destroyed = false;
    let mapViewInstance = null;

    requireArcGis([
      "esri/Map",
      "esri/views/MapView",
      "esri/widgets/Search",
      "esri/widgets/Home",
      "esri/widgets/Locate",
      "esri/widgets/ScaleBar"
    ])
      .then(([Map, MapView, Search, Home, Locate, ScaleBar]) => {
        if (destroyed || !containerRef.current) return;

        serviceCacheRef.current = {};

        const hostDiv = document.createElement("div");
        hostDiv.style.width = "100%";
        hostDiv.style.height = "100%";
        containerRef.current.replaceChildren(hostDiv);

        const esriMap = new Map({ basemap: "satellite" });
        mapViewInstance = new MapView({
          container: hostDiv,
          map: esriMap,
          center: [78.289304, 23.538579],
          zoom: 7,
          popup: {
            enabled: true,
            dockEnabled: true,
            defaultPopupTemplateEnabled: true
          }
        });

        mapViewInstance.ui.add(new Search({ view: mapViewInstance }), "top-right");
        mapViewInstance.ui.add(new Home({ view: mapViewInstance }), "top-left");
        mapViewInstance.ui.add(new Locate({ view: mapViewInstance }), "top-left");
        mapViewInstance.ui.add(
          new ScaleBar({ view: mapViewInstance, unit: "metric" }),
          "bottom-left"
        );

        window.GARUD_MAP_CONTEXT = { map: esriMap, view: mapViewInstance };
        setMapState({ map: esriMap, view: mapViewInstance, ready: true });
      })
      .catch((err) => {
        console.error("Failed to initialize ArcGIS MapView:", err);
      });

    return () => {
      destroyed = true;
      serviceCacheRef.current = {};
      if (mapViewInstance) {
        mapViewInstance.destroy();
      }
      if (containerRef.current) {
        containerRef.current.replaceChildren();
      }
      setMapState({ map: null, view: null, ready: false });
    };
  }, [setMapState, serviceCacheRef]);

  // Sync merged MapImageLayers, sublayer visibility, definitionExpressions & Statistics counts
  useEffect(() => {
    if (!map || !view) return;
    let cancelled = false;

    requireArcGis(["esri/layers/MapImageLayer"]).then(([MapImageLayer]) => {
      if (cancelled) return;
      const cache = serviceCacheRef.current;

      mergedServices.forEach((svc) => {
        const checkedInService = svc.layers.filter((l) =>
          Boolean(checkedLayers[makeLayerKey(svc.url, l.id)])
        );
        const anyChecked = checkedInService.length > 0;

        const buildServiceLayer = (url, usedFallback = false) => {
          const layer = new MapImageLayer({
            url,
            title: svc.title,
            visible: true,
            sublayers: svc.layers.map((l) => ({
              id: Number(l.id),
              title: l.title,
              visible: Boolean(checkedLayers[makeLayerKey(svc.url, l.id)]),
              ...(l.renderer ? { renderer: l.renderer } : {}),
              ...(l.popupEnabled ? { popupEnabled: true } : {})
            }))
          });
          layer.__usedFallback = usedFallback;
          return layer;
        };

        const syncSublayers = async (layer) => {
          await layer.when();
          if (cancelled) return;
          await Promise.all(
            svc.layers.map(async (l) => {
              const key = makeLayerKey(svc.url, l.id);
              const isChecked = Boolean(checkedLayers[key]);
              const sub = layer.findSublayerById(Number(l.id));
              if (!sub) return;
              sub.visible = isChecked;
              if (isChecked) {
                const expr = await getSafeLayerWhere(layer.url || svc.url, l.id, filters);
                if (!cancelled && sub.definitionExpression !== expr) {
                  try {
                    sub.definitionExpression = expr;
                  } catch {
                    // ignore sublayer filter error
                  }
                }
              }
            })
          );
        };

        let serviceLayer = cache[svc.url];
        if (!serviceLayer && anyChecked) {
          serviceLayer = buildServiceLayer(svc.url, false);
          cache[svc.url] = serviceLayer;
          map.add(serviceLayer);
        }

        if (serviceLayer) {
          serviceLayer.visible = anyChecked;
          syncSublayers(serviceLayer).catch((err) => {
            if (cancelled) return;
            const fallbackUrl = !serviceLayer.__usedFallback ? getFallbackServiceUrl(svc.url) : null;
            if (fallbackUrl) {
              console.warn(`Primary GIS service failed (${svc.url}), falling back to ${fallbackUrl}:`, err?.message || err);
              map.remove(serviceLayer);
              const fallbackLayer = buildServiceLayer(fallbackUrl, true);
              fallbackLayer.visible = anyChecked;
              cache[svc.url] = fallbackLayer;
              map.add(fallbackLayer);
              syncSublayers(fallbackLayer).catch((fallbackErr) => {
                console.warn(`Fallback GIS service warning (${fallbackUrl}):`, fallbackErr?.message || fallbackErr);
              });
            } else {
              console.warn(`MapImageLayer load warning (${svc.url}):`, err?.message || err);
            }
          });
        }

        checkedInService.forEach((l) => {
          const key = makeLayerKey(svc.url, l.id);
          dispatch(
            setLayerCountEntry({
              key,
              entry: {
                key,
                title: l.title,
                group: l.groupTitle,
                url: svc.url,
                id: l.id,
                count: null,
                loading: true
              }
            })
          );
          fetchLayerCount(svc.url, l.id, filters)
            .then((count) => {
              if (cancelled) return;
              dispatch(
                setLayerCountEntry({
                  key,
                  entry: {
                    key,
                    title: l.title,
                    group: l.groupTitle,
                    url: svc.url,
                    id: l.id,
                    count,
                    loading: false
                  }
                })
              );
            })
            .catch(() => {
              if (cancelled) return;
              dispatch(
                setLayerCountEntry({
                  key,
                  entry: {
                    key,
                    title: l.title,
                    group: l.groupTitle,
                    url: svc.url,
                    id: l.id,
                    count: 0,
                    loading: false
                  }
                })
              );
            });
        });
      });
    });

    return () => {
      cancelled = true;
    };
  }, [map, view, mergedServices, checkedLayers, filters, dispatch, serviceCacheRef]);

  // Zoom to admin filter extent when district/ulb/ward changes
  useEffect(() => {
    if (!view) return;
    if (!filters.district && !filters.ulb && !filters.ward) {
      view.goTo({ center: [78.289304, 23.538579], zoom: 7 }, { duration: 500 }).catch(() => {});
      return;
    }

    let cancelled = false;
    Promise.all([fetchAdminExtent(filters), requireArcGis(["esri/geometry/Extent"])])
      .then(([extent, [Extent]]) => {
        if (cancelled || !extent) return;
        view.goTo(new Extent(extent).expand(1.15), { duration: 600 }).catch(() => {});
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [view, filters.district, filters.ulb, filters.ward]);

  return (
    <section className="map-wrapper">
      <div id="viewDiv" ref={containerRef} />
      <div className="map-watermark">
        <img src="/garud_logo.png" alt="GARUD MP" />
      </div>
      {children}
    </section>
  );
}
