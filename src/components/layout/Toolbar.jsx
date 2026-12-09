import { useEffect, useRef, useState } from "react";
import { useAppDispatch } from "../../lib/redux/hooks";
import {
  setActiveRightTool,
  setChatOpen,
  setDataGridOpen,
  setMapPrintOpen,
  setMisDashboardOpen,
  setWaterScadaOpen
} from "../../lib/redux/slices/uiSlice";

export default function Toolbar() {
  const dispatch = useAppDispatch();
  const [openMenu, setOpenMenu] = useState(null);
  const [menuPos, setMenuPos] = useState({ left: 0, top: 0 });
  const barRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (barRef.current && !barRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const toggleMenu = (name, e) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    setMenuPos({ left: rect.left, top: rect.bottom + 8 });
    setOpenMenu((prev) => (prev === name ? null : name));
  };

  const pickTool = (toolName) => {
    setOpenMenu(null);
    dispatch(setDataGridOpen(false));
    dispatch(setActiveRightTool(toolName));
  };

  const panelStyle = (name) =>
    openMenu === name ? { left: `${menuPos.left}px`, top: `${menuPos.top}px` } : undefined;

  return (
    <section className="toolbar" ref={barRef}>
      <button
        id="gisDashboardBtn"
        type="button"
        className="tool-btn"
        onClick={() => {
          setOpenMenu(null);
          dispatch(setMisDashboardOpen(false));
          dispatch(setWaterScadaOpen(false));
          dispatch(setActiveRightTool("statistics"));
        }}
      >
        <i className="fa-solid fa-map" /> GIS Map Portal
      </button>

      <button
        id="misDashboardBtn"
        type="button"
        className="tool-btn"
        onClick={() => {
          setOpenMenu(null);
          dispatch(setMisDashboardOpen(true));
        }}
      >
        <i className="fa-solid fa-chart-column" /> MIS Dashboard
      </button>

      <div className="tool-dropdown">
        <button
          type="button"
          className="tool-btn dropdown-toggle"
          onClick={(e) => toggleMenu("property", e)}
        >
          <i className="fa-solid fa-house" /> Property Analysis
        </button>
        <div
          className={`dropdown-panel ${openMenu === "property" ? "show" : ""}`}
          style={panelStyle("property")}
        >
          <div className="dropdown-item" onClick={() => pickTool("propertyExplorer")}>
            <i className="fa-solid fa-magnifying-glass" /> Search My Property
          </div>
          <div className="dropdown-item" onClick={() => pickTool("identifyNew")}>
            <i className="fa-solid fa-plus" /> Identify New Property
          </div>
          <div className="dropdown-item" onClick={() => setOpenMenu(null)}>
            <i className="fa-solid fa-indian-rupee-sign" /> Tax Paid / Unpaid Property
          </div>
          <div className="dropdown-item" onClick={() => setOpenMenu(null)}>
            <i className="fa-solid fa-chart-pie" /> Tax Evaluation Analysis
          </div>
          <div
            className="dropdown-item"
            onClick={() => {
              setOpenMenu(null);
              dispatch(setMapPrintOpen(true));
            }}
          >
            <i className="fa-solid fa-print" /> Map Print by ULB
          </div>
        </div>
      </div>

      <div className="tool-dropdown">
        <button
          type="button"
          className="tool-btn dropdown-toggle"
          onClick={(e) => toggleMenu("monitoring", e)}
        >
          <i className="fa-solid fa-satellite" /> Monitoring Tool
        </button>
        <div
          className={`dropdown-panel ${openMenu === "monitoring" ? "show" : ""}`}
          style={panelStyle("monitoring")}
        >
          <div
            className="dropdown-item"
            id="waterScadaBtn"
            onClick={() => {
              setOpenMenu(null);
              dispatch(setWaterScadaOpen(true));
            }}
          >
            <i className="fa-solid fa-water" /> SCADA Monitoring (Water)
          </div>
          <div className="dropdown-item" onClick={() => setOpenMenu(null)}>
            <i className="fa-solid fa-wave-square" /> SCADA Monitoring (Sewerage)
          </div>
          <div className="dropdown-item" onClick={() => setOpenMenu(null)}>
            <i className="fa-solid fa-broadcast-tower" /> SCADA Monitoring Live
          </div>
          <div className="dropdown-item" onClick={() => setOpenMenu(null)}>
            <i className="fa-solid fa-city" /> Simhasth Monitoring
          </div>
        </div>
      </div>

      <div className="tool-dropdown">
        <button
          type="button"
          className="tool-btn dropdown-toggle"
          onClick={(e) => toggleMenu("planning", e)}
        >
          <i className="fa-solid fa-compass-drafting" /> Planning Tool
        </button>
        <div
          className={`dropdown-panel ${openMenu === "planning" ? "show" : ""}`}
          style={panelStyle("planning")}
        >
          <div
            className="dropdown-item"
            id="gisQueryAnalysisBtn"
            onClick={() => pickTool("gisQuery")}
          >
            <i className="fa-regular fa-circle" /> GIS Query Analysis
          </div>
          {[
            "Buffer Analysis",
            "Master Plan Analysis",
            "KML Overlay Analysis",
            "Intersection Analysis",
            "Land Use Planning",
            "Infrastructure Planning",
            "Project Prioritization",
            "Resource Allocation",
            "Scenario Analysis",
            "Development Control",
            "Plan Reports"
          ].map((label) => (
            <div key={label} className="dropdown-item" onClick={() => setOpenMenu(null)}>
              <i className="fa-regular fa-circle" /> {label}
            </div>
          ))}
        </div>
      </div>

      <div className="tool-dropdown">
        <button
          type="button"
          className="tool-btn dropdown-toggle"
          onClick={(e) => toggleMenu("abpas", e)}
        >
          <i className="fa-solid fa-building" /> ABPAS
        </button>
        <div
          className={`dropdown-panel ${openMenu === "abpas" ? "show" : ""}`}
          style={panelStyle("abpas")}
        >
          <div className="dropdown-item" onClick={() => setOpenMenu(null)}>
            <i className="fa-solid fa-link" /> ABPAS Analysis
          </div>
          <div className="dropdown-item" onClick={() => setOpenMenu(null)}>
            <i className="fa-solid fa-plug" /> ABPAS NOC Integration
          </div>
          <div
            className="dropdown-item"
            id="landScrutinyBtn"
            onClick={() => pickTool("landScrutiny")}
          >
            <i className="fa-solid fa-plug" /> Land Scrutiny &amp; Building Permission
          </div>
        </div>
      </div>

      <div className="tool-dropdown">
        <button
          type="button"
          className="tool-btn dropdown-toggle"
          onClick={(e) => toggleMenu("predictive", e)}
        >
          <i className="fa-solid fa-chart-line" /> Predictive Analysis
        </button>
        <div
          className={`dropdown-panel ${openMenu === "predictive" ? "show" : ""}`}
          style={panelStyle("predictive")}
        >
          <div
            className="dropdown-item"
            id="floodAnalysisMenuItem"
            onClick={() => pickTool("flood")}
          >
            <i className="fa-solid fa-cloud-rain" /> Flood Analysis
          </div>
        </div>
      </div>

      <button
        id="garudAIBtn"
        type="button"
        className="tool-btn"
        onClick={() => {
          setOpenMenu(null);
          dispatch(setChatOpen(true));
        }}
      >
        <i className="fa-solid fa-robot" /> GARUD - AI
      </button>

      <button type="button" className="tool-btn">
        <i className="fa-solid fa-database" /> Data Management
      </button>

      <button type="button" className="tool-btn">
        <i className="fa-solid fa-lock" /> Access &amp; Security
      </button>
    </section>
  );
}
