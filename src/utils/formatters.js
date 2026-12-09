export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[ch]);
}

export function escapeSqlString(value) {
  return String(value ?? "").replace(/'/g, "''");
}

export function formatIndianNumber(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return "—";
  }
  return Number(value).toLocaleString("en-IN");
}

export function formatValue(value) {
  if (value === null || value === undefined || value === "") {
    return "—";
  }
  return String(value);
}

export function buildAdminWhere({ district, ulb, ward } = {}) {
  const parts = [];
  if (district) parts.push(`dist_cd='${escapeSqlString(district)}'`);
  if (ulb) parts.push(`ulb_cd='${escapeSqlString(ulb)}'`);
  if (ward) parts.push(`wardno='${escapeSqlString(ward)}'`);
  return parts.length ? parts.join(" AND ") : "1=1";
}
