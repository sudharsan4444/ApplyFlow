import { Link } from "react-router-dom";
import {
  Pencil,
  Trash2,
  ChevronRight,
  Inbox,
  CalendarClock,
} from "lucide-react";
import { statuses } from "../../shared";
import { day, format } from "./api";
export const colors = [
  "#3478f6",
  "#ed9a29",
  "#9061eb",
  "#0eb4c6",
  "#19ae79",
  "#f06172",
];
export function Badge({ status }) {
  const color = colors[statuses.indexOf(status)];
  return (
    <span
      className="stage"
      style={{
        background: color + "17",
        color: "color-mix(in srgb," + color + " 55%, black)",
      }}
    >
      <i style={{ background: color }} />
      {status}
    </span>
  );
}
export function Empty({ children }) {
  return (
    <div className="empty">
      <Inbox size={28} />
      <div>{children}</div>
    </div>
  );
}
export function Company({ a }) {
  const color = colors[a.companyName.charCodeAt(0) % 6];
  return (
    <Link className="company" to={"/applications/" + a._id}>
      <b aria-hidden="true" style={{ background: color + "18", color }}>
        {a.companyName[0].toUpperCase()}
      </b>
      <span>
        {a.companyName}
        <small>{a.role}</small>
      </span>
    </Link>
  );
}
export function Due({ a }) {
  const date = a.followUpDate?.slice(0, 10);
  return (
    <span
      className={
        date < day() ? "text-danger" : date === day() ? "text-primary" : ""
      }
    >
      {date < day() ? "Overdue · " : date === day() ? "Today · " : ""}
      {format(date, {
        month: "short",
        day: "numeric",
        ...(date?.slice(0, 4) !== day().slice(0, 4) && { year: "numeric" }),
      })}
    </span>
  );
}
export function Records({ rows, compact, edit, remove }) {
  if (!rows.length)
    return (
      <Empty>No applications yet. Add your first one to get started.</Empty>
    );
  return (
    <div className="table-responsive">
      <table className={compact ? "compact" : ""}>
        <thead>
          <tr>
            <th>Company & role</th>
            {!compact && <th>Type</th>}
            <th>Applied</th>
            <th>Status</th>
            {!compact && (
              <>
                <th>Follow-up</th>
                <th>Actions</th>
              </>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a._id}>
              <td>
                <Company a={a} />
              </td>
              {!compact && <td>{a.jobType}</td>}
              <td>{format(a.appliedDate)}</td>
              <td>
                <Badge status={a.status} />
              </td>
              {!compact && (
                <>
                  <td>
                    <Due a={a} />
                  </td>
                  <td>
                    <button
                      aria-label={"Edit " + a.companyName}
                      title="Edit"
                      onClick={() => edit(a)}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      aria-label={"Delete " + a.companyName}
                      title="Delete"
                      onClick={() => remove(a)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function Reminders({ rows, edit }) {
  return rows.length ? (
    rows.map((a) => (
      <div className="reminder" key={a._id}>
        <Company a={a} />
        <Due a={a} />
        {edit ? (
          <button title="Edit follow-up" onClick={() => edit(a)}>
            <CalendarClock size={18} />
          </button>
        ) : (
          <Link aria-label="View application" to={"/applications/" + a._id}>
            <ChevronRight size={16} />
          </Link>
        )}
      </div>
    ))
  ) : (
    <Empty>No follow-ups scheduled.</Empty>
  );
}
