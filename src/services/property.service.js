import { jsPDF } from "jspdf";
import { arcgisQuery } from "./api";
import { API_ENDPOINTS, GIS_LAYERS, PROPERTY_EXPLORER_LAYERS } from "../constants/gisServices";
import { escapeSqlString, formatValue } from "../utils/formatters";

export const PROPERTY_SECTIONS = [
  [
    "Property Parcel Info",
    {
      photo: "Photo",
      relation_id: "Relation ID",
      ownername: "Owner Name",
      mobileno: "Mobile No.",
      e_nagarpalikaid: "E-Nagarpalika ID"
    }
  ],
  [
    "MIS Details",
    {
      gis_uniqueid: "GIS Unique ID",
      divisionname: "Division",
      districtname: "District",
      ulbname: "ULB",
      wardno: "Ward",
      electricity_id: "Electricity ID",
      pownershipdetails: "Property Ownership",
      constructiontype: "Construction Type",
      plotsize: "Plot Size",
      plintharea: "Plinth Area",
      nooffloor: "No. of Floors",
      ta_builtuparea: "Total Builtup Area",
      landusetype: "Property Use"
    }
  ],
  [
    "Owner Details",
    {
      ownername: "Owner Name",
      ownergardianname: "Guardian Name",
      mobileno: "Mobile No.",
      address: "Address"
    }
  ],
  ["Floor Details", { floor_details: "Floor Details" }],
  [
    "Tax Insights",
    {
      ass_year: "Assessment Year",
      currentyeartax: "Current Year Tax",
      arrears: "Arrear",
      totaltaxdue: "Total Tax Due",
      paymentstatus: "Tax Payment Status"
    }
  ],
  [
    "Tax Evaluation",
    {
      propertyvalue: "Property Value",
      ptaxvalue: "Property Tax (ENP)",
      act_ptaxvalue: "Property Tax (Actual)",
      levied_value: "Difference",
      tax_status: "Taxation Status"
    }
  ],
  [
    "ABPAS Comparison",
    {
      gis_builtup_area_sqft: "GIS Builtup Area",
      abpas_builtup_area_sqft: "ABPAS Builtup Area",
      diff_builtup_area_sqft: "Difference in Builtup",
      gis_plot_area_sqft: "GIS Plot Area",
      abpass_plot_area_sqft: "ABPAS Plot Area",
      diff_plot_area_sqft: "Difference in Plot",
      floor_status: "Floor Status",
      land_use_status: "Landuse Status"
    }
  ],
  ["Masterplan Landuse", { land_use: "Masterplan Landuse" }]
];

function resolveExplorerUrl(config) {
  if (config.url) return config.url.replace(/\/$/, "");
  const group = GIS_LAYERS.find((g) => g.title === config.group);
  return String(group?.url || "").replace(/\/$/, "");
}

const suggestCache = new Map();

function buildFilterClause(filters = {}) {
  return [
    filters.district && `dist_cd='${escapeSqlString(filters.district)}'`,
    filters.ulb && `ulb_cd='${escapeSqlString(filters.ulb)}'`,
    filters.ward && `wardno='${escapeSqlString(filters.ward)}'`
  ]
    .filter(Boolean)
    .join(" AND ");
}

function dedupeSuggestions(features, field, limit = 8) {
  return [
    ...new Set(
      (features || []).map((f) => String(f.attributes?.[field] || "").trim()).filter(Boolean)
    )
  ].slice(0, limit);
}

export async function suggestProperties({ field, query, filters }, options = {}) {
  const clean = String(query || "").trim();
  if (clean.length < 2) return [];

  const searchLayer = PROPERTY_EXPLORER_LAYERS.search || PROPERTY_EXPLORER_LAYERS.mis;
  const url = resolveExplorerUrl(searchLayer);
  const fClause = buildFilterClause(filters);
  const cacheKey = `${field}|${fClause}|${clean.toLowerCase()}`;
  if (suggestCache.has(cacheKey)) {
    return suggestCache.get(cacheKey);
  }

  const escaped = escapeSqlString(clean);
  const runSuggest = async (pattern) => {
    const baseWhere = `UPPER(${field}) LIKE UPPER('${pattern}')`;
    const where = fClause ? `${baseWhere} AND ${fClause}` : baseWhere;
    const res = await arcgisQuery(
      url,
      searchLayer.id,
      {
        where,
        outFields: field,
        returnGeometry: "false",
        resultRecordCount: "16"
      },
      options
    );
    return dedupeSuggestions(res.features, field, 8);
  };

  // Prefix match is ~2x faster than a leading-wildcard scan; fall back to substring if empty.
  let list = await runSuggest(`${escaped}%`);
  if (list.length === 0 && !options.signal?.aborted) {
    list = await runSuggest(`%${escaped}%`);
  }

  if (suggestCache.size > 100) suggestCache.clear();
  suggestCache.set(cacheKey, list);
  return list;
}

export async function searchProperties({ field, query, filters }) {
  const clean = String(query || "").trim();
  if (!clean) return [];
  const searchLayer = PROPERTY_EXPLORER_LAYERS.search || PROPERTY_EXPLORER_LAYERS.mis;
  const url = resolveExplorerUrl(searchLayer);
  const fClause = buildFilterClause(filters);
  const baseWhere = `UPPER(${field}) LIKE UPPER('%${escapeSqlString(clean)}%')`;
  const where = fClause ? `${baseWhere} AND ${fClause}` : baseWhere;

  const res = await arcgisQuery(url, searchLayer.id, {
    where,
    outFields: "relation_id,ownername,e_nagarpalikaid,mobileno",
    returnGeometry: "true",
    outSR: "4326",
    resultRecordCount: "50"
  });
  return res.features || [];
}

export async function fetchPropertyDetails(relationId, geometry = null) {
  if (!relationId) return {};
  const merged = {};
  const sources = ["parcel", "mis", "tax", "evaluation", "abpas"];

  await Promise.all(
    sources.map(async (key) => {
      const cfg = PROPERTY_EXPLORER_LAYERS[key];
      const url = resolveExplorerUrl(cfg);
      if (!url) return;
      try {
        const res = await arcgisQuery(url, cfg.id, {
          where: `relation_id='${escapeSqlString(relationId)}'`,
          outFields: "*",
          returnGeometry: key === "parcel" && !geometry ? "true" : "false",
          outSR: "4326"
        });
        const feat = res.features?.[0];
        if (feat?.attributes) Object.assign(merged, feat.attributes);
        if (key === "parcel" && !geometry && feat?.geometry) {
          geometry = feat.geometry;
        }
      } catch (err) {
        console.warn(`Property ${key} query failed`, err);
      }
    })
  );

  if (geometry) {
    try {
      const mp = PROPERTY_EXPLORER_LAYERS.masterplan;
      const mpUrl = resolveExplorerUrl(mp);
      const geomType = geometry.rings
        ? "esriGeometryPolygon"
        : geometry.paths
          ? "esriGeometryPolyline"
          : "esriGeometryPoint";
      const res = await arcgisQuery(mpUrl, mp.id, {
        geometry: JSON.stringify(geometry),
        geometryType: geomType,
        inSR: String(geometry.spatialReference?.wkid || 4326),
        spatialRel: "esriSpatialRelIntersects",
        outFields: "land_use",
        returnGeometry: "false"
      });
      merged.land_use =
        (res.features || [])
          .map((f) => f.attributes?.land_use)
          .filter(Boolean)
          .join(", ") || "—";
    } catch {
      merged.land_use = "—";
    }
  } else {
    merged.land_use = "—";
  }

  return { attributes: merged, geometry };
}

export function getPropertyPhotoUrl(relationId) {
  if (!relationId) return null;
  return `${API_ENDPOINTS.ARCGIS_PROPERTY_IMAGE}?Relation_Id=${encodeURIComponent(relationId)}`;
}

export function exportPropertyPdf(attributes) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = 210;
  const margin = 12;
  const contentWidth = 186;
  let y = 22;

  const ensureSpace = (needed) => {
    if (y + needed <= 282) return;
    doc.addPage();
    y = 18;
  };

  doc.setFillColor(22, 75, 143);
  doc.rect(0, 0, pageWidth, 14, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("GARUD MP - Property Explorer", margin, 9.5);

  doc.setTextColor(35, 48, 70);
  doc.setFontSize(12);
  doc.text("Property Details Report", margin, y);
  y += 5;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(`Generated: ${new Date().toLocaleString("en-IN")}`, margin, y);
  y += 7;

  PROPERTY_SECTIONS.forEach(([sectionTitle, fields]) => {
    ensureSpace(14);
    doc.setFillColor(235, 242, 252);
    doc.roundedRect(margin, y - 4, contentWidth, 8, 1.5, 1.5, "F");
    doc.setTextColor(22, 75, 143);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.text(sectionTitle, margin + 3, y + 1);
    y += 7;
    doc.setTextColor(35, 48, 70);

    Object.entries(fields).forEach(([key, label], idx) => {
      if (key === "photo") return;
      const val = formatValue(attributes?.[key]);
      const lines = doc.splitTextToSize(val, 112);
      const rowHeight = Math.max(7, lines.length * 4.2 + 3);
      ensureSpace(rowHeight);
      if (idx % 2 === 0) {
        doc.setFillColor(249, 251, 255);
        doc.rect(margin, y - 4, contentWidth, rowHeight, "F");
      }
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      doc.text(label, margin + 3, y);
      doc.setFont("helvetica", "normal");
      doc.text(lines, margin + 62, y);
      doc.setDrawColor(225, 231, 241);
      doc.line(margin, y + rowHeight - 4, margin + contentWidth, y + rowHeight - 4);
      y += rowHeight;
    });
    y += 4;
  });

  const relationId = String(attributes?.relation_id || "property").replace(/[^a-z0-9_-]/gi, "_");
  doc.save(`property-details-${relationId}.pdf`);
}
