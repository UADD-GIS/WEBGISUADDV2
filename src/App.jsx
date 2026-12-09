import { Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/common/ProtectedRoute";
import { ROUTES } from "./constants/routes";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/auth/LoginPage";
import GisDashboardPage from "./pages/dashboard/GisDashboardPage";
import WaterScadaPage from "./pages/dashboard/WaterScadaPage";

export default function App() {
  return (
    <Routes>
      <Route path={ROUTES.HOME} element={<HomePage />} />
      <Route path={ROUTES.LOGIN} element={<LoginPage />} />
      <Route
        path={ROUTES.DASHBOARD}
        element={
          <ProtectedRoute>
            <GisDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path={ROUTES.WATER_SCADA}
        element={
          <ProtectedRoute>
            <WaterScadaPage />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to={ROUTES.HOME} replace />} />
    </Routes>
  );
}
