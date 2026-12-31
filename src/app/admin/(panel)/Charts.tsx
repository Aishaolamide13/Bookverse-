/** Small, dependency-free charts for the admin overview. Server components. */

export type ChartDatum = { label: string; value: number; color?: string };

const PALETTE = ["#1F3D36", "#E0A83A", "#6E1F2C", "#171A2B", "#7A8B7F", "#C1871F"];

/** Donut chart: share of a whole. */
export function DonutChart({ title, note, data }: { title: string; note?: string; data: ChartDatum[] }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const r = 42;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="adm-chart">
      <h2>{title}</h2>
      {note && <p className="adm-muted" style={{ marginBottom: 10 }}>{note}</p>}
      <div className="adm-donut">
        <svg viewBox="0 0 110 110" width="132" height="132" role="img" aria-label={`${title}: ${data.map((d) => `${d.label} ${d.value}`).join(", ")}`}>
          <circle cx="55" cy="55" r={r} fill="none" stroke="#E8DDC9" strokeWidth="14" />
          {total > 0 &&
            data.map((d, i) => {
              if (d.value <= 0) return null;
              const len = (d.value / total) * c;
              const seg = (
                <circle
                  key={d.label}
                  cx="55"
                  cy="55"
                  r={r}
                  fill="none"
                  stroke={d.color || PALETTE[i % PALETTE.length]}
                  strokeWidth="14"
                  strokeDasharray={`${len} ${c - len}`}
                  strokeDashoffset={-offset}
                  transform="rotate(-90 55 55)"
                />
              );
              offset += len;
              return seg;
            })}
          <text x="55" y="52" textAnchor="middle" className="adm-donut-n">{total}</text>
          <text x="55" y="66" textAnchor="middle" className="adm-donut-s">total</text>
        </svg>
        <ul className="adm-legend">
          {data.map((d, i) => (
            <li key={d.label}>
              <i style={{ background: d.color || PALETTE[i % PALETTE.length] }} />
              <span>{d.label}</span>
              <b>{d.value}</b>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Vertical bars: a count per day or per group. */
export function BarChart({ title, note, data, color = "#1F3D36" }: { title: string; note?: string; data: ChartDatum[]; color?: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="adm-chart">
      <h2>{title}</h2>
      {note && <p className="adm-muted" style={{ marginBottom: 10 }}>{note}</p>}
      <div className="adm-bars" role="img" aria-label={`${title}: ${data.map((d) => `${d.label} ${d.value}`).join(", ")}`}>
        {data.map((d) => (
          <div key={d.label} className="adm-bar-col">
            <span className="adm-bar-n">{d.value}</span>
            <div className="adm-bar-track">
              <div className="adm-bar-fill" style={{ height: `${Math.max(d.value > 0 ? 6 : 0, (d.value / max) * 100)}%`, background: d.color || color }} />
            </div>
            <span className="adm-bar-l">{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Line graph: a value per day over time. */
export function LineChart({ title, note, data, color = "#6E1F2C" }: { title: string; note?: string; data: ChartDatum[]; color?: string }) {
  const w = 320;
  const h = 120;
  const padL = 10;
  const padR = 10;
  const padT = 12;
  const padB = 24;
  const max = Math.max(1, ...data.map((d) => d.value));
  const step = data.length > 1 ? (w - padL - padR) / (data.length - 1) : 0;
  const pts = data.map((d, i) => ({
    x: padL + i * step,
    y: padT + (1 - d.value / max) * (h - padT - padB),
    ...d,
  }));
  const line = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
  const area = pts.length
    ? `${padL},${h - padB} ${line} ${(padL + (data.length - 1) * step).toFixed(1)},${h - padB}`
    : "";
  const labelEvery = Math.max(1, Math.ceil(data.length / 4));
  return (
    <div className="adm-chart">
      <h2>{title}</h2>
      {note && <p className="adm-muted" style={{ marginBottom: 10 }}>{note}</p>}
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" height="140" role="img" aria-label={`${title}: ${data.map((d) => `${d.label} ${d.value}`).join(", ")}`}>
        <line x1={padL} y1={h - padB} x2={w - padR} y2={h - padB} stroke="#D9CDB3" strokeWidth="1" />
        {[0.5, 1].map((f) => (
          <line key={f} x1={padL} y1={padT + (1 - f) * (h - padT - padB)} x2={w - padR} y2={padT + (1 - f) * (h - padT - padB)} stroke="#E8DDC9" strokeDasharray="3 4" strokeWidth="1" />
        ))}
        {area && <polygon points={area} fill={color} opacity="0.12" />}
        {pts.length > 1 && <polyline points={line} fill="none" stroke={color} strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />}
        {pts.map((p, i) => (
          <g key={i}>
            <circle cx={p.x} cy={p.y} r="3" fill="#FBF6E9" stroke={color} strokeWidth="2" />
            <title>{`${p.label}: ${p.value}`}</title>
            {i % labelEvery === 0 || i === pts.length - 1 ? (
              <text x={p.x} y={h - 7} textAnchor={i === 0 ? "start" : i === pts.length - 1 ? "end" : "middle"} className="adm-axis-l">{p.label}</text>
            ) : null}
          </g>
        ))}
        <text x={padL} y={9} className="adm-axis-l">{max}</text>
      </svg>
    </div>
  );
}
