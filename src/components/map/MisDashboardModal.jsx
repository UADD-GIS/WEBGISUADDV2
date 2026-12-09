import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "../../lib/redux/hooks";
import { openMisMapPopup, setMisDashboardOpen } from "../../lib/redux/slices/uiSlice";
import { GIS_LAYERS } from "../../constants/gisServices";
import { fetchLayerCount, makeLayerKey } from "../../services/arcgis.service";
import { formatIndianNumber } from "../../utils/formatters";
import { SkeletonLine } from "../common/Skeleton";

export default function MisDashboardModal() {
  const dispatch = useAppDispatch();
  const open = useAppSelector((s) => s.ui.misDashboardOpen);
  const filters = useAppSelector((s) => s.filters);
  const [counts, setCounts] = useState({});

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    GIS_LAYERS.forEach((group) => {
      (group.layers || []).forEach((layer) => {
        const key = makeLayerKey(group.url, layer.id);
        fetchLayerCount(group.url, layer.id, filters)
          .then((cnt) => {
            if (!cancelled) setCounts((prev) => ({ ...prev, [key]: cnt }));
          })
          .catch(() => {
            if (!cancelled) setCounts((prev) => ({ ...prev, [key]: 0 }));
          });
      });
    });

    return () => {
      cancelled = true;
    };
  }, [open, filters]);

  if (!open) return null;

  return (
    <div id="misDashboardPanel" style={{ display: "flex" }}>
      <div className="mis-fixed-header">
        <h2>Urban Data Analytics Center - MIS Dashboard</h2>
        <button
          id="backToMapBtn"
          type="button"
          className="back-btn"
          onClick={() => dispatch(setMisDashboardOpen(false))}
        >
          <i className="fa-solid fa-arrow-left" /> Back To GIS Portal
        </button>
      </div>

      <div className="mis-content">
        <div className="mis-section">
          <h3>Urban Data Summary</h3>
          <div id="misLayerStats" className="mis-group-grid">
            {GIS_LAYERS.map((group) => (
              <div key={group.title} className="mis-group-card">
                <div className="mis-group-header">{group.title}</div>
                {(group.layers || []).map((layer) => {
                  const key = makeLayerKey(group.url, layer.id);
                  const countVal = counts[key];
                  return (
                    <div
                      key={key}
                      className="mis-layer-row"
                      onClick={() =>
                        dispatch(
                          openMisMapPopup({
                            url: group.url,
                            layerId: layer.id,
                            title: layer.title
                          })
                        )
                      }
                    >
                      <div className="mis-layer-left">
                        <div className="mis-layer-name">{layer.title}</div>
                      </div>
                      <span className="mis-layer-count">
                        {countVal === undefined ? (
                          <SkeletonLine width="48px" height="16px" radius="999px" />
                        ) : (
                          formatIndianNumber(countVal)
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
