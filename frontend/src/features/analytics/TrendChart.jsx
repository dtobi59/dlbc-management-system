import { TREND_SERIES_OPTIONS } from './series';
import React from 'react';
export default function TrendChart({
  toggleTrendSeries,
  chronologicalTrendData,
  analyticsLocation,
  analyticsServiceFilter,
  selectedTrendSeries,
  showAreaFill,
  setShowAreaFill,
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h4 className="font-bold text-[#0d2247] text-base">Attendance trends</h4>
          <p className="text-sm text-slate-500">
            {analyticsLocation.trim() || 'All Locations'} • {analyticsServiceFilter.trim() || 'All Services'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAreaFill((prev) => !prev)}
          className={`px-3.5 py-1.5 rounded-lg text-sm font-bold border self-start transition ${showAreaFill ? 'bg-[#0d2247] text-white border-[#0d2247]' : 'bg-[#f4f6fa] text-[#0d2247] border-[#cbd5e6]'}`}
        >
          {showAreaFill ? 'Area Shading: ON' : 'Line Only (Area OFF)'}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-[#f8fafd] border border-[#dce3f0]">
        <span className="text-xs font-bold text-slate-500 mr-1">Show on Chart:</span>
        {TREND_SERIES_OPTIONS.map((opt) => {
          const active = selectedTrendSeries.includes(opt.key);
          return (
            <button
              key={opt.key}
              type="button"
              onClick={() => toggleTrendSeries(opt.key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition ${active ? 'bg-white text-[#0d2247] border-[#0d2247] shadow-2xs' : 'bg-transparent text-slate-500 border-slate-300'}`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: opt.color, opacity: active ? 1 : 0.35 }}
              />
              {opt.label}
            </button>
          );
        })}
      </div>

      {chronologicalTrendData.length === 1 ? (
        <div className="p-6 rounded-xl bg-[#fef9ea] border border-[#f2d488] text-center space-y-2">
          <div className="text-sm text-[#8a5d05] font-semibold">
            1 Session Logged ({chronologicalTrendData[0].label})
          </div>
          <div className="flex flex-wrap justify-center gap-4 pt-1">
            {selectedTrendSeries.map((key) => {
              const opt = TREND_SERIES_OPTIONS.find((o) => o.key === key);
              return (
                <div key={key} className="bg-white border border-[#e6ecf6] rounded-xl px-4 py-2">
                  <div className="text-xs text-slate-500">{opt?.label}</div>
                  <div className="text-lg font-extrabold text-[#0d2247]">
                    {chronologicalTrendData[0][key]}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          {(() => {
            const pts = chronologicalTrendData;
            const activeSeriesObjs = TREND_SERIES_OPTIONS.filter((o) => selectedTrendSeries.includes(o.key));
            const maxV = Math.max(...pts.flatMap((p) => activeSeriesObjs.map((s) => p[s.key] || 0)), 1);
            const width = Math.max(660, pts.length * 95);
            const height = 260;
            const padX = 48;
            const padY = 32;
            const plotW = width - padX * 2;
            const plotH = height - padY * 2;

            return (
              <svg width={width} height={height + 38} className="mx-auto">
                {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                  const gy = padY + plotH - ratio * plotH;
                  return (
                    <g key={i}>
                      <line
                        x1={padX}
                        y1={gy}
                        x2={width - padX}
                        y2={gy}
                        stroke="#e2e8f0"
                        strokeDasharray="3 3"
                      />
                      <text x={padX - 10} y={gy + 4} textAnchor="end" fontSize="11" fill="#64748b">
                        {Math.round(ratio * maxV)}
                      </text>
                    </g>
                  );
                })}
                {activeSeriesObjs.map((series) => {
                  const coords = pts.map((p, idx) => ({
                    ...p,
                    val: p[series.key] || 0,
                    x: padX + (idx / (pts.length - 1)) * plotW,
                    y: padY + plotH - ((p[series.key] || 0) / maxV) * plotH,
                  }));
                  const linePts = coords.map((c) => `${c.x},${c.y}`).join(' ');
                  const areaPts = `${coords[0].x},${padY + plotH} ${linePts} ${coords[coords.length - 1].x},${padY + plotH}`;
                  return (
                    <g key={series.key}>
                      {showAreaFill && <polygon points={areaPts} fill={series.fill} />}
                      <polyline
                        fill="none"
                        stroke={series.color}
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={linePts}
                      />
                      {coords.map((c, idx) => (
                        <g key={idx}>
                          <circle
                            cx={c.x}
                            cy={c.y}
                            r="5"
                            fill="#ffffff"
                            stroke={series.color}
                            strokeWidth="2.5"
                          />
                          <text
                            x={c.x}
                            y={c.y - 10}
                            textAnchor="middle"
                            fontSize="11"
                            fontWeight="bold"
                            fill={series.color}
                          >
                            {c.val}
                          </text>
                        </g>
                      ))}
                    </g>
                  );
                })}
                {pts.map((p, idx) => (
                  <text
                    key={idx}
                    x={padX + (idx / (pts.length - 1)) * plotW}
                    y={padY + plotH + 20}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#475569"
                  >
                    {p.shortDate}
                  </text>
                ))}
              </svg>
            );
          })()}
        </div>
      )}
    </div>
  );
}
