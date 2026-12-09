import axios from "axios";
import { GIS_PRIMARY_BASE_URL, GIS_SECONDARY_BASE_URL } from "../constants/gisServices";

export const apiClient = axios.create({
  timeout: 20000
});

/**
 * Returns the alternate GIS host URL when primary and secondary hosts differ.
 */
export function getFallbackServiceUrl(serviceUrl) {
  const clean = String(serviceUrl || "").replace(/\/+$/, "");
  if (!clean || !GIS_PRIMARY_BASE_URL || !GIS_SECONDARY_BASE_URL) return null;
  if (GIS_PRIMARY_BASE_URL === GIS_SECONDARY_BASE_URL) return null;
  if (clean.startsWith(GIS_PRIMARY_BASE_URL)) {
    return `${GIS_SECONDARY_BASE_URL}${clean.slice(GIS_PRIMARY_BASE_URL.length)}`;
  }
  return null;
}

export function buildServiceCandidates(serviceUrl) {
  const clean = String(serviceUrl || "").replace(/\/+$/, "");
  if (!clean) return [];
  const fallback = getFallbackServiceUrl(clean);
  return fallback && fallback !== clean ? [clean, fallback] : [clean];
}

function assertValidArcGisPayload(data, fallbackMsg) {
  if (!data || typeof data !== "object") {
    const err = new Error(fallbackMsg || "Invalid ArcGIS response");
    err.retryable = true;
    throw err;
  }
  if (data.error) {
    const details = [data.error.message, ...(data.error.details || [])].filter(Boolean).join(" — ");
    const err = new Error(details || fallbackMsg || "ArcGIS service error");
    err.arcgisCode = data.error.code;
    err.retryable = Number(data.error.code) >= 500;
    throw err;
  }
  return data;
}

/**
 * Queries an ArcGIS REST MapServer/FeatureServer layer with POST->GET and host fallback.
 */
export async function arcgisQuery(serviceUrl, layerId, params = {}, options = {}) {
  const candidates = buildServiceCandidates(serviceUrl);
  const timeout = options.timeoutMs || 20000;
  const queryParamsObj = {
    f: "json",
    where: "1=1",
    ...params
  };
  const encodedBody = new URLSearchParams(queryParamsObj).toString();
  let lastError = null;

  for (const baseUrl of candidates) {
    if (options.signal?.aborted) break;
    const queryUrl =
      layerId !== undefined && layerId !== null ? `${baseUrl}/${layerId}/query` : `${baseUrl}/query`;

    try {
      const { data } = await apiClient.post(queryUrl, encodedBody, {
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        timeout,
        signal: options.signal
      });
      return assertValidArcGisPayload(data, "ArcGIS service error");
    } catch (postErr) {
      if (options.signal?.aborted || axios.isCancel(postErr)) throw postErr;
      if (postErr?.arcgisCode && !postErr.retryable) throw postErr;
      lastError = postErr;

      // Some proxies/gateways block POST on ArcGIS REST; retry short queries via GET.
      if (encodedBody.length <= 1800) {
        try {
          const { data } = await apiClient.get(queryUrl, {
            params: queryParamsObj,
            timeout,
            signal: options.signal
          });
          return assertValidArcGisPayload(data, "ArcGIS service error");
        } catch (getErr) {
          if (options.signal?.aborted || axios.isCancel(getErr)) throw getErr;
          if (getErr?.arcgisCode && !getErr.retryable) throw getErr;
          lastError = getErr;
        }
      }
    }
  }

  throw lastError || new Error("ArcGIS service unavailable");
}

export async function fetchLayerMetadata(serviceUrl, layerId) {
  const candidates = buildServiceCandidates(serviceUrl);
  let lastError = null;

  for (const baseUrl of candidates) {
    try {
      const { data } = await apiClient.get(`${baseUrl}/${layerId}`, {
        params: { f: "json" }
      });
      return assertValidArcGisPayload(data, "Unable to fetch layer metadata");
    } catch (err) {
      if (err?.arcgisCode && !err.retryable) throw err;
      lastError = err;
    }
  }

  throw lastError || new Error("Unable to fetch layer metadata");
}

export async function fetchServiceLegend(serviceUrl) {
  const candidates = buildServiceCandidates(serviceUrl);
  let lastError = null;

  for (const baseUrl of candidates) {
    try {
      const { data } = await apiClient.get(`${baseUrl}/legend`, {
        params: { f: "json" }
      });
      return assertValidArcGisPayload(data, "Unable to fetch service legend");
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error("Unable to fetch service legend");
}
