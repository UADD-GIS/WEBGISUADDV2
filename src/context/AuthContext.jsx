import { createContext, useCallback, useContext } from "react";
import { useAppDispatch, useAppSelector } from "../lib/redux/hooks";
import { clearAuthSession, setAuthSession } from "../lib/redux/slices/authSlice";
import { loginUser, logoutUser } from "../services/auth.service";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const dispatch = useAppDispatch();
  const auth = useAppSelector((state) => state.auth);

  const login = useCallback(
    async ({ username, password, role }) => {
      const session = await loginUser({ username, password, role });
      dispatch(setAuthSession(session));
      return session;
    },
    [dispatch]
  );

  const logout = useCallback(() => {
    logoutUser();
    dispatch(clearAuthSession());
  }, [dispatch]);

  return (
    <AuthContext.Provider value={{ ...auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuthContext must be used inside AuthProvider");
  return ctx;
}
