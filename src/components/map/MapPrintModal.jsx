import { useEffect, useState } from "react";
import { jsPDF } from "jspdf";
import { useMapContext } from "../../hooks/useMapContext";
import { useAppDispatch, useAppSelector } from "../../lib/redux/hooks";
import { setMapPrintOpen } from "../../lib/redux/slices/uiSlice";
import { GIS_LAYERS } from "../../constants/gisServices";
import { fetchServiceLegend } from "../../services/api";
import { makeLayerKey } from "../../services/arcgis.service";

export default function MapPrintModal() {
  const dispatch = useAppDispatch();
  const open = useAppSelector((s) => s.ui.mapPrintOpen);
  const { ulb, ulbsList } = useAppSelector((s) => s.filters);
  const checkedLayers = useAppSelector((s) => s.layers.checkedLayers);
  const { view } = useMapContext();

  const selectedUlbName =
    ulbsList.find((u) => String(u.ulb_cd) === String(ulb))?.ulbname || "All ULBs";

  const [headerText, setHeaderText] = useState("Map");
  const [format, setFormat] = useState("pdf");
  const [orientation, setOrientation] = useState("landscape");
  const [scale, setScale] = useState("1");
  const [quality, setQuality] = useState("1");
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setHeaderText(selectedUlbName === "All ULBs" ? "Map" : `${selectedUlbName} Map`);
      setError("");
    }
  }, [open, selectedUlbName]);

  if (!open) return null;

  async function handleDownload() {
    if (!view) {
      setError("Map is still loading. Please try again.");
      return;
    }
    setDownloading(true);
    setError("");

    try {
      const screenshot = await view.takeScreenshot({
        format: format === "jpg" ? "jpg" : "png",
        quality: Number(quality) > 1 ? 95 : 85
      });

      const activeEntries = [];
      GIS_LAYERS.forEach((g) => {
        (g.layers || []).forEach((l) => {
          if (checkedLayers[makeLayerKey(g.url, l.id)]) {
            activeEntries.push({ title: l.title, url: g.url, id: l.id });
          }
        });
      });

      // Fetch legends best-effort
      const serviceUrls = [...new Set(activeEntries.map((e) => e.url))];
      const legendNames = [];
      await Promise.all(
        serviceUrls.map(async (u) => {
          try {
            const leg = await fetchServiceLegend(u);
            (leg?.layers || []).forEach((l) => {
              if (activeEntries.some((e) => e.url === u && Number(e.id) === Number(l.layerId))) {
                legendNames.push(l.layerName);
              }
            });
          } catch {
            // ignore legend fetch error
          }
        })
      );

      if (format === "pdf") {
        const doc = new jsPDF({ orientation, unit: "mm", format: "a4" });
        const pageW = doc.internal.pageSize.getWidth();
        const pageH = doc.internal.pageSize.getHeight();
        doc.setFillColor(23, 37, 84);
        doc.rect(0, 0, pageW, 14, "F");
        doc.setTextColor(255, 255, 255);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(13);
        doc.text(headerText || "GARUD MP Map", 10, 9.5);

        doc.setTextColor(30, 41, 59);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(8.5);
        doc.text(`ULB: ${selectedUlbName} | Exported: ${new Date().toLocaleString("en-IN")}`, 10, 20);

        const imgW = pageW - 20;
        const imgH = pageH - 42;
        doc.addImage(screenshot.dataUrl, "PNG", 10, 24, imgW, imgH);

        if (legendNames.length) {
          doc.setFontSize(7.5);
          doc.text(`Visible Layers: ${legendNames.slice(0, 8).join(", ")}`, 10, pageH - 8);
        }
        doc.save(`${(headerText || "garud-map").replace(/\s+/g, "_")}.pdf`);
      } else {
        const a = document.createElement("a");
        a.href = screenshot.dataUrl;
        a.download = `${(headerText || "garud-map").replace(/\s+/g, "_")}.${format}`;
        a.click();
      }
      dispatch(setMapPrintOpen(false));
    } catch (err) {
      setError(err?.message || "Map export failed.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div id="ulbMapPrintModal" role="dialog" aria-modal="true" aria-labelledby="mapPrintDialogTitle">
      <div className="map-print-dialog">
        <div className="map-print-head">
          <h2 id="mapPrintDialogTitle">Map Print by ULB</h2>
          <button
            type="button"
            className="map-print-close"
            onClick={() => dispatch(setMapPrintOpen(false))}
            aria-label="Close"
          >
            &times;
          </button>
        </div>

        <div className="map-print-body">
          <div className="map-print-summary">
            ULB: <strong>{selectedUlbName}</strong>
            <br />
            Export uses the current visible map area and visible layers.
          </div>

          <label>
            Map header / title
            <input
              type="text"
              maxLength={100}
              value={headerText}
              onChange={(e) => setHeaderText(e.target.value)}
            />
          </label>

          <div className="map-print-grid">
            <label>
              Format
              <select value={format} onChange={(e) => setFormat(e.target.value)}>
                <option value="pdf">PDF</option>
                <option value="png">PNG</option>
                <option value="jpg">JPG</option>
              </select>
            </label>
            <label>
              Orientation
              <select value={orientation} onChange={(e) => setOrientation(e.target.value)}>
                <option value="landscape">Landscape</option>
                <option value="portrait">Portrait</option>
              </select>
            </label>
            <label>
              Capture
              <select value={scale} onChange={(e) => setScale(e.target.value)}>
                <option value="1">Current visible map area</option>
                <option value="1.5">Larger capture (1.5×)</option>
                <option value="2">Larger capture (2×)</option>
              </select>
            </label>
            <label>
              Quality
              <select value={quality} onChange={(e) => setQuality(e.target.value)}>
                <option value="1">Standard</option>
                <option value="1.5">High</option>
              </select>
            </label>
          </div>
          {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
        </div>

        <div className="map-print-actions">
          <button type="button" onClick={() => dispatch(setMapPrintOpen(false))}>
            Cancel
          </button>
          <button type="button" className="primary" onClick={handleDownload} disabled={downloading}>
            {downloading ? "Exporting..." : "Download map"}
          </button>
        </div>
      </div>
    </div>
  );
}
