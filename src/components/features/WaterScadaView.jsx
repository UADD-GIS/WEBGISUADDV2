import { useEffect } from "react";
import { API_ENDPOINTS } from "../../constants/gisServices";

export default function WaterScadaView({ onBack }) {
  useEffect(() => {
    const onMessage = (event) => {
      if (event.origin === window.location.origin && event.data?.type === "GARUD_WATER_SCADA_BACK") {
        onBack?.();
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onBack]);

  return (
    <section id="waterScadaPanel" className="active" aria-label="SCADA Monitoring Water">
      <header className="water-scada-header">
        <svg
          className="water-scada-wave"
          viewBox="0 0 1600 90"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="waterWaveFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#33a9ed" stopOpacity=".48" />
              <stop offset=".58" stopColor="#5cc7f1" stopOpacity=".3" />
              <stop offset="1" stopColor="#68d9e8" stopOpacity=".08" />
            </linearGradient>
            <linearGradient id="waterRibbon" x1="0" y1="0" x2="1" y2="1">
              <stop stopColor="#1489d1" stopOpacity=".75" />
              <stop offset=".48" stopColor="#69d7fa" stopOpacity=".7" />
              <stop offset="1" stopColor="#168bd0" stopOpacity=".66" />
            </linearGradient>
            <radialGradient id="waterDrop">
              <stop stopColor="#eefcff" />
              <stop offset=".45" stopColor="#71d7fa" />
              <stop offset="1" stopColor="#0878c3" />
            </radialGradient>
          </defs>
          <path
            d="M0 51 C92 20 148 69 237 49 C331 28 371 61 466 44 C573 24 620 68 723 47 C817 28 887 17 970 46 C1050 74 1115 63 1198 42 C1297 16 1353 64 1441 45 C1512 30 1557 35 1600 24 V90 H0Z"
            fill="url(#waterWaveFill)"
          />
          <path
            d="M0 49 C93 15 155 76 254 45 C338 19 388 64 478 40 C576 14 631 68 730 43 C828 19 887 14 982 43 C1074 72 1121 63 1211 37 C1305 10 1362 65 1450 40 C1515 22 1562 31 1600 17"
            fill="none"
            stroke="url(#waterRibbon)"
            strokeWidth="13"
            strokeLinecap="round"
          />
          <path
            d="M0 49 C93 15 155 76 254 45 C338 19 388 64 478 40 C576 14 631 68 730 43 C828 19 887 14 982 43 C1074 72 1121 63 1211 37 C1305 10 1362 65 1450 40 C1515 22 1562 31 1600 17"
            fill="none"
            stroke="#effcff"
            strokeOpacity=".86"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M0 69 C101 44 173 89 278 60 C380 32 429 82 525 55 C623 28 682 81 779 58 C887 32 934 32 1032 59 C1121 84 1191 79 1271 53 C1365 22 1412 77 1490 56 C1542 42 1577 50 1600 40"
            fill="none"
            stroke="#37b9e7"
            strokeOpacity=".75"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M1050 11 C1050 11 1027 39 1027 51 A23 23 0 0 0 1073 51 C1073 39 1050 11 1050 11Z"
            fill="url(#waterDrop)"
            stroke="#0878c3"
            strokeWidth="1.5"
          />
          <path
            d="M1040 48 C1042 55 1047 58 1054 58"
            fill="none"
            stroke="#fff"
            strokeOpacity=".8"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </svg>

        <div className="water-scada-brand">
          <img className="water-scada-logo" src="/garud_logo.png" alt="GARUD MP" />
        </div>

        {onBack && (
          <button
            id="backToWaterScadaBtn"
            className="back-btn"
            type="button"
            onClick={onBack}
          >
            <i className="fa-solid fa-arrow-left" /> Back To GIS Portal
          </button>
        )}
      </header>

      <iframe
        id="waterScadaFrame"
        title="Water SCADA monitoring dashboard"
        src={`/scada-water.html?apiUrl=${encodeURIComponent(API_ENDPOINTS.SCADA_WTP_DATA)}`}
      />
    </section>
  );
}
