import { arcgisQuery } from "./api";
import { ADMIN_LAYER_IDS, API_ENDPOINTS, GIS_LAYERS } from "../constants/gisServices";
import { buildAdminWhere, escapeSqlString } from "../utils/formatters";

export function makeLayerKey(url, id) {
  return `${String(url || "").replace(/\/$/, "")}|${id}`;
}

export async function fetchDistricts() {
  const res = await arcgisQuery(
    API_ENDPOINTS.ARCGIS_ADMIN_BOUNDARY_SERVICE,
    ADMIN_LAYER_IDS.DISTRICT,
    {
      where: "1=1",
      outFields: "districtname,dist_cd",
      returnGeometry: "false"
    }
  );
  return (res.features || [])
    .map((f) => f.attributes)
    .filter((a) => a?.dist_cd != null)
    .sort((a, b) => String(a.districtname || "").localeCompare(String(b.districtname || "")));
}

export async function fetchUlbs(districtCode) {
  if (!districtCode) return [];
  const res = await arcgisQuery(
    API_ENDPOINTS.ARCGIS_ADMIN_BOUNDARY_SERVICE,
    ADMIN_LAYER_IDS.ULB,
    {
      where: `dist_cd='${escapeSqlString(districtCode)}'`,
      outFields: "ulbname,ulb_cd",
      returnGeometry: "false"
    }
  );
  return (res.features || [])
    .map((f) => f.attributes)
    .filter((a) => a?.ulb_cd != null)
    .sort((a, b) => String(a.ulbname || "").localeCompare(String(b.ulbname || "")));
}

export async function fetchWards(ulbCode) {
  if (!ulbCode) return [];
  const res = await arcgisQuery(
    API_ENDPOINTS.ARCGIS_ADMIN_BOUNDARY_SERVICE,
    ADMIN_LAYER_IDS.WARD,
    {
      where: `ulb_cd='${escapeSqlString(ulbCode)}'`,
      outFields: "wardname,wardno",
      returnGeometry: "false"
    }
  );
  return (res.features || [])
    .map((f) => f.attributes)
    .filter((a) => a?.wardno != null)
    .sort((a, b) => Number(a.wardno) - Number(b.wardno));
}

export async function fetchAdminExtent(filters) {
  let layerId = ADMIN_LAYER_IDS.DISTRICT;
  let where = "1=1";
  if (filters.ward) {
    layerId = ADMIN_LAYER_IDS.WARD;
    where = buildAdminWhere(filters);
  } else if (filters.ulb) {
    layerId = ADMIN_LAYER_IDS.ULB;
    where = `ulb_cd='${escapeSqlString(filters.ulb)}'`;
  } else if (filters.district) {
    layerId = ADMIN_LAYER_IDS.DISTRICT;
    where = `dist_cd='${escapeSqlString(filters.district)}'`;
  } else {
    return null;
  }

  const res = await arcgisQuery(API_ENDPOINTS.ARCGIS_ADMIN_BOUNDARY_SERVICE, layerId, {
    where,
    returnExtentOnly: "true",
    outSR: "4326"
  });
  return res.extent && Number.isFinite(res.extent.xmin) ? res.extent : null;
}

export async function fetchLayerCount(serviceUrl, layerId, filters = {}) {
  const where = buildAdminWhere(filters);
  try {
    const res = await arcgisQuery(serviceUrl, layerId, {
      where,
      returnCountOnly: "true"
    });
    if (typeof res.count === "number") return res.count;
  } catch {
    // Fallback to 1=1 if layer lacks dist_cd / ulb_cd / wardno fields
    if (where !== "1=1") {
      const fallback = await arcgisQuery(serviceUrl, layerId, {
        where: "1=1",
        returnCountOnly: "true"
      });
      if (typeof fallback.count === "number") return fallback.count;
    }
  }
  return 0;
}

export async function fetchLayerFeatures(serviceUrl, layerId, filters = {}, limit = 200) {
  const where = buildAdminWhere(filters);
  const run = async (w) =>
    arcgisQuery(serviceUrl, layerId, {
      where: w,
      outFields: "*",
      returnGeometry: "false",
      resultRecordCount: String(limit)
    });

  try {
    const res = await run(where);
    return res.features || [];
  } catch {
    if (where !== "1=1") {
      const res = await run("1=1");
      return res.features || [];
    }
    throw new Error("Failed to fetch layer features");
  }
}

export function getAllMisLayers() {
  return GIS_LAYERS.filter((g) => g.title !== "Base Map");
}
