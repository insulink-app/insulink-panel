import userStore, { endSession } from "@/store/user-store";
import axios, {
  type AxiosError,
  type AxiosRequestConfig,
  type AxiosResponse,
} from "axios";
import userService, { UserApi } from "./services/user-service.ts";

export interface AuthenticationRequestConfig extends AxiosRequestConfig {
  _retry?: boolean;
}

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "/v1/",
  timeout: 60000,
  headers: { "Content-Type": "application/json;charset=utf-8" },
});

// The GitHub Pages demo has no backend: a generated account answers in-browser.
// Loaded lazily inside the flag so the real build never ships the sample data.
if (import.meta.env.VITE_DEMO === "true") {
  axiosInstance.defaults.adapter = async (config) =>
    (await import("@/demo/demo-adapter")).demoAdapter(config);
}

let isRefreshing = false;
let failedQueue: {
  resolve: (token: string) => void;
  reject: (error: unknown) => void;
}[] = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token!);
    }
  });

  failedQueue = [];
};

/**
 * The refresh call authenticates with the refresh token in its body alone. It
 * carries no bearer token and is exempt from the 417 handling, so a refresh
 * the api turns down fails and ends the session instead of waiting on itself.
 */
function isRefreshRequest(request: AxiosRequestConfig) {
  return request.url === UserApi.Refresh;
}

axiosInstance.interceptors.request.use(
  (config) => {
    const token = userStore.getState().token?.authentication_token;
    if (token && !isRefreshRequest(config)) {
      config.headers.Authorization = `Bearer ${token}`;
    } else {
      delete config.headers.Authorization;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

/**
 * Unwraps `response.data`. Insulink status codes: 417 means the access token
 * expired, so refresh and retry; 403 means the session is gone, so end it here.
 */
axiosInstance.interceptors.response.use(
  (response: AxiosResponse) => {
    return response.data;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as AuthenticationRequestConfig;
    const status = error?.response?.status;
    if (status === 417 && !originalRequest._retry && !isRefreshRequest(originalRequest)) {
      return refresh(originalRequest, error);
    }
    if (status === 403) {
      endSession();
    }
    return Promise.reject(error);
  },
);

// A 417 whose request still carried an older token than the one now stored was
// answered after another request already refreshed: it is retried with the
// current token instead of rotating the refresh token a second time.
async function refresh(
  originalRequest: AuthenticationRequestConfig,
  error: AxiosError,
) {
  originalRequest._retry = true;
  const { authentication_token: currentToken, refresh_token } = userStore.getState().token;
  if (currentToken && sentToken(originalRequest) !== currentToken) {
    return retryRequestWithToken(originalRequest, currentToken);
  }
  if (!refresh_token) {
    endSession();
    return Promise.reject(error);
  }
  if (isRefreshing) {
    return enqueueFailedRequest(originalRequest);
  }
  try {
    const authentication_token = await performRefresh(refresh_token);
    return retryRequestWithToken(originalRequest, authentication_token!);
  } catch (err) {
    endSession();
    return Promise.reject(err);
  }
}

function sentToken(request: AuthenticationRequestConfig) {
  return String(request.headers?.Authorization ?? "").replace("Bearer ", "");
}

function enqueueFailedRequest(originalRequest: AuthenticationRequestConfig) {
  return new Promise<string>((resolve, reject) => {
    failedQueue.push({ resolve, reject });
  })
    .then((token) => retryRequestWithToken(originalRequest, token))
    .catch((err) => {
      originalRequest._retry = false;
      throw err;
    });
}

async function performRefresh(refresh_token: string) {
  isRefreshing = true;
  try {
    const refreshResponse = await userService.refresh({ refresh_token });
    const { authentication_token, refresh_token: newRefreshToken } =
      refreshResponse;
    userStore.getState().actions.setUserToken({
      authentication_token,
      refresh_token: newRefreshToken,
    });
    processQueue(null, authentication_token);
    return authentication_token;
  } catch (err) {
    processQueue(err, null);
    throw err;
  } finally {
    isRefreshing = false;
  }
}

function retryRequestWithToken(
  originalRequest: AuthenticationRequestConfig,
  token: string,
) {
  if (!originalRequest.headers) {
    originalRequest.headers = {};
  }
  originalRequest.headers["Authorization"] = `Bearer ${token}`;
  return axiosInstance.request(originalRequest);
}

class APIClient {
  get<T = unknown>(config: AxiosRequestConfig): Promise<T> {
    return this.request<T>({ ...config, method: "GET" });
  }

  post<T = unknown>(config: AxiosRequestConfig): Promise<T> {
    return this.request<T>({ ...config, method: "POST" });
  }

  put<T = unknown>(config: AxiosRequestConfig): Promise<T> {
    return this.request<T>({ ...config, method: "PUT" });
  }

  delete<T = unknown>(config: AxiosRequestConfig): Promise<T> {
    return this.request<T>({ ...config, method: "DELETE" });
  }

  request<T = unknown>(config: AxiosRequestConfig): Promise<T> {
    return axiosInstance.request<never, T>(config) as Promise<T>;
  }
}

export default new APIClient();
