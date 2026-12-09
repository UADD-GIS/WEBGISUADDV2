import { apiClient } from "./api";
import { API_ENDPOINTS } from "../constants/gisServices";

export const PORTAL_ROLES = {
  admin: "Administrator / Nodal Officer",
  ulb: "ULB Official / Urban Planner",
  surveyor: "GIS Specialist / Surveyor"
};

export const PORTAL_COPY = {
  ugpin: {
    title: "UGPIN Portal Login",
    subtitle: "Property MIS & Urban Growth Identification System",
    color: "cyan"
  },
  greendec: {
    title: "GREEN DEC Portal Login",
    subtitle: "Development Environmental Clearance & AAI Scrutiny",
    color: "emerald"
  },
  garud: {
    title: "GARUD MP Portal Login",
    subtitle: "Urban Geospatial Data & Analytics Center",
    color: "blue"
  }
};

const SESSION_KEY = "garudAuthSession";

export function readStoredSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.authenticated ? parsed : null;
  } catch {
    return null;
  }
}

export function persistSession(session) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
  sessionStorage.setItem("isLoggedIn", "true");
}

export function clearStoredSession() {
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem("isLoggedIn");
}

export async function loginUser({ username, password, role = "admin" }) {
  const cleanUser = String(username || "").trim();
  if (!cleanUser || !password) {
    throw new Error("Enter your username and password.");
  }

  let authPayload;
  if (!API_ENDPOINTS.AUTH_API_URL) {
    // Demo mode mirrors original portal behavior
    authPayload = {
      user: { username: cleanUser, role: PORTAL_ROLES[role] || PORTAL_ROLES.admin },
      token: null
    };
  } else {
    const { data } = await apiClient.post(
      API_ENDPOINTS.AUTH_API_URL,
      { username: cleanUser, password, role },
      { withCredentials: true, timeout: 15000 }
    );
    if (data?.authenticated === false) {
      throw new Error(data.message || "Login failed. Check your credentials.");
    }
    authPayload = {
      user: data?.user || {
        username: data?.username || cleanUser,
        role: PORTAL_ROLES[role] || PORTAL_ROLES.admin
      },
      token: data?.token || null
    };
  }

  const session = {
    authenticated: true,
    user: authPayload.user,
    role,
    roleLabel: PORTAL_ROLES[role] || PORTAL_ROLES.admin,
    token: authPayload.token,
    issuedAt: Date.now()
  };

  persistSession(session);
  return session;
}

export function logoutUser() {
  clearStoredSession();
}
