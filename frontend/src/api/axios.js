import axios from "axios";

const API_BASE_URL = "http://127.0.0.1:8000/api/";

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Requests that must not use the old token or the refresh logic:
// login, register, Google login, refresh itself, and email verify.
const AUTH_PATHS = [
  "auth/login/",
  "auth/register/",
  "auth/google/",
  "auth/refresh/",
  "auth/verify-email/",
];

function isAuthRequest(url) {
  if (!url) return false;
  return AUTH_PATHS.some((path) => url.includes(path));
}

function logoutAndGoToLogin() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  if (window.location.pathname !== "/login") {
    window.location.href = "/login";
  }
}

// Attach access token to every request, except auth requests
api.interceptors.request.use((config) => {
  if (isAuthRequest(config.url)) {
    return config;
  }
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle token expiry automatically
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    if (!original) {
      return Promise.reject(error);
    }

    // Do not try to refresh for login / Google login / refresh itself.
    // A 401 there means the login itself failed, and the error
    // message should reach the Login page.
    if (
      error.response?.status === 401 &&
      !original._retry &&
      !isAuthRequest(original.url)
    ) {
      original._retry = true;

      const refreshToken = localStorage.getItem("refresh_token");

      if (!refreshToken) {
        logoutAndGoToLogin();
        return Promise.reject(error);
      }

      try {
        // Try to get a new access token
        const res = await axios.post(`${API_BASE_URL}auth/refresh/`, {
          refresh: refreshToken,
        });

        const newAccess = res.data.access;
        localStorage.setItem("access_token", newAccess);

        // Retry the original failed request with new token
        original.headers.Authorization = `Bearer ${newAccess}`;
        return api(original);
      } catch (refreshError) {
        // Refresh token also expired — force logout
        logoutAndGoToLogin();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
