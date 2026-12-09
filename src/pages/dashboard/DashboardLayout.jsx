import { useAppDispatch, useAppSelector } from "../../lib/redux/hooks";
import { setWaterScadaOpen } from "../../lib/redux/slices/uiSlice";
import AdminFilterBar from "../../components/layout/AdminFilterBar";
import LeftLayerSidebar from "../../components/layout/LeftLayerSidebar";
import RightSidebar from "../../components/layout/RightSidebar";
import Toolbar from "../../components/layout/Toolbar";
import TopHeader from "../../components/layout/TopHeader";
import ArcGisMapView from "../../components/map/ArcGisMapView";
import DataGridPanel from "../../components/map/DataGridPanel";
import MapPrintModal from "../../components/map/MapPrintModal";
import MisDashboardModal from "../../components/map/MisDashboardModal";
import MisMapPopupModal from "../../components/map/MisMapPopupModal";
import GarudChatbot from "../../components/features/GarudChatbot";
import WaterScadaView from "../../components/features/WaterScadaView";

export default function DashboardLayout() {
  const dispatch = useAppDispatch();
  const waterScadaOpen = useAppSelector((s) => s.ui.waterScadaOpen);

  return (
    <div className="garud-dashboard-shell">
      <TopHeader />
      <Toolbar />
      <AdminFilterBar />

      <main className="dashboard-layout" style={{ position: "relative" }}>
        <LeftLayerSidebar />
        <ArcGisMapView>
          <DataGridPanel />
        </ArcGisMapView>
        <RightSidebar />
      </main>

      <MisDashboardModal />
      <MisMapPopupModal />
      <MapPrintModal />
      <GarudChatbot />

      {waterScadaOpen && <WaterScadaView onBack={() => dispatch(setWaterScadaOpen(false))} />}
    </div>
  );
}
