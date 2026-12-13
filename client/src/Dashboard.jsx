import { useState } from "react";
import { Link } from "react-router-dom";
import {
  BriefcaseBusiness,
  Send,
  Star,
  CalendarDays,
  CircleCheck,
  CircleX,
  ArrowRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Area,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { statuses } from "../../shared";
import { colors, Records, Reminders } from "./Records";
import { day, format } from "./api";
const cards = [
  ["Total Applications", BriefcaseBusiness, 0],
  ["Applied", Send, 0],
  ["Shortlisted", Star, 2],
  ["Interviews", CalendarDays, 3],
  ["Selected", CircleCheck, 4],
  ["Rejected", CircleX, 5],
];
function Header({ title, path }) {
  return (
    <h2>
      {title}
      <Link to={path}>
        View all <ArrowRight size={15} />
      </Link>
    </h2>
  );
}
export default function Dashboard({ stats: s }) {
  const [range, setRange] = useState(7);
  const data = statuses.map((name, i) => ({
    name,
    value: s.byStatus[name],
    color: colors[i],
  }));
  const activity = Object.fromEntries(
    s.activity.map((a) => [a._id.slice(0, 10), a.count]),
  );
  const series = Array.from({ length: range }, (_, i) => {
    const d = day(i - range + 1);
    return {
      date: format(d, { month: "short", day: "numeric" }),
      Applications: activity[d] || 0,
    };
  });
  return (
    <>
      <div className="metrics">
        {cards.map(([label, Icon, index], i) => (
          <section key={label}>
            <div
              style={{ background: colors[index] + "16", color: colors[index] }}
            >
              <Icon size={20} />
            </div>
            {label}
            <strong>
              {i
                ? s.byStatus[label === "Interviews" ? "Interview" : label]
                : s.total}
            </strong>
          </section>
        ))}
      </div>
      <div className="charts">
        <section>
          <h2>
            Application activity
            <select
              aria-label="Activity period"
              value={range}
              onChange={(e) => setRange(+e.target.value)}
            >
              {[7, 14, 30].map((n) => (
                <option value={n} key={n}>
                  Last {n} days
                </option>
              ))}
            </select>
          </h2>
          <ResponsiveContainer width="100%" height={225}>
            <AreaChart
              data={series}
              margin={{ top: 16, left: -27, right: 22, bottom: 0 }}
            >
              <defs>
                <linearGradient id="blue" x1="0" y1="0" x2="0" y2="1">
                  <stop stopColor="#3478ff" stopOpacity=".27" />
                  <stop offset="1" stopColor="#3478ff" stopOpacity=".02" />
                </linearGradient>
              </defs>
              <CartesianGrid
                vertical={false}
                stroke="#e4eaf3"
                strokeDasharray="4 4"
              />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={9}
              />
              <YAxis
                allowDecimals={false}
                domain={[0, (max) => Math.max(4, max)]}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="Applications"
                stroke="#2868f7"
                strokeWidth={3}
                fill="url(#blue)"
                dot={{ r: 4, fill: "#fff", strokeWidth: 2 }}
                isAnimationActive={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </section>
        <section>
          <h2>Status distribution</h2>
          <div className="distribution">
            <div className="ring">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={s.total ? data : [{ value: 1 }]}
                    dataKey="value"
                    startAngle={90}
                    endAngle={-270}
                    innerRadius="70%"
                    outerRadius="97%"
                    paddingAngle={2}
                    isAnimationActive={false}
                  >
                    {data.map((d) => (
                      <Cell key={d.name} fill={s.total ? d.color : "#edf1f7"} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div>
                <strong>{s.total}</strong>Total
              </div>
            </div>
            <div className="legend">
              {data.map((d) => (
                <div key={d.name}>
                  <i style={{ background: d.color }} />
                  {d.name}
                  <b>{d.value}</b>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
      <div className="charts">
        <section>
          <Header title="Recent applications" path="/applications" />
          <Records compact rows={s.recent} />
        </section>
        <section>
          <Header title="Follow-ups" path="/follow-ups" />
          <Reminders
            rows={[
              ...s.overdue.slice(0, 2),
              ...s.upcoming,
              ...s.overdue.slice(2),
            ].slice(0, 5)}
          />
        </section>
      </div>
    </>
  );
}
