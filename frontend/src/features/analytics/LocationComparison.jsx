import React from 'react';
export default function LocationComparison({ locationBreakdownData, analyticsMetric }) {
  return (
    <div className="space-y-3">
      <h4 className="font-bold text-[#0d2247] text-base">Location Comparison</h4>
      {(() => {
        const maxLocAvg = Math.max(...locationBreakdownData.map((l) => l.avg), 1);
        return locationBreakdownData.map((loc) => (
          <div key={loc.location} className="space-y-1">
            <div className="flex justify-between text-sm">
              <span className="font-bold text-[#0d2247]">
                {loc.location} <span className="font-normal text-slate-400">({loc.sessions} sessions)</span>
              </span>
              <span className="font-extrabold text-[#0d2247]">
                {loc.avg} avg {analyticsMetric === 'offeringPln' ? 'PLN' : ''}
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
              <div
                className="bg-[#0d2247] h-3 rounded-full"
                style={{ width: `${Math.round((loc.avg / maxLocAvg) * 100)}%` }}
              />
            </div>
          </div>
        ));
      })()}
    </div>
  );
}
