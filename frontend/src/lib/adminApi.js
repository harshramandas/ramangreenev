// Shared API base + auth header helpers for admin pages.
import axios from "axios";

export const API = `${process.env.REACT_APP_BACKEND_URL}/api`;
// export const API = "http://localhost:8000/api";
export const ADMIN_STORAGE_KEY = "rge_admin_key";

export const getAdminKey = () =>
  sessionStorage.getItem(ADMIN_STORAGE_KEY) || "";

export const setAdminKey = (key) =>
  sessionStorage.setItem(ADMIN_STORAGE_KEY, key);

export const clearAdminKey = () =>
  sessionStorage.removeItem(ADMIN_STORAGE_KEY);

export const authHeaders = (key) => ({
  Authorization: `Bearer ${key || getAdminKey()}`,
});

export const adminApi = axios.create({
  baseURL: API,
});

adminApi.interceptors.request.use((config) => {
  const key = getAdminKey();
  if (key) config.headers.Authorization = `Bearer ${key}`;
  return config;
});
