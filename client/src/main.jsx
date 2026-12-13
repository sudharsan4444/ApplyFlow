import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  NavLink,
  Routes,
  Route,
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  Layers,
  LayoutDashboard,
  BriefcaseBusiness,
  CalendarClock,
  Info,
  CalendarDays,
  Menu,
  Plus,
  UserRound,
} from "lucide-react";
import { Toast, Spinner } from "react-bootstrap";
import "bootstrap/dist/css/bootstrap.min.css";
import "./style.css";
import { lazy, Suspense } from "react";
const Dashboard = lazy(() => import("./Dashboard"));
import Applications, { Details, Missing } from "./Applications";
import { Reminders } from "./Records";
import Editor from "./Editor";
import api, { day, format } from "./api";
const pages = [
  ["/", "Dashboard", LayoutDashboard],
  ["/applications", "My Applications", BriefcaseBusiness],
  ["/follow-ups", "Follow-ups", CalendarClock],
  ["/about", "About", Info],
];
function App() {
  const { pathname } = useLocation(),
    navigate = useNavigate();
  const [menu, toggle] = useState(false),
    [modal, open] = useState(null),
    [notice, notify] = useState(""),
    [data, setData] = useState(null),
    [error, setError] = useState(""),
    [today, setToday] = useState(day);
  const [filters, setFilters] = useState({});
  useEffect(() => {
    if (!menu) return;
    const trigger = document.querySelector(".hamburger");
    const desktop = window.matchMedia("(min-width: 1101px)");
    const closeMenu = () => toggle(false);
    desktop.addEventListener("change", closeMenu);
    document.querySelector("nav a")?.focus();
    function escape(event) {
      if (event.key === "Escape") toggle(false);
    }
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("keydown", escape);
      desktop.removeEventListener("change", closeMenu);
      trigger.focus();
    };
  }, [menu]);
  const title =
    pages.find(([path]) => path === pathname)?.[1] ||
    (pathname.startsWith("/applications/")
      ? "Application details"
      : "Page not found");
  async function refresh() {
    setError("");
    try {
      const [rows, stats] = await Promise.all([
        api.get(""),
        api.get("/stats", { params: { today: day() } }),
      ]);
      setData({ rows, stats });
    } catch (e) {
      setError(e.message);
    }
  }
  useEffect(() => {
    refresh();
    const timer = setInterval(() => setToday(day()), 30000);
    return () => clearInterval(timer);
  }, [today]);
  const actions = {
    edit: (record) => open({ record }),
    remove: (record) => open({ record, deleting: true }),
  };
  async function save(input) {
    const {
      record: { _id },
      deleting,
    } = modal;
    if (deleting) {
      await api.delete("/" + _id);
      if (pathname.endsWith(_id)) navigate("/applications");
    } else if (_id) await api.put("/" + _id, input);
    else await api.post("", input);
    open(null);
    notify(
      deleting
        ? "Application deleted"
        : _id
          ? "Changes saved"
          : "Application added",
    );
    await refresh();
  }
  return (
    <>
      {menu && (
        <button
          aria-label="Close menu"
          className="shade"
          onClick={() => toggle(false)}
        />
      )}
      <aside id="navigation" className={menu ? "opened" : ""}>
        <div className="brand">
          <span>
            <Layers size={25} />
          </span>
          ApplyFlow
        </div>
        <nav>
          {pages.map(([path, name, Icon]) => (
            <NavLink onClick={() => toggle(false)} key={path} to={path}>
              <Icon size={19} />
              {name}
              {path === "/follow-ups" && !!data?.stats.overdue.length && (
                <b>{data.stats.overdue.length}</b>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="landscape">
          <svg viewBox="0 0 240 180" preserveAspectRatio="none">
            <circle cx="162" cy="61" r="29" fill="#3664ae" />
            <path
              fill="#1c3971"
              d="M0 103L46 60 87 94 143 55 203 103 240 67V180H0Z"
            />
            <path fill="#254b93" d="M0 70L86 129 178 82 240 111V180H0Z" />
            <path fill="#142e5a" d="M0 136L70 102 158 142 240 92V180H0Z" />
            <path fill="#102343" d="M0 124L102 153 240 122V180H0Z" />
          </svg>
        </div>
      </aside>
      <main inert={menu}>
        <header>
          <button
            className="hamburger"
            aria-label="Menu"
            aria-expanded={menu}
            aria-controls="navigation"
            onClick={() => toggle(true)}
          >
            <Menu />
          </button>
          <b>{title}</b>
          <span className="date">
            <CalendarDays size={17} />{" "}
            {format(today, {
              weekday: "short",
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
          <div className="profile">
            <UserRound size={19} />
          </div>
          <div>
            Demo User<small>Single-user demo</small>
          </div>
        </header>
        <article>
          <div className="heading">
            <h1>{pathname === "/" ? "Overview" : title}</h1>
            {["/", "/applications", "/follow-ups"].includes(pathname) && (
              <button
                className="btn btn-primary"
                onClick={() => actions.edit({})}
              >
                <Plus size={18} /> Add application
              </button>
            )}
          </div>
          {error ? (
            <div className="alert alert-danger">
              {error} <button onClick={refresh}>Retry</button>
            </div>
          ) : !data ? (
            <Spinner aria-label="Loading" />
          ) : (
            <Routes>
              <Route
                path="/"
                element={
                  <Suspense fallback={<Spinner />}>
                    <Dashboard stats={data.stats} />
                  </Suspense>
                }
              />
              <Route
                path="/applications"
                element={
                  <Applications
                    filters={filters}
                    set={setFilters}
                    rows={data.rows}
                    {...actions}
                  />
                }
              />
              <Route
                path="/applications/:id"
                element={<Details rows={data.rows} {...actions} />}
              />
              <Route
                path="/follow-ups"
                element={["overdue", "upcoming"].map((k) => (
                  <section key={k}>
                    <h2>
                      {k === "overdue" ? "Overdue" : "Today & upcoming"} (
                      {data.stats[k].length})
                    </h2>
                    <Reminders rows={data.stats[k]} edit={actions.edit} />
                  </section>
                ))}
              />
              <Route
                path="/about"
                element={
                  <section className="p-4">
                    <h3>ApplyFlow</h3>Track internship and job applications from
                    submission to decision. Open a company to edit its status or
                    clear a follow-up date. Reminders appear only here in the
                    app.
                    <hr />
                    Single-user demo. Anyone with access to this API can read
                    and change all records.
                  </section>
                }
              />
              <Route path="*" element={<Missing />} />
            </Routes>
          )}
        </article>
      </main>
      {modal && <Editor {...modal} close={() => open(null)} save={save} />}
      <Toast
        className="position-fixed bottom-0 end-0 m-3 text-bg-dark w-auto"
        show={!!notice}
        autohide
        delay={2500}
        onClose={() => notify("")}
      >
        <Toast.Body>{notice}</Toast.Body>
      </Toast>
    </>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
