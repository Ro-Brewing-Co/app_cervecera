import React from 'react';

/**
 * Gráfica SVG limpia de la curva de temperaturas día por día durante fermentación y maduración.
 */
export function FermentationCurveChart({ curve = [] }) {
  if (!curve.length) return null;

  const width = 620;
  const height = 190;
  const padL = 42;
  const padR = 26;
  const padT = 22;
  const padB = 34;

  const maxDay = Math.max(...curve.map((p) => p.day), 10);
  const temps = curve.map((p) => p.tempC);
  const minT = 0;
  const maxT = Math.max(26, ...temps) + 2;

  const xFor = (day) => padL + (day / maxDay) * (width - padL - padR);
  const yFor = (temp) => padT + ((maxT - temp) / (maxT - minT)) * (height - padT - padB);

  const pathD = curve
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${xFor(pt.day).toFixed(1)} ${yFor(pt.tempC).toFixed(1)}`)
    .join(' ');

  const areaD = `${pathD} L ${xFor(curve[curve.length - 1].day).toFixed(1)} ${(height - padB).toFixed(
    1
  )} L ${xFor(curve[0].day).toFixed(1)} ${(height - padB).toFixed(1)} Z`;

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[440px] h-auto">
        <defs>
          <linearGradient id="fermArea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* Líneas guía horizontales */}
        {[0, 5, 10, 15, 20, 25].map((t) => {
          if (t > maxT) return null;
          const y = yFor(t);
          return (
            <g key={t}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#1e293b" strokeDasharray="3 3" />
              <text x={padL - 8} y={y + 4} textAnchor="end" className="fill-slate-500 text-[10px] font-mono">
                {t}°C
              </text>
            </g>
          );
        })}

        {/* Área y línea principal */}
        <path d={areaD} fill="url(#fermArea)" />
        <path d={pathD} fill="none" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

        {/* Puntos por fase */}
        {curve.map((pt, idx) => {
          const cx = xFor(pt.day);
          const cy = yFor(pt.tempC);
          return (
            <g key={idx}>
              <circle cx={cx} cy={cy} r="5.5" fill="#0f172a" stroke="#fbbf24" strokeWidth="2.5" />
              <text x={cx} y={cy - 10} textAnchor="middle" className="fill-amber-300 text-[11px] font-mono font-bold">
                {pt.tempC}°C
              </text>
              <text x={cx} y={height - 10} textAnchor="middle" className="fill-slate-400 text-[10px] font-mono">
                Día {pt.day}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
