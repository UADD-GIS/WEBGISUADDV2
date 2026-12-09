import { useAppDispatch, useAppSelector } from "../../lib/redux/hooks";
import { setActiveTableLayerKey } from "../../lib/redux/slices/layerSlice";
import { setActiveRightTool, setDataGridOpen } from "../../lib/redux/slices/uiSlice";
import { formatIndianNumber } from "../../utils/formatters";
import { SkeletonLine } from "../common/Skeleton";
import FloodAnalysisPanel from "../features/FloodAnalysisPanel";
import GisQueryPanel from "../features/GisQueryPanel";
import IdentifyNewPropertiesPanel from "../features/IdentifyNewPropertiesPanel";
import LandScrutinyPanel from "../features/LandScrutinyPanel";
import PropertyExplorerPanel from "../features/PropertyExplorerPanel";

const TOOL_HEADERS = {
  statistics: { title: "Statistics", icon: "fa-solid fa-chart-column" },
  propertyExplorer: { title: "Property Explorer", icon: "fa-solid fa-magnifying-glass" },
  identifyNew: { title: "Identify New Properties", icon: "fa-solid fa-magnifying-glass-chart" },
  landScrutiny: { title: "Land Scrutiny", icon: "fa-solid fa-building-shield" },
  gisQuery: { title: "GIS Query Analysis", icon: "fa-solid fa-compass-drafting" },
  flood: { title: "Flood Impact Analysis", icon: "fa-solid fa-water" }
};

export default function RightSidebar() {
  const dispatch = useAppDispatch();
  const activeTool = useAppSelector((s) => s.ui.activeRightTool);
  const layerCounts = useAppSelector((s) => s.layers.layerCounts);

  const header = TOOL_HEADERS[activeTool] || TOOL_HEADERS.statistics;
  const entries = Object.values(layerCounts);
  const isExpandedMode = ["landScrutiny", "gisQuery", "flood"].includes(activeTool);

  return (
    <aside
      id="rightSidebar"
      className={`right-sidebar ${isExpandedMode ? "scrutiny-mode" : ""} ${
        activeTool === "identifyNew" ? "identify-property-mode" : ""
      }`}
    >
      <div id="statisticsPanel">
        {activeTool !== "propertyExplorer" && activeTool !== "identifyNew" && (
          <div className="legend-header" id="rightPanelHeader">
            <span id="rightPanelTitle">{header.title}</span>
            {activeTool !== "statistics" && (
              <button
                type="button"
                id="closeLandScrutinyBtn"
                className="right-panel-mode-btn"
                aria-label="Close tool"
                title="Close"
                onClick={() => dispatch(setActiveRightTool("statistics"))}
              >
                <i className="fa-solid fa-xmark" />
              </button>
            )}
            <i id="rightPanelIcon" className={header.icon} />
          </div>
        )}

        {activeTool === "statistics" && (
          <div id="featureCountPanel">
            {entries.map((item) => (
              <div
                key={item.key}
                className="feature-card"
                onClick={() => {
                  dispatch(setActiveTableLayerKey(item.key));
                  dispatch(setDataGridOpen(true));
                }}
              >
                <div className="feature-title">{item.title}</div>
                <div className="feature-count">
                  {item.loading ? (
                    <SkeletonLine width="64px" height="22px" style={{ margin: "4px auto" }} />
                  ) : (
                    formatIndianNumber(item.count)
                  )}
                </div>
                <div className="feature-label">Total Features</div>
              </div>
            ))}
          </div>
        )}

        {activeTool === "propertyExplorer" && <PropertyExplorerPanel />}
        {activeTool === "identifyNew" && <IdentifyNewPropertiesPanel />}
        {activeTool === "landScrutiny" && <LandScrutinyPanel />}
        {activeTool === "gisQuery" && <GisQueryPanel />}
        {activeTool === "flood" && <FloodAnalysisPanel />}
      </div>
    </aside>
  );
}
