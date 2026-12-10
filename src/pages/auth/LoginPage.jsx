import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { PORTAL_COPY, PORTAL_ROLES } from "../../services/auth.service";
import { ROUTES } from "../../constants/routes";

export default function LoginPage() {
  const [searchParams] = useSearchParams();
  const portalKey = searchParams.get("portal") || "garud";
  const portal = PORTAL_COPY[portalKey] || PORTAL_COPY.garud;

  const { login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("admin");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const badgeColors = {
    cyan: "bg-cyan-500/20 text-cyan-400",
    emerald: "bg-emerald-500/20 text-emerald-400",
    blue: "bg-blue-500/20 text-blue-400"
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login({ username, password, role });
      navigate(ROUTES.DASHBOARD, { replace: true });
    } catch (err) {
      setError(err?.message || "Unable to sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="garud-home-shell bg-grid-pattern relative"
      style={{
        minHeight: "100vh",
        overflow: "auto"
      }}
    >
      <main
        className="login-page"
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: "1.5rem",
          background: "radial-gradient(ellipse at top,#172554 0%,#030712 60%)"
        }}
      >
        <Link
          to={ROUTES.HOME}
          style={{
            position: "fixed",
            top: "1.25rem",
            left: "1.25rem",
            color: "#cbd5e1",
            textDecoration: "none",
            font: "600 0.875rem 'Inter', system-ui, -apple-system, sans-serif",
            zIndex: 60
          }}
        >
          <i className="fa-solid fa-arrow-left mr-2" />
          Back to home
        </Link>

        <div
          id="loginModal"
          className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="glass-panel w-full max-w-md rounded-2xl p-8 border border-slate-700 shadow-2xl relative">
            <button
              type="button"
              onClick={() => navigate(ROUTES.HOME)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white text-lg w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center"
              aria-label="Close"
            >
              <i className="fa-solid fa-xmark" />
            </button>

            <div className="text-center mb-6">
              <div
                id="modalIcon"
                className={`w-12 h-12 rounded-xl ${
                  badgeColors[portal.color] || badgeColors.blue
                } text-2xl mx-auto flex items-center justify-center mb-3`}
              >
                <i className="fa-solid fa-lock" />
              </div>
              <h4 id="modalTitle" className="text-2xl font-bold text-white">
                {portal.title}
              </h4>
              <p id="modalSubtitle" className="text-xs text-slate-400 mt-1">
                {portal.subtitle}
              </p>
            </div>

            <form id="portalLoginForm" onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Select User Role
                </label>
                <select
                  id="userRole"
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                >
                  {Object.entries(PORTAL_ROLES).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  User ID / Email
                </label>
                <input
                  id="loginUsername"
                  name="username"
                  type="text"
                  required
                  autoFocus
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin.garud@mp.gov.in"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Password
                </label>
                <input
                  id="loginPassword"
                  name="password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                />
                <p id="loginError" className="login-error" role="alert" aria-live="polite">
                  {error}
                </p>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs uppercase tracking-wider rounded-lg shadow-lg shadow-blue-600/30 transition-all mt-2"
              >
                {loading ? "Signing in..." : "Enter Portal Dashboard"}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
