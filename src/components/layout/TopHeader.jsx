import { useNavigate } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../constants/routes";

export default function TopHeader() {
  const { user, roleLabel, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate(ROUTES.HOME, { replace: true });
  }

  return (
    <header className="top-header">
      <div className="header-left">
        <div className="logo-box">
          <img src="/uadd_logo_bcgrnd.png" alt="MP Logo" />
        </div>
        <div className="title-box">
          <h1>Urban Data Analytics Center - GIS Based</h1>
          <p>Real-Time Infrastructure Monitoring</p>
        </div>
      </div>

      <div className="header-right">
        <div className="header-garud-logo">
          <img src="/garud_logo.png" alt="GARUD MP" />
        </div>

        <div className="admin-profile">
          <div className="profile-icon">
            <i className="fa-solid fa-user" />
          </div>

          <div className="profile-details">
            <span id="signedInUser">{user?.username || "Admin User"}</span>
            <small id="signedInRole">{roleLabel || "Administrator"}</small>
          </div>

          <i className="fa-solid fa-chevron-down" />
          <button id="logoutBtn" type="button" className="logout-btn" onClick={handleLogout}>
            <i className="fa-solid fa-right-from-bracket" /> Logout
          </button>
        </div>
      </div>
    </header>
  );
}
