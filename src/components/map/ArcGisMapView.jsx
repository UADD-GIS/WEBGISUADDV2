import { useEffect, useMemo, useRef } from "react";
import { useMapContext } from "../../hooks/useMapContext";
import { useAppDispatch, useAppSelector } from "../../lib/redux/hooks";
import { setLayerCountEntry } from "../../lib/redux/slices/layerSlice";
import { fetchAdminExtent, fetchLayerCount, makeLayerKey } from "../../services/arcgis.service";
import { requireArcGis } from "../../utils/arcgisLoader";
import { buildMergedServices, syncMergedServiceLayers } from "../../utils/arcgisMapLayers";

export { buildMergedServices };

export default function ArcGisMapView({ children }) {
  const containerRef = useRef(null);
  const metadataCacheRef = useRef(new Map());
  const { map, view, setMapState, serviceCacheRef } = useMapContext();
  const dispatch = useAppDispatch();
  const checkedLayers = useAppSelector((s) => s.layers.checkedLayers);
  const filters = useAppSelector((s) => s.filters);

  const mergedServices = useMemo(() => buildMergedServices(), []);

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

      syncMergedServiceLayers({
        map,
        MapImageLayer,
        mergedServices,
        checkedLayers,
        filters,
        serviceCache: cache,
        metadataCache: metadataCacheRef.current,
        isCancelled: () => cancelled
      });

      mergedServices.forEach((svc) => {
        const checkedInService = svc.layers.filter((l) =>
          Boolean(checkedLayers[makeLayerKey(svc.url, l.id)])
        );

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
