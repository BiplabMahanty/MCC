import { unregisterDevice } from '../features/notifications/messaging';
import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useQueryClient } from '@tanstack/react-query';

import * as authApi from '../features/auth/services/authApi';
import { getHealth } from '../features/health/services/healthApi';
import {
  getRefreshToken,
  removeRefreshToken,
  saveRefreshToken,
} from '../features/auth/services/tokenStorage';
import {
  setAccessToken as setApiAccessToken,
  setRefreshHandler,
} from '../services/apiClient';

export const AuthContext = createContext(null);

const STARTUP_SCREEN_MINIMUM_MS = 2000;
const STARTUP_SESSION_TIMEOUT_MS = 45000;
const STARTUP_ATTEMPT_TIMEOUT_MS = 10000;
const STARTUP_RETRY_DELAYS_MS = [0, 3000, 6000, 12000, 18000];

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function isInvalidRefreshTokenError(error) {
  return (
    error?.code === 'INVALID_REFRESH_TOKEN' ||
    error?.code === 'AUTHENTICATION_REQUIRED'
  );
}

export default function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const [accessToken, setAccessToken] = useState(null);
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [initializationError, setInitializationError] = useState(null);
  const [restoreAttempt, setRestoreAttempt] = useState(0);

  const applySession = useCallback(async (session) => {
    await saveRefreshToken(session.refreshToken);
    setApiAccessToken(session.accessToken);
    setAccessToken(session.accessToken);
    setUser(session.user);
  }, []);

  const clearSession = useCallback(async () => {
    setApiAccessToken(null);
    setAccessToken(null);
    setUser(null);
    queryClient.clear();

    try {
      await removeRefreshToken();
    } catch {
      // Local auth state is still cleared if secure storage is unavailable.
    }
  }, [queryClient]);

  const refreshSession = useCallback(
    async ({ signal } = {}) => {
      try {
        const storedRefreshToken = await getRefreshToken();

        if (!storedRefreshToken) {
          return false;
        }

        const session = await authApi.refreshSession(storedRefreshToken, {
          signal,
        });
        await applySession(session);
        return true;
      } catch (error) {
        // Only an explicit authentication failure means the refresh token is
        // unusable. Network errors, timeouts, and temporary server failures
        // must not turn into an automatic logout.
        if (isInvalidRefreshTokenError(error)) {
          await clearSession();
        }
        return false;
      }
    },
    [applySession, clearSession],
  );

  useEffect(() => {
    setRefreshHandler(refreshSession);
    let active = true;
    const startupAbortController = new AbortController();

    async function initializeSession() {
      const minimumSplash = wait(STARTUP_SCREEN_MINIMUM_MS);
      let restored = false;
      let apiAvailable = false;
      const startupDeadline = Date.now() + STARTUP_SESSION_TIMEOUT_MS;

      for (
        let attempt = 0;
        attempt < STARTUP_RETRY_DELAYS_MS.length;
        attempt += 1
      ) {
        if (!active || Date.now() >= startupDeadline) {
          break;
        }

        const retryDelay = STARTUP_RETRY_DELAYS_MS[attempt];
        if (retryDelay > 0) {
          await wait(Math.min(retryDelay, startupDeadline - Date.now()));
        }

        if (!active || Date.now() >= startupDeadline) {
          break;
        }

        const attemptController = new AbortController();
        const remainingTime = startupDeadline - Date.now();
        const attemptTimeout = setTimeout(
          () => {
            attemptController.abort();
          },
          Math.min(STARTUP_ATTEMPT_TIMEOUT_MS, remainingTime),
        );

        const [healthResult, sessionResult] = await Promise.allSettled([
          getHealth({ signal: attemptController.signal }),
          refreshSession({ signal: attemptController.signal }),
        ]);

        clearTimeout(attemptTimeout);

        if (healthResult.status === 'fulfilled') {
          apiAvailable = true;
        }

        if (sessionResult.status === 'fulfilled') {
          restored = sessionResult.value;
        }

        const storedRefreshToken = await getRefreshToken();
        const startupSucceeded =
          restored || (apiAvailable && !storedRefreshToken);

        if (startupSucceeded) {
          break;
        }
      }

      startupAbortController.abort();
      await minimumSplash;

      if (active) {
        // A refresh failure with a token still in secure storage is a
        // temporary restore problem, not proof that the user is logged out.
        // Keep the login navigator out of the tree until the user retries or
        // the refresh token is explicitly rejected and removed.
        const storedRefreshToken = await getRefreshToken();
        if (!apiAvailable) {
          setInitializationError(
            'The server is taking longer than expected to wake up. Check your connection and try again.',
          );
        } else if (!restored && storedRefreshToken) {
          setInitializationError(
            'Your session could not be restored yet. Please try again.',
          );
        } else {
          setInitializationError(null);
        }
        setInitializing(false);
      }
    }

    initializeSession();

    return () => {
      active = false;
      startupAbortController.abort();
      setRefreshHandler(null);
    };
  }, [restoreAttempt, refreshSession]);

  const retrySessionRestore = useCallback(() => {
    setInitializationError(null);
    setInitializing(true);
    setRestoreAttempt((attempt) => attempt + 1);
  }, []);

  const login = useCallback(
    async (credentials) => {
      const session = await authApi.login(credentials);
      await applySession(session);
    },
    [applySession],
  );

  const logout = useCallback(async () => {
    await unregisterDevice().catch(() => {});
    try {
      const storedRefreshToken = await getRefreshToken();
      if (storedRefreshToken) {
        await authApi.logout(storedRefreshToken);
      }
    } catch {
      // A local logout still completes if the API is temporarily unreachable.
    } finally {
      await clearSession();
    }
  }, [clearSession]);

  const updateUser = useCallback((nextUser) => {
    setUser(nextUser);
  }, []);

  const value = useMemo(
    () => ({
      accessToken,
      can: (permission) => user?.role === 'admin' || Boolean(user?.permissions?.includes(permission)),
      initializationError,
      initializing,
      login,
      logout,
      retrySessionRestore,
      refreshSession,
      updateUser,
      user,
    }),
    [
      accessToken,
      initializationError,
      initializing,
      login,
      logout,
      retrySessionRestore,
      refreshSession,
      updateUser,
      user,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
