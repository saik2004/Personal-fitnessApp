import axios from "axios";

const rawApiUrl =
  import.meta.env.VITE_API_URL?.trim() || "http://localhost:3000/api";
const API_BASE_URL = rawApiUrl.replace(/\/+$/, "");

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(
  (config) => config,
  (error) => Promise.reject(error),
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status ?? null;
    const data = error.response?.data ?? null;
    const message =
      data?.message ||
      data?.error ||
      (error.code === "ECONNABORTED"
        ? "Request timed out. Please try again."
        : error.message || "Network error occurred.");

    const normalizedError = new Error(message);
    normalizedError.status = status;
    normalizedError.data = data;
    normalizedError.isNetworkError = !error.response;

    return Promise.reject(normalizedError);
  },
);

export default api;
