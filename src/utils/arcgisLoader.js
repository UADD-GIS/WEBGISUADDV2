/**
 * Promise wrapper around ArcGIS Maps SDK 4.29 global AMD loader (`window.require`).
 */
export function requireArcGis(modules) {
  return new Promise((resolve, reject) => {
    if (typeof window === "undefined" || typeof window.require !== "function") {
      reject(
        new Error(
          "ArcGIS AMD loader (window.require) is unavailable. Check network connectivity to js.arcgis.com."
        )
      );
      return;
    }
    window.require(
      modules,
      (...loaded) => resolve(loaded),
      (err) => reject(err instanceof Error ? err : new Error(String(err || "ArcGIS module load error")))
    );
  });
}
