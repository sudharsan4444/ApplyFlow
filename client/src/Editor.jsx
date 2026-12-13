import { useState } from "react";
import { Modal } from "react-bootstrap";
import { types, statuses, validate, limits } from "../../shared";
import { day } from "./api";
export const labels = {
  companyName: "Company name",
  role: "Job role",
  jobType: "Application type",
  location: "Location",
  appliedDate: "Application date",
  status: "Status",
  followUpDate: "Follow-up date",
  recruiterEmail: "Recruiter email",
  applicationUrl: "Application URL",
  notes: "Notes",
};
export default function Editor({ record, close, save, deleting }) {
  const defaults = {
    jobType: types[0],
    status: statuses[0],
    appliedDate: day(),
  };
  const [form, setForm] = useState(() =>
    Object.fromEntries(
      Object.keys(labels).map((k) => [
        k,
        (record[k] ?? defaults[k] ?? "").slice(
          0,
          k.endsWith("Date") ? 10 : undefined,
        ),
      ]),
    ),
  );
  const [errors, setErrors] = useState({}),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const input = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, v.trim()]),
    );
    const issues = deleting ? {} : validate(input);
    setErrors(issues);
    if (Object.keys(issues).length) {
      document.getElementById(Object.keys(issues)[0])?.focus();
      return;
    }
    setBusy(true);
    try {
      await save(input);
    } catch (e) {
      setErrors({ general: e.message });
      setBusy(false);
    }
  }
  return (
    <Modal
      show
      centered
      size={deleting ? undefined : "lg"}
      onHide={() => !busy && close()}
    >
      <form noValidate onSubmit={submit}>
        <Modal.Header closeButton>
          <Modal.Title>
            {deleting
              ? "Delete application?"
              : record._id
                ? "Edit application"
                : "Add application"}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body className="p-4">
          {deleting ? (
            <p>
              Delete the {record.role} application at {record.companyName}? This
              cannot be undone.
            </p>
          ) : (
            <div className="row g-3">
              {Object.entries(labels).map(([key, label]) => {
                const options =
                  key === "jobType"
                    ? types
                    : key === "status"
                      ? statuses
                      : null;
                const props = {
                  id: key,
                  "aria-invalid": !!errors[key],
                  "aria-describedby": errors[key] ? key + "-error" : undefined,
                  value: form[key],
                  className:
                    (options ? "form-select" : "form-control") +
                    (errors[key] ? " is-invalid" : ""),
                  onChange: (e) => {
                    setForm({ ...form, [key]: e.target.value });
                    setErrors({ ...errors, [key]: null });
                  },
                };
                return (
                  <div
                    key={key}
                    className={
                      ["notes", "applicationUrl"].includes(key)
                        ? "col-12"
                        : "col-sm-6"
                    }
                  >
                    <label htmlFor={key}>
                      {label}
                      {["companyName", "role", "appliedDate"].includes(key)
                        ? " *"
                        : ""}
                    </label>
                    {options ? (
                      <select {...props}>
                        {options.map((o) => (
                          <option key={o}>{o}</option>
                        ))}
                      </select>
                    ) : key === "notes" ? (
                      <textarea {...props} maxLength={limits.notes} />
                    ) : (
                      <input
                        {...props}
                        type={
                          key.endsWith("Date")
                            ? "date"
                            : key === "applicationUrl"
                              ? "url"
                              : key === "recruiterEmail"
                                ? "email"
                                : "text"
                        }
                        maxLength={limits[key]}
                      />
                    )}
                    <div id={key + "-error"} className="invalid-feedback">
                      {errors[key]}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          {errors.general && (
            <div role="alert" className="alert alert-danger mt-3">
              {errors.general}
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <button
            type="button"
            className="btn btn-light"
            disabled={busy}
            onClick={close}
          >
            Cancel
          </button>
          <button
            disabled={busy}
            className={"btn btn-" + (deleting ? "danger" : "primary")}
          >
            {busy
              ? "Saving…"
              : deleting
                ? "Delete"
                : record._id
                  ? "Save changes"
                  : "Save application"}
          </button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
