import { GIS_LAYERS } from "../constants/gisServices";
import { fetchLayerMetadata, getFallbackServiceUrl } from "../services/api";
import { makeLayerKey } from "../services/arcgis.service";
import { escapeSqlString } from "./formatters";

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

/**
 * Builds a SQL definitionExpression restricted to admin fields that exist on the target layer.
 */
export async function getSafeLayerWhere(serviceUrl, layerId, currentFilters, metadataCache) {
  if (!currentFilters.district && !currentFilters.ulb && !currentFilters.ward) {
    return null;
  }
  const metaKey = `${serviceUrl}/${layerId}`;
  let metadata = metadataCache.get(metaKey);
  if (!metadata) {
    try {
      metadata = await fetchLayerMetadata(serviceUrl, layerId);
      metadataCache.set(metaKey, metadata);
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

/**
 * Synchronizes MapImageLayer instances, sublayer visibility, definitionExpressions,
 * and fallback service URLs onto an ArcGIS Map instance.
 */
export function syncMergedServiceLayers({
  map,
  MapImageLayer,
  mergedServices,
  checkedLayers,
  filters,
  serviceCache,
  metadataCache,
  isCancelled
}) {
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
      if (isCancelled()) return;
      await Promise.all(
        svc.layers.map(async (l) => {
          const key = makeLayerKey(svc.url, l.id);
          const isChecked = Boolean(checkedLayers[key]);
          const sub = layer.findSublayerById(Number(l.id));
          if (!sub) return;
          sub.visible = isChecked;
          if (isChecked) {
            const expr = await getSafeLayerWhere(
              layer.url || svc.url,
              l.id,
              filters,
              metadataCache
            );
            if (!isCancelled() && sub.definitionExpression !== expr) {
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

    let serviceLayer = serviceCache[svc.url];
    if (!serviceLayer && anyChecked) {
      serviceLayer = buildServiceLayer(svc.url, false);
      serviceCache[svc.url] = serviceLayer;
      map.add(serviceLayer);
    }

    if (serviceLayer) {
      serviceLayer.visible = anyChecked;
      syncSublayers(serviceLayer).catch((err) => {
        if (isCancelled()) return;
        const fallbackUrl = !serviceLayer.__usedFallback
          ? getFallbackServiceUrl(svc.url)
          : null;
        if (fallbackUrl) {
          console.warn(
            `Primary GIS service failed (${svc.url}), falling back to ${fallbackUrl}:`,
            err?.message || err
          );
          map.remove(serviceLayer);
          const fallbackLayer = buildServiceLayer(fallbackUrl, true);
          fallbackLayer.visible = anyChecked;
          serviceCache[svc.url] = fallbackLayer;
          map.add(fallbackLayer);
          syncSublayers(fallbackLayer).catch((fallbackErr) => {
            console.warn(
              `Fallback GIS service warning (${fallbackUrl}):`,
              fallbackErr?.message || fallbackErr
            );
          });
        } else {
          console.warn(`MapImageLayer load warning (${svc.url}):`, err?.message || err);
        }
      });
    }
  });
}
