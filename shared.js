export const statuses = [
    "Applied",
    "Assessment",
    "Shortlisted",
    "Interview",
    "Selected",
    "Rejected",
  ],
  types = ["Internship", "Full-time", "Part-time"];
export const limits = {
  companyName: 150,
  role: 150,
  location: 150,
  recruiterEmail: 254,
  applicationUrl: 2048,
  notes: 5000,
};
export const email = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/;
export function web(value) {
  return /^https?:\/\/[^/\s]+\S*$/i.test(value) && URL.canParse(value);
}
export function date(value) {
  return (
    /^\d{4}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().startsWith(value)
  );
}
export function validate(a) {
  const errors = {};
  for (const key of ["companyName", "role"])
    if (!a[key]?.trim()) errors[key] = "This field is required.";
  if (!date(a.appliedDate))
    errors.appliedDate = "Enter a valid application date.";
  if (
    a.followUpDate &&
    (!date(a.followUpDate) || a.followUpDate < a.appliedDate)
  )
    errors.followUpDate = "Choose the application date or later.";
  if (!statuses.includes(a.status)) errors.status = "Choose a status.";
  if (!types.includes(a.jobType))
    errors.jobType = "Choose an application type.";
  if (a.recruiterEmail && !email.test(a.recruiterEmail))
    errors.recruiterEmail = "Enter a valid email address.";
  if (a.applicationUrl && !web(a.applicationUrl))
    errors.applicationUrl = "Enter an HTTP or HTTPS URL.";
  for (const [field, max] of Object.entries(limits)) {
    if (a[field]?.length > max)
      errors[field] = `Use at most ${max} characters.`;
  }
  return errors;
}
