import { useMemo } from "react";
import { useMutation } from "@tanstack/react-query";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { queryClient } from "@/api/query-client";
import userService, { type LoginRequest } from "@/api/services/user-service";
import { cookieStorage } from "@/store/cookie-store.ts";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { useRouter } from "@/routes/hooks";

const AUTH_COOKIE_EXPIRY = 1;
const REFRESH_COOKIE_EXPIRY = 30;

export interface UserToken {
  authentication_token?: string;
  refresh_token?: string;
}

export interface UserInformation {
  name?: string;
}

type AuthStore = {
  authentication_token?: string;
  information: UserInformation;
  actions: {
    setAuthenticationToken: (token?: string) => void;
    clearAuthenticationToken: () => void;
    setInformation: (info: UserInformation) => void;
    clearInformation: () => void;
  };
};

type RefreshStore = {
  refresh_token?: string;
  actions: {
    setRefreshToken: (token?: string) => void;
    clearRefreshToken: () => void;
  };
};

const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      authentication_token: undefined,
      information: {},
      actions: {
        setAuthenticationToken: (token) => set({ authentication_token: token }),
        clearAuthenticationToken: () =>
          set({ authentication_token: undefined }),
        setInformation: (info) => set({ information: info }),
        clearInformation: () => set({ information: {} }),
      },
    }),
    {
      name: "user",
      storage: createJSONStorage(() => cookieStorage(AUTH_COOKIE_EXPIRY)),
      partialize: (s) => ({
        authentication_token: s.authentication_token,
        information: s.information,
      }),
    },
  ),
);

const useRefreshStore = create<RefreshStore>()(
  persist(
    (set) => ({
      refresh_token: undefined,
      actions: {
        setRefreshToken: (token) => set({ refresh_token: token }),
        clearRefreshToken: () => set({ refresh_token: undefined }),
      },
    }),
    {
      name: "user-refresh",
      storage: createJSONStorage(() => cookieStorage(REFRESH_COOKIE_EXPIRY)),
      partialize: (s) => ({ refresh_token: s.refresh_token }),
    },
  ),
);

export const useUserToken = (): UserToken => {
  const authentication_token = useAuthStore((s) => s.authentication_token);
  const refresh_token = useRefreshStore((s) => s.refresh_token);
  return { authentication_token, refresh_token };
};

export const useUserInformation = () => useAuthStore((s) => s.information);

export const useUserActions = () => {
  const authActions = useAuthStore((s) => s.actions);
  const refreshActions = useRefreshStore((s) => s.actions);
  return useMemo(
    () => ({
      setUserToken: (token: UserToken) => {
        authActions.setAuthenticationToken(token.authentication_token);
        refreshActions.setRefreshToken(token.refresh_token);
      },
      setUserInformation: authActions.setInformation,
    }),
    [authActions, refreshActions],
  );
};

export const useHasUserHydrated = () => {
  const auth = useAuthStore.persist.hasHydrated();
  const refresh = useRefreshStore.persist.hasHydrated();
  return auth && refresh;
};

const userStore = {
  getState: () => {
    const auth = useAuthStore.getState();
    const refresh = useRefreshStore.getState();
    return {
      token: {
        authentication_token: auth.authentication_token,
        refresh_token: refresh.refresh_token,
      } as UserToken,
      information: auth.information,
      actions: {
        setUserToken: (token: UserToken) => {
          auth.actions.setAuthenticationToken(token.authentication_token);
          refresh.actions.setRefreshToken(token.refresh_token);
        },
        setUserInformation: auth.actions.setInformation,
      },
    };
  },
};

/**
 * Ends the session on this device: both tokens, the user information and every
 * cached API response go, so nothing of the account outlives it. The one place
 * a session ends, shared by sign out, account deletion and the api client.
 *
 * Does nothing without a session. Pages still mounted when the cache empties
 * ask for their data again, without a token, and the 403 that answers them
 * lands back here: emptying the cache once more would make them ask again.
 */
export function endSession() {
  const { authentication_token, refresh_token } = userStore.getState().token;
  if (!authentication_token && !refresh_token) {
    return;
  }
  const authActions = useAuthStore.getState().actions;
  authActions.clearAuthenticationToken();
  authActions.clearInformation();
  useRefreshStore.getState().actions.clearRefreshToken();
  queryClient.clear();
}

export const useLogin = () => {
  const { t } = useTranslation();

  const { setUserToken, setUserInformation } = useUserActions();

  const loginMutation = useMutation({
    mutationFn: userService.login,
  });

  return async (data: LoginRequest) => {
    const response = await loginMutation.mutateAsync(data);
    if (!response.success) {
      return response;
    }
    const { authentication_token, refresh_token, name } = response;

    setUserToken({ authentication_token, refresh_token });
    setUserInformation({ name });

    toast.success(t("authentication.login.successful"), {
      position: "top-right",
    });
    return response;
  };
};

/**
 * Signs out. Closing the session on the server is best effort: the session on
 * this device ends whatever that request does, so a failed request can never
 * leave the user signed in.
 */
export const useLogout = () => {
  const { replace } = useRouter();

  return async () => {
    try {
      await userService.logout();
    } catch (error) {
      console.warn(error);
    } finally {
      endSession();
      replace("/login/");
    }
  };
};

export default userStore;
