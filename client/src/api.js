import axios from "axios";
export const iso = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const day = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return iso(d);
};
export const format = (
  s,
  opts = { month: "short", day: "numeric", year: "numeric" },
) =>
  s
    ? new Date(s.slice(0, 10) + "T00:00:00").toLocaleDateString("en-US", opts)
    : "—";
const api = axios.create({
  baseURL:
    (import.meta.env?.VITE_API_URL || "http://localhost:5000/api") +
    "/applications",
  timeout: 15000,
});
api.interceptors.response.use(
  (r) => r.data.data,
  (e) =>
    Promise.reject(
      new Error(
        e.response?.data?.message ||
          "Cannot reach ApplyFlow. Check the API connection.",
      ),
    ),
);
export default api;
