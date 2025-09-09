import axios from "axios";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE,
  // withCredentials: true, // keep false for public catalog
  headers: { "Content-Type": "application/json" }
});

// (optional) response interceptor for unified errors
api.interceptors.response.use(
  (r) => r,
  (err) => {
    const msg = err?.response?.data?.error?.message || err.message || "Request failed";
    return Promise.reject(new Error(msg));
  }
);
