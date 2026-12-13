import { Link, useParams } from "react-router-dom";
import { Search, ArrowLeft } from "lucide-react";
import { types, statuses } from "../../shared";
import { Records, Badge, Empty, Due } from "./Records";
import { labels } from "./Editor";
import { format } from "./api";
export function Missing() {
  return (
    <section className="p-4">
      Page or application not found.{" "}
      <Link to="/applications">Return to applications</Link>
    </section>
  );
}
export function Details({ rows, edit, remove }) {
  const { id } = useParams(),
    a = rows.find((r) => r._id === id);
  if (!a) return <Missing />;
  return (
    <section className="details">
      <Link to="/applications">
        <ArrowLeft size={16} /> My applications
      </Link>
      <h2>
        {a.companyName}
        <Badge status={a.status} />
      </h2>
      <dl>
        {Object.entries(labels)
          .filter(([k]) => !["status", "companyName"].includes(k))
          .map(([key, label]) => (
            <div key={key}>
              <dt>{label}</dt>
              <dd>
                {key === "followUpDate" ? (
                  <Due a={a} />
                ) : key === "appliedDate" ? (
                  format(a[key])
                ) : key === "applicationUrl" && a[key] ? (
                  <a href={a[key]} target="_blank" rel="noreferrer">
                    {a[key]}
                  </a>
                ) : (
                  a[key] || "—"
                )}
              </dd>
            </div>
          ))}
      </dl>
      <button className="btn btn-primary" onClick={() => edit(a)}>
        Edit application
      </button>{" "}
      <button className="btn btn-outline-danger" onClick={() => remove(a)}>
        Delete
      </button>
    </section>
  );
}
export default function Applications({ rows, filters, set, ...actions }) {
  const options = {
    status: ["All statuses", ...statuses],
    jobType: ["All types", ...types],
    sort: ["Newest first", "Oldest first", "Company A–Z", "Company Z–A"],
  };
  const bind = (k) => ({
    value: filters[k] || "",
    onChange: (e) => set({ ...filters, [k]: e.target.value }),
  });
  const matches = rows.filter(
    (a) =>
      ["status", "jobType"].every((k) => !filters[k] || a[k] === filters[k]) &&
      [a.companyName, a.role].some((v) =>
        v.toLowerCase().includes(filters.q?.trim().toLowerCase() || ""),
      ),
  );
  if (filters.sort)
    matches.sort((a, b) =>
      filters.sort === "Oldest first"
        ? a.appliedDate.localeCompare(b.appliedDate)
        : a.companyName.localeCompare(b.companyName) *
          (filters.sort.endsWith("A") ? -1 : 1),
    );
  return (
    <section>
      <div className="filters">
        <div>
          <Search size={17} />
          <input
            {...bind("q")}
            placeholder="Search company or role"
            aria-label="Search"
          />
        </div>
        {Object.entries(options).map(([key, values]) => (
          <select key={key} aria-label={key} {...bind(key)}>
            {values.map((v, i) => (
              <option key={v} value={i ? v : ""}>
                {v}
              </option>
            ))}
          </select>
        ))}
        <button onClick={() => set({})}>Clear filters</button>
      </div>
      {rows.length > 0 && (
        <div role="status" className="results">
          {matches.length} of {rows.length} applications
        </div>
      )}
      {rows.length && !matches.length ? (
        <Empty>No matching applications. Try clearing filters.</Empty>
      ) : (
        <Records rows={matches} {...actions} />
      )}
    </section>
  );
}
