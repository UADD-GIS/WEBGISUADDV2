import { GIS_LAYERS } from "../../constants/gisServices";
import { makeLayerKey } from "../../services/arcgis.service";

/**
 * Renders searchable, collapsible GIS layer groups with selection checkboxes.
 */
export default function LayerGroupTree({
  groups = GIS_LAYERS,
  checkedLayers,
  searchQuery,
  collapsedGroups,
  onToggleGroup,
  onToggleLayer
}) {
  const q = searchQuery.trim().toLowerCase();

  return groups.map((group) => {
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
        <div className="group-header" onClick={() => onToggleGroup(group.title)}>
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
                    onChange={(e) => onToggleLayer(key, e.target.checked)}
                  />{" "}
                  {layer.title}
                </label>
              </div>
            );
          })}
        </div>
      </div>
    );
  });
}
