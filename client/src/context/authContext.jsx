import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { fetchCurrentUser, loginRequest } from "../api/authApi.js";

const STORAGE_KEY = "clinic_auth_session";
const AuthContext = createContext(null);

function readStoredSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { token: null, user: null };
    }
    const parsed = JSON.parse(raw);
    return {
      token: typeof parsed?.token === "string" ? parsed.token : null,
      user:
        parsed?.user && typeof parsed.user === "object" ? parsed.user : null,
    };
  } catch {
    return { token: null, user: null };
  }
}

function writeStoredSession(session) {
  try {
    if (session.token || session.user) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or restricted-mode errors
  }
}

function extractAuthPayload(response) {
  const token =
    response?.token ??
    response?.accessToken ??
    response?.data?.token ??
    response?.data?.accessToken ??
    null;

  const user =
    response?.user ??
    response?.data?.user ??
    (response && typeof response === "object" && "role" in response
      ? response
      : null);

  return { token, user };
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readStoredSession);
  const [loading, setLoading] = useState(() =>
    Boolean(readStoredSession().token),
  );
  const [error, setError] = useState(null);

  const clearSession = useCallback(() => {
    const emptySession = { token: null, user: null };
    setSession(emptySession);
    writeStoredSession(emptySession);
  }, []);

  const refreshUser = useCallback(
    async (activeToken = session.token) => {
      if (!activeToken) {
        setLoading(false);
        return null;
      }

      setLoading(true);
      setError(null);

      try {
        const response = await fetchCurrentUser(activeToken);
        const resolvedUser =
          response?.user ??
          response?.data?.user ??
          (response && typeof response === "object" ? response : null);

        if (resolvedUser) {
          setSession((prev) => {
            const nextSession = { token: activeToken, user: resolvedUser };
            writeStoredSession(nextSession);
            return nextSession;
          });
        }

        return resolvedUser;
      } catch (err) {
        if (err?.status === 401 || err?.status === 403) {
          clearSession();
        }
        setError(err?.message || "Failed to verify session");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [session.token, clearSession],
  );

  useEffect(() => {
    if (!session.token) {
      setLoading(false);
      return;
    }

    let active = true;

    (async () => {
      try {
        const response = await fetchCurrentUser(session.token);
        if (!active) return;

        const resolvedUser =
          response?.user ??
          response?.data?.user ??
          (response && typeof response === "object" ? response : null);

        if (resolvedUser) {
          setSession((prev) => {
            const nextSession = { token: prev.token, user: resolvedUser };
            writeStoredSession(nextSession);
            return nextSession;
          });
        }
      } catch (err) {
        if (!active) return;
        if (err?.status === 401 || err?.status === 403) {
          clearSession();
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [session.token, clearSession]);

  const login = useCallback(async (credentials) => {
    setLoading(true);
    setError(null);

    try {
      const payload =
        typeof credentials === "string"
          ? { email: credentials, password: arguments[1] }
          : credentials;

      const response = await loginRequest(payload);
      const { token, user } = extractAuthPayload(response);

      if (!token) {
        throw new Error(
          "Login response did not include an authentication token.",
        );
      }

      const nextSession = { token, user };
      setSession(nextSession);
      writeStoredSession(nextSession);
      return nextSession;
    } catch (err) {
      const message = err?.message || "Invalid login credentials";
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(() => {
    setError(null);
    clearSession();
  }, [clearSession]);

  const role = session.user?.role ?? null;
  const isAuthenticated = Boolean(session.token);

  const hasRole = useCallback(
    (allowedRoles = []) => {
      if (!Array.isArray(allowedRoles) || allowedRoles.length === 0) {
        return true;
      }
      return Boolean(role && allowedRoles.includes(role));
    },
    [role],
  );

  const value = useMemo(
    () => ({
      token: session.token,
      user: session.user,
      role,
      isAuthenticated,
      loading,
      error,
      login,
      logout,
      refreshUser,
      hasRole,
    }),
    [
      session.token,
      session.user,
      role,
      isAuthenticated,
      loading,
      error,
      login,
      logout,
      refreshUser,
      hasRole,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return context;
}
