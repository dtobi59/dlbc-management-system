import React from 'react';
export default function ServiceComparison({ serviceComparisonData, analyticsMetric }) {
  return (
    <div className="space-y-3">
      <h4 className="font-bold text-[#0d2247] text-base">Service-by-Service Average Comparison</h4>
      {(() => {
        const maxAvg = Math.max(...serviceComparisonData.map((s) => s.avg), 1);
        return serviceComparisonData.map((s) => (
          <div key={s.type} className="p-3.5 rounded-xl bg-[#f8fafd] border border-[#dce3f0] space-y-2">
            <div className="flex items-center justify-between text-sm">
              <div>
                <span className="font-bold text-[#0d2247]">{s.type}</span>
                <span className="text-slate-400 ml-2">({s.sessions} sessions)</span>
              </div>
              <span className="font-extrabold text-[#0d2247]">
                {s.avg} avg {analyticsMetric === 'offeringPln' ? 'PLN' : ''}
              </span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
              <div
                className="h-2.5 rounded-full bg-[#0d2247]"
                style={{ width: `${Math.round((s.avg / maxAvg) * 100)}%` }}
              />
            </div>
          </div>
        ));
      })()}
    </div>
  );
}
