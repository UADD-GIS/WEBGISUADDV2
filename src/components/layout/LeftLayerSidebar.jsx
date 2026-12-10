import { useState } from "react";
import { GIS_LAYERS } from "../../constants/gisServices";
import { useAppDispatch, useAppSelector } from "../../lib/redux/hooks";
import {
  clearAllLayers,
  setLayerSearchQuery,
  toggleLayer
} from "../../lib/redux/slices/layerSlice";
import { toggleLeftSidebar } from "../../lib/redux/slices/uiSlice";
import LayerGroupTree from "./LayerGroupTree";

export default function LeftLayerSidebar() {
  const dispatch = useAppDispatch();
  const { checkedLayers, searchQuery } = useAppSelector((s) => s.layers);
  const collapsed = useAppSelector((s) => s.ui.leftSidebarCollapsed);
  const [collapsedGroups, setCollapsedGroups] = useState(() =>
    Object.fromEntries(
      GIS_LAYERS.filter((g) => g.title !== "Administrative Boundaries").map((g) => [
        g.title,
        true
      ])
    )
  );

  const toggleGroup = (title) => {
    setCollapsedGroups((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  return (
    <aside className={`left-sidebar ${collapsed ? "collapsed" : ""}`} id="leftSidebar">
      <div className="panel-header">
        <div>
          <i className="fa-solid fa-layer-group" />
          <span>GIS Layers</span>
        </div>
        <button
          id="toggleLayersBtn"
          type="button"
          onClick={() => dispatch(toggleLeftSidebar())}
          style={{ border: "none", background: "none", cursor: "pointer", fontSize: "16px" }}
          title={collapsed ? "Expand layers" : "Collapse layers"}
        >
          <i className={`fa-solid fa-chevron-${collapsed ? "right" : "left"}`} />
        </button>
      </div>

      <div className="search-box">
        <input
          type="text"
          id="layerSearch"
          placeholder="Search layers..."
          value={searchQuery}
          onChange={(e) => dispatch(setLayerSearchQuery(e.target.value))}
        />
        <button type="button" aria-label="Filter layers">
          <i className="fa-solid fa-filter" />
        </button>
      </div>

      <div id="layerPanel">
        <LayerGroupTree
          checkedLayers={checkedLayers}
          searchQuery={searchQuery}
          collapsedGroups={collapsedGroups}
          onToggleGroup={toggleGroup}
          onToggleLayer={(key, checked) => dispatch(toggleLayer({ key, checked }))}
        />
      </div>

      <div className="clear-btn-box">
        <button id="clearLayers" type="button" onClick={() => dispatch(clearAllLayers())}>
          <i className="fa-regular fa-trash-can" /> Clear All
        </button>
      </div>
    </aside>
  );
}
