// @vitest-environment jsdom
import { Provider } from "react-redux";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import LayerGroupTree from "../src/components/layout/LayerGroupTree";
import MisMapPopupModal from "../src/components/map/MisMapPopupModal";
import { GIS_LAYERS } from "../src/constants/gisServices";
import { closeMisMapPopup, openMisMapPopup } from "../src/lib/redux/slices/uiSlice";
import { store } from "../src/lib/redux/store";

describe("MisMapPopupModal & LayerGroupTree", () => {
  it("renders popupLeftSidebar, popupLayerPanel, and popupClearLayers when popup is open", () => {
    const adminGroup = GIS_LAYERS[0];
    const divisionLayer = adminGroup.layers.find((l) => l.title === "MP Division");

    store.dispatch(
      openMisMapPopup({
        url: adminGroup.url,
        layerId: divisionLayer.id,
        title: divisionLayer.title
      })
    );

    const html = renderToStaticMarkup(
      <Provider store={store}>
        <MisMapPopupModal />
      </Provider>
    );

    expect(html).toContain('id="popupLeftSidebar"');
    expect(html).toContain('id="popupLayerPanel"');
    expect(html).toContain('id="popupClearLayers"');
    expect(html).toContain("MP Division");

    store.dispatch(closeMisMapPopup());
  });

  it("filters layers by search query and reflects checked state in LayerGroupTree", () => {
    const html = renderToStaticMarkup(
      <LayerGroupTree
        groups={[
          {
            title: "Administrative Boundaries",
            url: "https://example.com/MapServer",
            layers: [
              { id: 1, title: "MP State" },
              { id: 2, title: "MP Division" }
            ]
          }
        ]}
        checkedLayers={{ "https://example.com/MapServer|2": true }}
        searchQuery="Division"
        collapsedGroups={{ "Administrative Boundaries": true }}
        onToggleGroup={vi.fn()}
        onToggleLayer={vi.fn()}
      />
    );

    expect(html).toContain("MP Division");
    expect(html).not.toContain("MP State");
    expect(html).toContain("checked");
  });
});
