import { useNavigate } from "react-router-dom";
import WaterScadaView from "../../components/features/WaterScadaView";
import { ROUTES } from "../../constants/routes";

export default function WaterScadaPage() {
  const navigate = useNavigate();
  return <WaterScadaView onBack={() => navigate(ROUTES.DASHBOARD)} />;
}
