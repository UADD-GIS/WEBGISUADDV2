import { MapProvider } from "../../context/MapContext";
import DashboardLayout from "./DashboardLayout";

export default function GisDashboardPage() {
  return (
    <MapProvider>
      <DashboardLayout />
    </MapProvider>
  );
}
