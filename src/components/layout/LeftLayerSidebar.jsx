import { useState } from "react";
import { GIS_LAYERS } from "../../constants/gisServices";
import { useAppDispatch, useAppSelector } from "../../lib/redux/hooks";
import {
  clearAllLayers,
  setLayerSearchQuery,
  toggleLayer
} from "../../lib/redux/slices/layerSlice";
import { toggleLeftSidebar } from "../../lib/redux/slices/uiSlice";
import { makeLayerKey } from "../../services/arcgis.service";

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

  const q = searchQuery.trim().toLowerCase();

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
        {GIS_LAYERS.map((group) => {
          const matchingLayers = (group.layers || []).filter(
            (layer) =>
              !q ||
              layer.title.toLowerCase().includes(q) ||
              group.title.toLowerCase().includes(q)
          );
          if (q && matchingLayers.length === 0) return null;

          const isCollapsed = q ? false : Boolean(collapsedGroups[group.title]);

          return (
            <div key={group.title} className="layer-group">
              <div className="group-header" onClick={() => toggleGroup(group.title)}>
                <span>{group.title}</span>
                <span>
                  <i className={`fa-solid fa-circle-chevron-${isCollapsed ? "right" : "down"}`} />
                </span>
              </div>

              <div className={`group-content ${isCollapsed ? "collapsed" : ""}`}>
                {matchingLayers.map((layer) => {
                  const key = makeLayerKey(group.url, layer.id);
                  const checked = Boolean(checkedLayers[key]);
                  return (
                    <div key={key} className="layer-row">
                      <label>
                        <input
                          type="checkbox"
                          data-url={group.url}
                          data-layerid={layer.id}
                          checked={checked}
                          onChange={(e) =>
                            dispatch(toggleLayer({ key, checked: e.target.checked }))
                          }
                        />{" "}
                        {layer.title}
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="clear-btn-box">
        <button id="clearLayers" type="button" onClick={() => dispatch(clearAllLayers())}>
          <i className="fa-regular fa-trash-can" /> Clear All
        </button>
      </div>
    </aside>
  );
}
